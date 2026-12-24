import type { Timestamps } from './api.types';
import type { ProductConfiguration } from './product.types';

export interface CartItemParameter {
  parameterId: string;
  parameterValueId: string;
  name: string;
  value: string;
  unit: string | null;
  priceModifier: number;
}

export interface AddCartItemRequest extends ProductConfiguration {
  productId: string;
}

export type UpdateCartItemRequest = Pick<ProductConfiguration, 'quantity'> | ProductConfiguration;

export interface CartItem extends Omit<AddCartItemRequest, 'parameterValueIds'>, Timestamps {
  id: string;
  productName: string;
  imageUrl: string | null;
  materialName: string;
  colorName: string;
  colorHexCode: string | null;
  isAvailable: boolean;
  calculatedPrice: number;
  totalPrice: number;
  parameters: CartItemParameter[];
}

export interface Cart {
  items: CartItem[];
  totalQuantity: number;
  totalPrice: number;
}
