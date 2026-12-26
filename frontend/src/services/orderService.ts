import { USE_MOCK_API } from '../config/env';
import type {
  Order,
  OrderPrice,
  OrderPriceRequest,
  CreateOrderRequest,
  OrderFiles,
} from '../types/order.types';
import { restOrders } from './api/restOrders';
import { mockOrders } from './mock/mockOrders';

export interface OrderService {
  demoNotice?: string;
  calculatePrice(data: OrderPriceRequest, token: string, signal?: AbortSignal): Promise<OrderPrice>;
  create(
    data: CreateOrderRequest,
    files: OrderFiles,
    token: string,
    signal?: AbortSignal,
  ): Promise<Order>;
}

export const orderService: OrderService = USE_MOCK_API ? mockOrders : restOrders;
