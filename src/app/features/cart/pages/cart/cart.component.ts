import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { Cart, CartItem } from '../../../../core/models/cart.models';
import { CartService } from '../../../../core/services/cart.service';
import { OrderService } from '../../../../core/services/order.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { resolveCartItemImage } from '../../../../core/utils/product-image.util';
@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CartComponent implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly cart = signal<Cart | null>(null);
  readonly error = signal<string | null>(null);
  readonly checkoutOpen = signal(false);
  readonly placingOrder = signal(false);
  readonly itemImages = computed(() => {
    const items = this.cart()?.items ?? [];
    return new Map(items.map((item, index) => [item.id, resolveCartItemImage(item.productImage, index)]));
  });

  readonly checkoutForm = this.fb.nonNullable.group({
    shippingAddress: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(200)]],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^\+[1-9]\d{7,14}$/)]]
  });

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.loading.set(true);
    this.error.set(null);
    this.cartService
      .getCart()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          const mapped = this.cartService.toCart(response.value);
          this.cart.set(mapped);
          this.cartService.setCart(mapped);
        },
        error: (err) => this.error.set(typeof err === 'string' ? err : 'Failed to load cart')
      });
  }

  toggleCheckout(): void {
    this.checkoutOpen.update((open) => !open);
  }

  placeOrder(): void {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    const current = this.cart();
    if (!current?.items.length) {
      return;
    }

    this.placingOrder.set(true);
    this.orderService
      .createOrder(this.checkoutForm.getRawValue())
      .pipe(
        finalize(() => this.placingOrder.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (!response.isSuccess) {
            this.toast.error(response.message || 'Failed to place order');
            return;
          }

          const emptyCart: Cart = { items: [], totalItems: 0, totalPrice: 0 };
          this.cart.set(emptyCart);
          this.cartService.setCart(emptyCart);
          this.cartService.invalidateCartCache();
          this.checkoutOpen.set(false);
          this.checkoutForm.reset();
          this.toast.success(response.message || 'Order placed successfully');
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to place order')
      });
  }

  increase(item: CartItem): void {
    this.updateQty(item, item.quantity + 1);
  }

  decrease(item: CartItem): void {
    if (item.quantity <= 1) {
      this.remove(item.id);
      return;
    }
    this.updateQty(item, item.quantity - 1);
  }

  remove(cartItemId: number): void {
    this.optimisticMutate(
      (cart) => this.recalculateCart({
        ...cart,
        items: cart.items.filter((i) => i.id !== cartItemId)
      }),
      this.cartService.removeCartItem(cartItemId),
      'Failed to remove item'
    );
  }

  clear(): void {
    this.optimisticMutate(
      () => ({ items: [], totalItems: 0, totalPrice: 0 }),
      this.cartService.clearCart(),
      'Failed to clear cart'
    );
  }

  private updateQty(item: CartItem, quantity: number): void {
    this.optimisticMutate(
      (cart) => this.recalculateCart({
        ...cart,
        items: cart.items.map((i) =>
          i.id === item.id ? { ...i, quantity, totalPrice: i.price * quantity } : i
        )
      }),
      this.cartService.updateCartItem({ cartItemId: item.id, quantity }),
      'Failed to update quantity'
    );
  }

  private optimisticMutate(
    apply: (cart: Cart) => Cart,
    request$: Observable<unknown>,
    errorMessage: string
  ): void {
    const current = this.cart();
    if (!current) {
      return;
    }

    const previous = structuredClone(current);
    const optimistic = apply(structuredClone(current));

    this.cart.set(optimistic);
    this.cartService.setCart(optimistic);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: (err) => {
        this.cart.set(previous);
        this.cartService.setCart(previous);
        this.toast.error(typeof err === 'string' ? err : errorMessage);
      }
    });
  }

  private recalculateCart(cart: Cart): Cart {
    const items = cart.items.map((item) => ({
      ...item,
      totalPrice: item.price * item.quantity
    }));

    return {
      items,
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: items.reduce((sum, item) => sum + item.totalPrice, 0)
    };
  }
}
