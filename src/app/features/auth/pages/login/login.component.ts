import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { TokenStorageService } from '../../../../core/services/token-storage.service';
import { extractAuthFromValue, isVerificationRequired } from '../../../../core/utils/auth-response.util';
import { ToastService } from '../../../../shared/services/toast.service';
import { ButtonComponent } from '../../../../shared/components/ui/button/button.component';
import { InputComponent } from '../../../../shared/components/ui/input/input.component';
import { CardComponent } from '../../../../shared/components/ui/card/card.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    InputComponent,
    CardComponent
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  loginForm: FormGroup;
  readonly isLoading = signal(false);

  constructor() {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    this.isLoading.set(true);
    this.authService.setLoading(true);

    this.authService.login(this.loginForm.value).pipe(
      finalize(() => {
        this.isLoading.set(false);
        this.authService.setLoading(false);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        if (!response.isSuccess) {
          this.toastService.error(response.message || 'Login failed');
          return;
        }

        if (isVerificationRequired(response.value)) {
          this.toastService.success('Verification code sent to your email. Please verify to continue.');
          this.router.navigate(['/verify-email'], {
            queryParams: { email: this.loginForm.value.email }
          });
          return;
        }

        const authData = extractAuthFromValue(response.value);
        if (!authData) {
          this.toastService.error(response.message || 'Login failed — no auth token received');
          return;
        }

        const saved = this.tokenStorage.saveAuthData(
          authData.token,
          authData.refreshToken ?? null,
          authData.expiration
        );
        if (!saved) {
          this.toastService.error('Login failed — invalid session token');
          return;
        }

        this.toastService.success('Login successful!');

        // Redirect based on user role
        const returnUrl = this.route.snapshot.queryParams['returnUrl'];
        if (returnUrl) {
          this.router.navigate([returnUrl]);
        } else if (this.tokenStorage.isAdmin()) {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/home']);
        }
      },
      error: (error) => {
        console.error('Login error:', error);
        this.toastService.error(error.message || 'Login failed. Please try again.');
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  get email() { return this.loginForm.get('email'); }
  get password() { return this.loginForm.get('password'); }
}
