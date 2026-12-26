import { createContext } from 'react';
import type { Cart, CartItem } from '../types/cart.types';
import type { ProductConfiguration } from '../types/product.types';

export interface CartSelection {
  productId: string;
  configuration?: ProductConfiguration;
  previewPrice?: number;
  materialId?: string;
  colorId?: string;
}

export type CartResult =
  | { status: 'success' | 'configure' | 'cancelled' | 'outdated' }
  | { status: 'error'; message: string };

export interface CartContextValue extends Cart {
  itemCount: number;
  loading: boolean;
  error: string | null;
  pending: boolean;
  clearing: boolean;
  notice: { message: string; success: boolean } | null;
  pricesChanged: boolean;
  isAdding(productId: string): boolean;
  isPending(id: string): boolean;
  add(selection: CartSelection): Promise<CartResult>;
  update(
    item: CartItem,
    configuration: ProductConfiguration,
    previewPrice?: number,
  ): Promise<CartResult>;
  changeQuantity(item: CartItem, quantity: number): Promise<CartResult>;
  remove(item: CartItem): Promise<CartResult>;
  clear(): Promise<CartResult>;
  refresh(): Promise<CartResult>;
  checkout(
    selected: CartItem[],
    create: (signal: AbortSignal) => Promise<void>,
  ): Promise<CartResult>;
  reload(): void;
  dismissNotice(): void;
}

export const CartContext = createContext<CartContextValue | null>(null);
