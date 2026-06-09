import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import { Brand } from '../../../../core/models/brand.models';
import { BrandService } from '../../../../core/services/brand.service';

interface VM {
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
  private brandService = inject(BrandService);

  readonly vm$ = timer(0, 30000).pipe(
    switchMap(() =>
      this.brandService.getBrands().pipe(
        map(
          (brands): VM => ({
            brands,
            loading: false,
            error: null,
          })
        ),
        catchError(() =>
          of({
            brands: [],
            loading: false,
            error: 'Unable to load brands right now.',
          })
        )
      )
    ),
    startWith({
      brands: [],
      loading: true,
      error: null,
    } as VM)
  );

  getInitials(name: string): string {
    return (
      name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join('') || 'BR'
    );
  }

  trackByBrandId(_: number, b: Brand) {
    return b.id;
  }
}
