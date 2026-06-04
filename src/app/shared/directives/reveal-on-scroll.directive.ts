import {
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  PLATFORM_ID
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Directive({
  selector: '[appReveal]',
  standalone: true
})
export class RevealOnScrollDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);

  readonly delay = input(0);
  readonly variant = input<'up' | 'fade' | 'scale'>('up');

  private observer?: IntersectionObserver;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.el.nativeElement.classList.add('reveal--visible');
      return;
    }

    const node = this.el.nativeElement;
    node.classList.add('reveal', `reveal--${this.variant()}`);

    if (this.delay()) {
      node.style.setProperty('--reveal-delay', `${this.delay()}ms`);
    }

    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('reveal--visible');
          this.observer?.unobserve(node);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -48px 0px' }
    );

    this.observer.observe(node);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
