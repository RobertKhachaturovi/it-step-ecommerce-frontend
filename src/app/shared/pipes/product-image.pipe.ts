import { Pipe, PipeTransform } from '@angular/core';
import { Product } from '../../core/models/product.models';
import { resolveProductImage } from '../../core/utils/product-image.util';

@Pipe({
  name: 'productImage',
  standalone: true,
  pure: true
})
export class ProductImagePipe implements PipeTransform {
  transform(product: Product | null | undefined): string {
    return resolveProductImage(product?.images, product as unknown as Record<string, unknown>);
  }
}
