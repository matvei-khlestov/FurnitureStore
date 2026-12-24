import type { PageQuery, Timestamps } from './api.types';

interface CatalogEntry {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Category extends CatalogEntry {
  description: string | null;
  imageUrl: string | null;
}

export interface Material extends CatalogEntry {
  description: string | null;
}

export interface Color extends CatalogEntry {
  hexCode: string;
}

export interface ProductMaterial extends Omit<Material, 'isActive'> {
  priceModifier: number;
}

export interface ProductColor extends Omit<Color, 'isActive'> {
  priceModifier: number;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  isMain: boolean;
  displayOrder: number;
}

export interface ParameterValue {
  id: string;
  value: string;
  priceModifier: number;
  isDefault: boolean;
}

export interface ProductParameter {
  id: string;
  name: string;
  unit: string | null;
  isRequired: boolean;
  values: ParameterValue[];
}

export interface ProductQuery extends PageQuery {
  categoryId?: string;
  materialId?: string;
  colorId?: string;
  search?: string;
}

interface ProductBase extends CatalogEntry {
  categoryId: string;
  basePrice: number;
  averageRating: number;
  reviewCount: number;
}

export interface ProductSummary extends ProductBase {
  mainImageUrl: string | null;
}

export interface Product extends ProductBase, Timestamps {
  categoryName: string;
  description: string | null;
  warranty: string | null;
  images: ProductImage[];
  materials: ProductMaterial[];
  colors: ProductColor[];
  parameters: ProductParameter[];
}

export interface ProductConfiguration {
  materialId: string;
  colorId: string;
  parameterValueIds: string[];
  quantity: number;
}

export interface ProductPrice {
  productId: string;
  basePrice: number;
  materialPriceModifier: number;
  colorPriceModifier: number;
  parametersPriceModifier: number;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}
