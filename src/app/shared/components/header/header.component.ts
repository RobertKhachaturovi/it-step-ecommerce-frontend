import {
  Component,
  HostListener,
  OnDestroy,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { TokenStorageService } from '../../../core/services/token-storage.service';

export interface NavLink {
  label: string;
  path: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly tokenStorage = inject(TokenStorageService);

  readonly isScrolled = signal(false);
  readonly menuOpen = signal(false);
  readonly isAuthenticated = computed(() => this.tokenStorage.hasValidSession());

  readonly guestLinks: NavLink[] = [
    { label: 'Sign In', path: '/login' },
    { label: 'Register', path: '/register' }
  ];

  readonly authLinks: NavLink[] = [
    { label: 'Home', path: '/home' },
    { label: 'Profile', path: '/profile' }
  ];

  private readonly routerSub = this.router.events
    .pipe(filter((event) => event instanceof NavigationEnd))
    .subscribe(() => this.closeMenu());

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

  ngOnDestroy(): void {
    this.routerSub.unsubscribe();
    document.body.classList.remove('header-menu-open');
  }

  currentLinks(): NavLink[] {
    return this.isAuthenticated() ? this.authLinks : this.guestLinks;
  }

  ctaPath(): string {
    return this.isAuthenticated() ? '/home' : '/register';
  }

  ctaLabel(): string {
    return this.isAuthenticated() ? 'Shop Now' : 'Get Started';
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
