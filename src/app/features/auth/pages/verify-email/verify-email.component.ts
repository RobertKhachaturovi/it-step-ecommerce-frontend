import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { TokenStorageService } from '../../../../core/services/token-storage.service';
import { extractAuthFromValue } from '../../../../core/utils/auth-response.util';
import { ToastService } from '../../../../shared/services/toast.service';
import { ButtonComponent } from '../../../../shared/components/ui/button/button.component';
import { InputComponent } from '../../../../shared/components/ui/input/input.component';
import { CardComponent } from '../../../../shared/components/ui/card/card.component';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    InputComponent,
    CardComponent
  ],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VerifyEmailComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  verifyForm: FormGroup;
  readonly isLoading = signal(false);
  readonly email = this.route.snapshot.queryParams['email'] || '';

  constructor() {
    this.verifyForm = this.fb.group({
      email: [this.email, [Validators.required, Validators.email]],
      code: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  onSubmit(): void {
    if (this.verifyForm.invalid) {
      this.markFormGroupTouched(this.verifyForm);
      return;
    }

    this.isLoading.set(true);
    this.authService.setLoading(true);

    this.authService.verifyEmail(this.verifyForm.value).pipe(
      finalize(() => {
        this.isLoading.set(false);
        this.authService.setLoading(false);
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        if (!response.isSuccess) {
          this.toastService.error(response.message || 'Verification failed');
          return;
        }

        const authData = extractAuthFromValue(response.value);
        if (authData && this.tokenStorage.saveAuthData(
          authData.token,
          authData.refreshToken ?? null,
          authData.expiration
        )) {
          this.clearPendingCredentials();
          this.toastService.success('Email verified successfully! Redirecting to home...');
          this.router.navigate(['/home']);
          return;
        }

        this.tryAutoLoginAfterVerification();
      },
      error: (error) => {
        this.toastService.error(
          typeof error === 'string'
            ? error
            : 'Verification failed. Please try again.'
        );
      }
    });
  }

  private clearPendingCredentials(): void {
    localStorage.removeItem('pending_register_email');
    localStorage.removeItem('pending_register_password');
  }

  private tryAutoLoginAfterVerification(): void {
    const pendingEmail = localStorage.getItem('pending_register_email');
    const pendingPassword = localStorage.getItem('pending_register_password');

    if (!pendingEmail || !pendingPassword) {
      this.toastService.success('Email verified successfully! Please login to continue.');
      this.router.navigate(['/login']);
      return;
    }

    this.authService.login({ email: pendingEmail, password: pendingPassword }).pipe(
      finalize(() => this.clearPendingCredentials()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (loginResponse) => {
        const authData = loginResponse.isSuccess ? extractAuthFromValue(loginResponse.value) : null;
        if (authData && this.tokenStorage.saveAuthData(
          authData.token,
          authData.refreshToken ?? null,
          authData.expiration
        )) {
          this.toastService.success('Email verified successfully! Redirecting to home...');
          this.router.navigate(['/home']);
        } else {
          this.toastService.error('Auto-login failed. Please login manually.');
          this.router.navigate(['/login']);
        }
      },
      error: () => {
        this.toastService.error('Auto-login failed. Please login manually.');
        this.router.navigate(['/login']);
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach((key) => {
      formGroup.get(key)?.markAsTouched();
    });
  }

  get emailControl() { return this.verifyForm.get('email'); }
  get code() { return this.verifyForm.get('code'); }
}
