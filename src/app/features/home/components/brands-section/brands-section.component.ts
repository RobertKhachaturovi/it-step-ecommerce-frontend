import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import { Brand } from '../../../../core/models/brand.models';
import { BrandService } from '../../../../core/services/brand.service';

interface BrandsSectionViewModel {
  brands: Brand[];
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-brands-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './brands-section.component.html',
  styleUrl: './brands-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandsSectionComponent {
  private readonly brandService = inject(BrandService);
  private readonly refreshIntervalMs = 30000;

  readonly vm$ = timer(0, this.refreshIntervalMs).pipe(
    switchMap(() =>
      this.brandService.getBrands().pipe(
        map((brands): BrandsSectionViewModel => ({
          brands,
          loading: false,
          error: null,
        })),
        catchError(() =>
          of({
            brands: [],
            loading: false,
            error: 'Unable to load brands right now.',
          } as BrandsSectionViewModel),
        ),
      ),
    ),
    startWith({
      brands: [],
      loading: true,
      error: null,
    } as BrandsSectionViewModel),
  );

  getInitials(name: string): string {
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');

    return initials || 'BR';
  }

  trackByBrandId(_: number, brand: Brand): number {
    return brand.id;
  }
}
