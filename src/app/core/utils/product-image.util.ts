const DEFAULT_PRODUCT_IMAGE = 'https://placehold.co/300x300/101018/c9a84c?text=Product';
const DEFAULT_PRODUCT_IMAGE_LARGE = 'https://placehold.co/700x700/101018/c9a84c?text=Product';
const DEFAULT_CART_IMAGE = 'https://placehold.co/88x88/0d0d1a/c9a84c?text=Item';

export function resolveProductImage(
  images?: string[] | string | null,
  product?: Record<string, unknown> | null,
  fallback = DEFAULT_PRODUCT_IMAGE
): string {
  // Handle case where images comes as a JSON string (e.g. from API)
  let parsedImages: string[] | null = null;

  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      parsedImages = Array.isArray(parsed) ? parsed : null;
    } catch {
      parsedImages = null;
    }
  } else if (Array.isArray(images)) {
    parsedImages = images;
  }

  // If images is empty, try imagesJson from the product object
  if ((!parsedImages || parsedImages.length === 0) && product?.['imagesJson']) {
    try {
      const parsed = JSON.parse(product['imagesJson'] as string);
      parsedImages = Array.isArray(parsed) ? parsed : null;
    } catch {
      // fallback to default
    }
  }

  return parsedImages?.[0] || fallback;
}

export function resolveProductImageLarge(
  images?: string[] | string | null,
  product?: Record<string, unknown> | null
): string {
  return resolveProductImage(images, product, DEFAULT_PRODUCT_IMAGE_LARGE);
}

export function resolveCartItemImage(
  image: string | null | undefined,
  index = 0
): string {
  return image || `https://placehold.co/88x88/0d0d1a/c9a84c?text=${index + 1}`;
}

export const PRODUCT_IMAGE_FALLBACK = DEFAULT_PRODUCT_IMAGE;