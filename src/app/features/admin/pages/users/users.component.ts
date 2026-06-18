import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from '../../../../core/services/user.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss'
})
export class AdminUsersComponent implements OnInit {
  private userService = inject(UserService);

  users = signal<any[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.userService.getAllUsers().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        // Handle various response shapes
        if (response == null) {
          this.users.set([]);
          return;
        }

        // ApiResponse wrapper
        if (response.isSuccess !== undefined) {
          if (response.isSuccess && response.value) {
            this.users.set(Array.isArray(response.value) ? response.value : []);
          } else {
            this.error.set(response.message || 'Failed to load users');
          }
          return;
        }

        // Direct array response
        if (Array.isArray(response)) {
          this.users.set(response);
          return;
        }

        // Items wrapper (like paginated responses)
        if (response.items && Array.isArray(response.items)) {
          this.users.set(response.items);
          return;
        }

        // Unknown shape - try to use it as-is if it looks like an array
        this.error.set('Unexpected response format');
      },
      error: (err: any) => {
        const message = typeof err === 'string' ? err : (err?.message || 'An error occurred while loading users');
        this.error.set(message);
      }
    });
  }

  deleteUser(id: number): void {
    if (!confirm('Are you sure you want to delete this user?')) {
      return;
    }

    this.isLoading.set(true);
    this.userService.deleteUser(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess) {
          this.loadUsers();
        } else {
          this.error.set(response.message || 'Failed to delete user');
        }
      },
      error: (err: any) => {
        this.error.set(err.message || 'An error occurred while deleting user');
      }
    });
  }
}
