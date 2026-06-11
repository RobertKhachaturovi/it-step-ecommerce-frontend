import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';

interface Category {
  name: string;
  description: string;
  image: string;
  link: string;
}

@Component({
  selector: 'app-featured-categories',
  standalone: true,
  imports: [RevealOnScrollDirective],
  templateUrl: './featured-categories.component.html',
  styleUrl: './featured-categories.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeaturedCategoriesComponent {
  readonly categories: Category[] = [
    {
      name: 'Outerwear',
      description: 'Premium jackets and coats for every season.',
      image: 'assets/images/categories/outerwear.jpg',
      link: '/shop?category=outerwear'
    },
    {
      name: 'Hoodies',
      description: 'Luxury streetwear hoodies with unique designs.',
      image: 'assets/images/categories/hoodies.jpg',
      link: '/shop?category=hoodies'
    },
    {
      name: 'Accessories',
      description: 'Complete your look with premium accessories.',
      image: 'assets/images/categories/accessories.jpg',
      link: '/shop?category=accessories'
    },
    {
      name: 'Footwear',
      description: 'Statement sneakers and premium footwear.',
      image: 'assets/images/categories/footwear.jpg',
      link: '/shop?category=footwear'
    }
  ];

  trackByCategoryName(_: number, category: Category): string {
    return category.name;
  }
}