import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss'
})
export class ButtonComponent {
  type = input<'button' | 'submit' | 'reset'>('button');
  variant = input<'primary' | 'secondary' | 'danger' | 'ghost'>('primary');
  size = input<'sm' | 'md' | 'lg'>('md');
  disabled = input(false);
  loading = input(false);
  fullWidth = input(false);
  click = output<void>();

  getClasses(): string {
    const classes = ['button'];
    
    classes.push(this.variant());
    classes.push(this.size());
    
    if (this.fullWidth()) {
      classes.push('full-width');
    }
    
    return classes.join(' ');
  }
}
