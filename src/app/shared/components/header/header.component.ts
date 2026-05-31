import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { TokenStorageService } from '../../../core/services/token-storage.service';
import { CommonModule } from '@angular/common';

export interface NavLink {
  label: string;
  path: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isScrolled = signal(false);
  readonly menuOpen = signal(false);
  readonly isAuthenticated = computed(() => this.tokenStorage.hasValidSession());

  private readonly guestLinks: NavLink[] = [
    { label: 'Sign In', path: '/login' },
    { label: 'Register', path: '/register' }
  ];

  private readonly authLinks: NavLink[] = [
    { label: 'Home', path: '/home' },
    { label: 'Shop', path: '/shop' },
    { label: 'Wishlist', path: '/wishlist' },
    { label: 'Cart', path: '/cart' },
    { label: 'Profile', path: '/profile' }
  ];

  readonly currentLinks = computed(() =>
    this.isAuthenticated() ? this.authLinks : this.guestLinks
  );

  readonly ctaPath = computed(() => (this.isAuthenticated() ? '/shop' : '/register'));

  readonly ctaLabel = computed(() => (this.isAuthenticated() ? 'Shop Now' : 'Get Started'));

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.closeMenu());
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.isScrolled.set(window.scrollY > 24);
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.menuOpen()) {
      this.closeMenu();
    }
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    this.syncBodyScrollLock();
  }

  closeMenu(): void {
    if (!this.menuOpen()) {
      return;
    }

    this.menuOpen.set(false);
    this.syncBodyScrollLock();
  }

  logout(): void {
    this.closeMenu();
    this.authService.logout();
  }

  private syncBodyScrollLock(): void {
    document.body.classList.toggle('header-menu-open', this.menuOpen());
  }
}
