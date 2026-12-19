// src/features/admin/api/adminProductApi.ts
// ─────────────────────────────────────────────────────────────────────────────
// Network adapter for admin product & stock management endpoints.
// Relies on the HttpOnly JWT cookie attached automatically by httpClient.
// ─────────────────────────────────────────────────────────────────────────────

import { httpClient } from '../../../shared/api/httpClient';
import { Product } from '../../catalog';

export interface CreateProductInput {
  name: string;
  description: string;
  price: number;
  availableStock: number;
}

export interface UpdateProductStockInput {
  price: number;
  availableStock: number;
}

interface ProductApiDto {
  id?: string;
  name: string;
  description?: string;
  price: number;
  availableStock?: number;
}

function toProduct(dto: ProductApiDto): Product {
  return {
    id: dto.id ?? '',
    name: dto.name,
    description: dto.description ?? '',
    price: dto.price,
    availableStock: dto.availableStock ?? 0,
  };
}

export const adminProductApi = {
  async listProducts(): Promise<Product[]> {
    const data = await httpClient.get<ProductApiDto[]>('/products');
    return data.map(toProduct);
  },

  async createProduct(input: CreateProductInput): Promise<Product> {
    const data = await httpClient.post<ProductApiDto>('/products', input);
    return toProduct(data);
  },

  async updateProduct(id: string, input: UpdateProductStockInput): Promise<Product> {
    const data = await httpClient.put<ProductApiDto>(`/products/${id}`, input);
    return toProduct(data);
  },
};
