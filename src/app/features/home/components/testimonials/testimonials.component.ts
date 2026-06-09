import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';

interface Testimonial {
  quote: string;
  author: string;
  role: string;
  rating: number;
}

@Component({
  selector: 'app-testimonials',
  standalone: true,
  imports: [RevealOnScrollDirective],
  templateUrl: './testimonials.component.html',
  styleUrl: './testimonials.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TestimonialsComponent {
  readonly testimonials: Testimonial[] = [
    {
      quote:
        'The quality exceeded my expectations. Every piece feels premium and the delivery was incredibly fast.',
      author: 'Sophie Laurent',
      role: 'Fashion Buyer, Paris',
      rating: 5
    },
    {
      quote:
        'Finally a store that balances luxury aesthetics with streetwear edge. My go-to for statement pieces.',
      author: 'Marcus Chen',
      role: 'Creative Director',
      rating: 5
    },
    {
      quote:
        'Customer support helped me find the perfect size. The entire experience felt personal and refined.',
      author: 'Elena Vasquez',
      role: 'Style Consultant',
      rating: 5
    }
  ];

  readonly activeIndex = signal(0);

  prev(): void {
    const len = this.testimonials.length;
    this.activeIndex.update((i) => (i - 1 + len) % len);
  }

  next(): void {
    const len = this.testimonials.length;
    this.activeIndex.update((i) => (i + 1) % len);
  }

  goTo(index: number): void {
    this.activeIndex.set(index);
  }
}
