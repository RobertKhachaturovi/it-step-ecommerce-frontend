import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { finalize } from 'rxjs';
import { UserService } from '../../../../core/services/user.service';
import { UserProfile } from '../../../../core/models/user.models';
import { ToastService } from '../../../../shared/services/toast.service';
import { AuthService } from '../../../../core/services/auth.service';
import { TokenStorageService } from '../../../../core/services/token-storage.service';
import {
  getInitials,
  getUserClaimsFromToken
} from '../../../../core/utils/jwt-claims.util';

type ProfileTab = 'account' | 'security' | 'activity';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private toastService = inject(ToastService);
  private authService = inject(AuthService);
  private tokenStorage = inject(TokenStorageService);

  readonly activeTab = signal<ProfileTab>('account');
  readonly isLoading = signal(true);
  readonly isSavingProfile = signal(false);
  readonly isSavingPassword = signal(false);
  readonly isDeleting = signal(false);
  readonly profile = signal<UserProfile | null>(null);

  readonly tabs: { id: ProfileTab; label: string }[] = [
    { id: 'account', label: 'Account Info' },
    { id: 'security', label: 'Security' },
    { id: 'activity', label: 'Activity Log' }
  ];

  profileForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: [{ value: '', disabled: true }]
  });

  passwordForm: FormGroup = this.fb.group({
    oldPassword: ['', [Validators.required, Validators.minLength(6)]],
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordMatchValidator });

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);

    this.userService.getProfile().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (user) => {
        this.profile.set(user);
        this.patchProfileForm(user);
        this.authService.setCurrentUser(user);
      },
      error: (error) => {
        this.applyFallbackFromToken();
        this.toastService.error(
          typeof error === 'string' ? error : 'Failed to load profile'
        );
      }
    });
  }

  setTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSavingProfile.set(true);
    const fullName = this.profileForm.getRawValue().fullName.trim();

    this.userService.updateProfile({ fullName }).pipe(
      finalize(() => this.isSavingProfile.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.toastService.success('Profile updated successfully');
          this.loadProfile();
        } else {
          this.toastService.error(response.message || 'Failed to update profile');
        }
      },
      error: (error) => {
        this.toastService.error(typeof error === 'string' ? error : 'Failed to update profile');
      }
    });
  }

  cancelProfileEdit(): void {
    const user = this.profile();
    if (user) {
      this.patchProfileForm(user);
    }
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.isSavingPassword.set(true);
    const { oldPassword, newPassword } = this.passwordForm.value;

    this.userService.changePassword({ oldPassword, newPassword }).pipe(
      finalize(() => this.isSavingPassword.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.toastService.success('Password changed successfully');
          this.passwordForm.reset();
        } else {
          this.toastService.error(response.message || 'Failed to change password');
        }
      },
      error: (error) => {
        this.toastService.error(typeof error === 'string' ? error : 'Failed to change password');
      }
    });
  }

  cancelPasswordEdit(): void {
    this.passwordForm.reset();
  }

  deleteAccount(): void {
    const confirmed = confirm(
      'Are you sure you want to permanently delete your account? This action cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    this.isDeleting.set(true);

    this.userService.deleteProfile().pipe(
      finalize(() => this.isDeleting.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.toastService.success('Account deleted successfully');
          this.authService.logout();
        } else {
          this.toastService.error(response.message || 'Failed to delete account');
        }
      },
      error: (error) => {
        this.toastService.error(typeof error === 'string' ? error : 'Failed to delete account');
      }
    });
  }

  displayName(): string {
    return this.profile()?.fullName || this.fallbackClaims()?.fullName || 'Guest';
  }

  displayEmail(): string {
    return this.profile()?.email || this.fallbackClaims()?.email || '';
  }

  displayRole(): string {
    return this.fallbackClaims()?.role || 'Premium Member';
  }

  avatarInitials(): string {
    return getInitials(this.displayName());
  }

  isVerified(): boolean {
    return this.profile()?.isEmailConfirmed ?? false;
  }

  private fallbackClaims() {
    return getUserClaimsFromToken(this.tokenStorage.getToken());
  }

  private applyFallbackFromToken(): void {
    const claims = this.fallbackClaims();
    if (!claims) {
      return;
    }

    this.profileForm.patchValue({
      fullName: claims.fullName,
      email: claims.email
    });
  }

  private patchProfileForm(user: UserProfile): void {
    this.profileForm.patchValue({
      fullName: user.fullName,
      email: user.email
    });
  }

  private passwordMatchValidator(form: FormGroup): { passwordMismatch: boolean } | null {
    const newPassword = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;

    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      return { passwordMismatch: true };
    }

    return null;
  }
}
