import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { publicGuard } from './core/guards/public.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
    canActivate: [publicGuard]
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/pages/register/register.component').then((m) => m.RegisterComponent),
    canActivate: [publicGuard]
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/pages/verify-email/verify-email.component').then(
        (m) => m.VerifyEmailComponent
      ),
    canActivate: [publicGuard]
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
    canActivate: [publicGuard]
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/pages/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
    canActivate: [publicGuard]
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./features/home/pages/home/home.component').then((m) => m.HomeComponent),
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./features/profile/pages/profile/profile.component').then((m) => m.ProfileComponent),
    canActivate: [authGuard]
  },
  {
    path: 'shop',
    loadComponent: () =>
      import('./features/shop/pages/shop/shop.component').then((m) => m.ShopComponent),
    canActivate: [authGuard]
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./features/products/pages/product-details/product-details.component').then(
        (m) => m.ProductDetailsComponent
      ),
    canActivate: [authGuard]
  },
  {
    path: 'cart',
    loadComponent: () =>
      import('./features/cart/pages/cart/cart.component').then((m) => m.CartComponent),
    canActivate: [authGuard]
  },
  {
    path: 'wishlist',
    loadComponent: () =>
      import('./features/wishlist/pages/wishlist/wishlist.component').then((m) => m.WishlistComponent),
    canActivate: [authGuard]
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./features/admin/layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/pages/dashboard/dashboard.component').then((m) => m.AdminDashboardComponent)
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/admin/pages/products/products.component').then((m) => m.AdminProductsComponent)
      },
      {
        path: 'products/create',
        loadComponent: () =>
          import('./features/admin/pages/products/product-form.component').then((m) => m.ProductFormComponent)
      },
      {
        path: 'products/edit/:id',
        loadComponent: () =>
          import('./features/admin/pages/products/product-form.component').then((m) => m.ProductFormComponent)
      },
      {
        path: 'brands',
        loadComponent: () =>
          import('./features/admin/pages/brands/brands.component').then((m) => m.AdminBrandsComponent)
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/admin/pages/categories/categories.component').then((m) => m.AdminCategoriesComponent)
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./features/admin/pages/orders/orders.component').then((m) => m.AdminOrdersComponent)
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/pages/users/users.component').then((m) => m.AdminUsersComponent)
      },
      {
        path: 'coupons',
        loadComponent: () =>
          import('./features/admin/pages/coupons/coupons.component').then((m) => m.AdminCouponsComponent)
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/admin/pages/reviews/reviews.component').then((m) => m.AdminReviewsComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: '/login'
  }
];
