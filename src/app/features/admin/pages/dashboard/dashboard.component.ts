import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, AdminStatistics } from '../../services/admin.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);

  statistics = signal<AdminStatistics | null>(null);
  isLoading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadStatistics();
  }

  loadStatistics(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.adminService.getStatistics().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess && response.value) {
          this.statistics.set(response.value);
        } else {
          this.error.set(response.message || 'Failed to load statistics');
        }
      },
      error: (err) => {
        this.error.set(err.message || 'An error occurred while loading statistics');
      }
    });
  }
}
