import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HeroSectionComponent } from '../../components/hero-section/hero-section.component';
import { BrandsStripComponent } from '../../components/brands-strip/brands-strip.component';
import { FeaturedCategoriesComponent } from '../../components/featured-categories/featured-categories.component';
import { HomeProductsSectionComponent } from '../../components/home-products-section/home-products-section.component';
import { PromoBannerComponent } from '../../components/promo-banner/promo-banner.component';
import { WhyChooseUsComponent } from '../../components/why-choose-us/why-choose-us.component';
import { TestimonialsComponent } from '../../components/testimonials/testimonials.component';
import { NewsletterComponent } from '../../components/newsletter/newsletter.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    HeroSectionComponent,
    BrandsStripComponent,
    FeaturedCategoriesComponent,
    HomeProductsSectionComponent,
    PromoBannerComponent,
    WhyChooseUsComponent,
    TestimonialsComponent,
    NewsletterComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent {}
