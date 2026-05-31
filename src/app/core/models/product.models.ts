import { ApiResponse } from './auth.models';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  discountPrice: number | null;
  images: string[];
  imagesJson?: string;
  categoryId: number;
  categoryName: string;
  brandId: number;
  brandName: string;
  gender: string;
  sizes: string[];
  colors: string[];
  stockQuantity: number;
  createdAt: string;
  popularityScore: number;
  averageRating: number;
  reviewsCount: number;
  isFeatured: boolean;
  isOnSale: boolean;
  isInStock: boolean;
  material: string | null;
  country: string | null;
}

export interface ProductCategory {
  id: number;
  name: string;
  description: string | null;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  subCategories: ProductCategory[];
}

export interface PaginatedProducts {
  items: Product[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export type ProductsApiResponse = ApiResponse<PaginatedProducts>;
export type ProductApiResponse = ApiResponse<Product>;
export type ProductCategoriesApiResponse = ApiResponse<ProductCategory[]>;
