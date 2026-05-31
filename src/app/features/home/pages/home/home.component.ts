import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeroSectionComponent } from '../../components/hero-section/hero-section.component';
import { BrandsStripComponent } from '../../components/brands-strip/brands-strip.component';
import { TopRatedProductsComponent } from '../../components/top-rated-products/top-rated-products.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [HeroSectionComponent, BrandsStripComponent, TopRatedProductsComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent {}
