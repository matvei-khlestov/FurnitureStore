import { USE_MOCK_API } from '../config/env';
import type {
  AddCartItemRequest,
  Cart,
  CartItem,
  UpdateCartItemRequest,
} from '../types/cart.types';
import { restCart } from './api/restCart';
import { mockCart } from './mock/mockCart';

export interface CartService {
  get(token: string, signal?: AbortSignal, onPricesChanged?: () => void): Promise<Cart>;
  add(data: AddCartItemRequest, token: string, signal?: AbortSignal): Promise<CartItem>;
  update(
    id: string,
    data: UpdateCartItemRequest,
    token: string,
    signal?: AbortSignal,
  ): Promise<CartItem>;
  remove(id: string, token: string, signal?: AbortSignal): Promise<void>;
  clear(token: string, signal?: AbortSignal): Promise<void>;
}

export const cartService: CartService = USE_MOCK_API ? mockCart : restCart;
