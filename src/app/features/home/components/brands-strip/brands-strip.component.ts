import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrandInitialsPipe } from '../../../../shared/pipes/brand-initials.pipe';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';
import { BrandService } from '../../../../core/services/brand.service';
import { Brand } from '../../../../core/models/brand.models';
import { trackByIndex } from '../../../../core/utils/track-by.util';

@Component({
  selector: 'app-brands-strip',
  standalone: true,
  imports: [BrandInitialsPipe, RevealOnScrollDirective],
  templateUrl: './brands-strip.component.html',
  styleUrl: './brands-strip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BrandsStripComponent implements OnInit {
  private readonly brandService = inject(BrandService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly brands = signal<Brand[]>([]);
  readonly loopBrands = signal<Brand[]>([]);

  readonly trackByIndex = trackByIndex;

  ngOnInit(): void {
    this.loadBrands();
  }

  retry(): void {
    this.loadBrands(true);
  }

  private loadBrands(force = false): void {
    this.loading.set(true);
    this.error.set(null);

    this.brandService
      .getBrands(force)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (brands) => {
          this.brands.set(brands);
          this.loopBrands.set([...brands, ...brands]);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load brands right now.');
          this.brands.set([]);
          this.loopBrands.set([]);
          this.loading.set(false);
        }
      });
  }
}
