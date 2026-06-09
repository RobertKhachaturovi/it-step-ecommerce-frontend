import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';

interface Feature {
  icon: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-why-choose-us',
  standalone: true,
  imports: [RevealOnScrollDirective],
  templateUrl: './why-choose-us.component.html',
  styleUrl: './why-choose-us.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WhyChooseUsComponent {
  readonly features: Feature[] = [
    {
      icon: '✦',
      title: 'Premium Quality',
      description: 'Curated materials and craftsmanship in every piece we offer.'
    },
    {
      icon: '⚡',
      title: 'Fast Delivery',
      description: 'Express shipping with real-time tracking on all orders.'
    },
    {
      icon: '↩',
      title: 'Easy Returns',
      description: 'Hassle-free 30-day returns on eligible luxury items.'
    },
    {
      icon: '◈',
      title: '24/7 Support',
      description: 'Dedicated concierge team ready to assist you anytime.'
    }
  ];
}
