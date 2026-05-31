import { Pipe, PipeTransform } from '@angular/core';
import { getInitials } from '../../core/utils/jwt-claims.util';

@Pipe({
  name: 'brandInitials',
  standalone: true,
  pure: true
})
export class BrandInitialsPipe implements PipeTransform {
  transform(name: string | null | undefined): string {
    return getInitials(name || 'Brand');
  }
}
