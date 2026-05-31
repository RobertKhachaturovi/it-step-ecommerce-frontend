const DEFAULT_PRODUCT_IMAGE = 'https://placehold.co/300x300/101018/c9a84c?text=Product';
const DEFAULT_PRODUCT_IMAGE_LARGE = 'https://placehold.co/700x700/101018/c9a84c?text=Product';
const DEFAULT_CART_IMAGE = 'https://placehold.co/88x88/0d0d1a/c9a84c?text=Item';

export function resolveProductImage(
  images?: string[] | null,
  fallback = DEFAULT_PRODUCT_IMAGE
): string {
  return images?.[0] || fallback;
}

export function resolveProductImageLarge(images?: string[] | null): string {
  return resolveProductImage(images, DEFAULT_PRODUCT_IMAGE_LARGE);
}

export function resolveCartItemImage(
  image: string | null | undefined,
  index = 0
): string {
  return image || `https://placehold.co/88x88/0d0d1a/c9a84c?text=${index + 1}`;
}

export const PRODUCT_IMAGE_FALLBACK = DEFAULT_PRODUCT_IMAGE;
