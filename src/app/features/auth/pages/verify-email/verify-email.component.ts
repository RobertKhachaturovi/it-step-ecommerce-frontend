import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { TokenStorageService } from '../../../../core/services/token-storage.service';
import { parseAuthValue } from '../../../../core/utils/auth-response.util';
import { ToastService } from '../../../../shared/services/toast.service';
import { ButtonComponent } from '../../../../shared/components/ui/button/button.component';
import { InputComponent } from '../../../../shared/components/ui/input/input.component';
import { CardComponent } from '../../../../shared/components/ui/card/card.component';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    InputComponent,
    CardComponent
  ],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss'
})
export class VerifyEmailComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private tokenStorage = inject(TokenStorageService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  verifyForm: FormGroup;
  isLoading = false;
  email = '';

  constructor() {
    this.email = this.route.snapshot.queryParams['email'] || '';
    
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

    this.isLoading = true;
    this.authService.setLoading(true);

    this.authService.verifyEmail(this.verifyForm.value).pipe(
      finalize(() => {
        this.isLoading = false;
        this.authService.setLoading(false);
      })
    ).subscribe({
      next: (response) => {
        if (!response.isSuccess) {
          this.toastService.error(response.message || 'Verification failed');
          return;
        }

        const authData = parseAuthValue(response.value);
        if (authData) {
          this.clearPendingCredentials();
          this.tokenStorage.saveAuthData(authData.token, null, authData.expiration);
          this.toastService.success('Email verified successfully! Redirecting to home...');
          this.router.navigate(['/home']);
          return;
        }

        this.tryAutoLoginAfterVerification();
      },
      error: (error) => {
        if (error.status === 400) {
          this.toastService.error('Invalid or expired verification code. Please try again.');
        } else {
          this.toastService.error(error.message || 'Verification failed. Please try again.');
        }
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
      finalize(() => this.clearPendingCredentials())
    ).subscribe({
      next: (loginResponse) => {
        const authData = loginResponse.isSuccess ? parseAuthValue(loginResponse.value) : null;
        if (authData) {
          this.tokenStorage.saveAuthData(authData.token, null, authData.expiration);
          this.toastService.success('Email verified successfully! Redirecting to home...');
          this.router.navigate(['/home']);
        } else {
          this.toastService.error('Auto-login failed. Please login manually.');
          this.router.navigate(['/login']);
        }
      },
      error: (error) => {
        console.error('Auto-login error:', error);
        this.toastService.error('Auto-login failed. Please login manually.');
        this.router.navigate(['/login']);
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  get emailControl() { return this.verifyForm.get('email'); }
  get code() { return this.verifyForm.get('code'); }
}
