import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrderService } from '../../../../core/services/order.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss'
})
export class AdminOrdersComponent implements OnInit {
  private orderService = inject(OrderService);
  private fb = inject(FormBuilder);

  orders = signal<any[]>([]);
  isLoading = signal(false);
  isUpdating = signal(false);
  error = signal<string | null>(null);
  selectedOrder = signal<any | null>(null);

  statusForm: FormGroup;

  constructor() {
    this.statusForm = this.fb.group({
      status: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.orderService.getOrders().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess && response.value) {
          this.orders.set(response.value);
        } else {
          this.error.set('Failed to load orders');
        }
      },
      error: (err: any) => {
        this.error.set('An error occurred while loading orders');
      }
    });
  }

  selectOrder(order: any): void {
    this.selectedOrder.set(order);
    this.statusForm.patchValue({ status: order.status });
  }

  closeOrderDetails(): void {
    this.selectedOrder.set(null);
    this.statusForm.reset();
  }

  updateOrderStatus(): void {
    if (!this.selectedOrder() || this.statusForm.invalid) {
      return;
    }

    this.isUpdating.set(true);
    const orderId = this.selectedOrder().id;
    const status = this.statusForm.value.status;

    this.orderService.updateOrderStatus(orderId, status).pipe(
      finalize(() => this.isUpdating.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess) {
          this.closeOrderDetails();
          this.loadOrders();
        } else {
          this.error.set(response.message || 'Failed to update order status');
        }
      },
      error: (err: any) => {
        this.error.set(err.message || 'An error occurred while updating order status');
      }
    });
  }

  getStatusColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'Pending': '#ffc107',
      'Processing': '#17a2b8',
      'Shipped': '#007bff',
      'Delivered': '#28a745',
      'Cancelled': '#dc3545'
    };
    return statusColors[status] || '#6c757d';
  }
}
