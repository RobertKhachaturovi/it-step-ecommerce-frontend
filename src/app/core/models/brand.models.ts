export interface Brand {
  id: number;
  name: string;
  logoUrl: string | null;
  description: string | null;
}

export interface BrandsApiResponse {
  status?: number;
  message?: string | null;
  isSuccess?: boolean;
  value: Brand[] | null;
}
