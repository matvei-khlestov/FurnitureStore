import { USE_MOCK_API } from '../config/env';
import type { Page, PageQuery } from '../types/api.types';
import type {
  Order,
  OrderAttachment,
  OrderDetails,
  OrderStatus,
  OrderStatusHistoryEntry,
  OrderSummary,
  OrderPrice,
  OrderPriceRequest,
  CreateOrderRequest,
  OrderFiles,
} from '../types/order.types';
import { restOrders } from './api/restOrders';
import { mockOrders } from './mock/mockOrders';

export interface OrderService {
  demoNotice?: string;
  getAll(
    query: PageQuery & { status?: OrderStatus },
    token: string,
    signal?: AbortSignal,
  ): Promise<Page<OrderSummary>>;
  getById(orderId: string, token: string, signal?: AbortSignal): Promise<OrderDetails>;
  getHistory(
    orderId: string,
    token: string,
    signal?: AbortSignal,
  ): Promise<OrderStatusHistoryEntry[]>;
  getAttachments(orderId: string, token: string, signal?: AbortSignal): Promise<OrderAttachment[]>;
  downloadNotice?: string;
  download(
    orderId: string,
    attachment: Pick<OrderAttachment, 'id' | 'fileName' | 'fileType'>,
    token: string,
    signal?: AbortSignal,
  ): Promise<File>;
  cancel(orderId: string, token: string, signal?: AbortSignal): Promise<Order>;
  watchOrders?(userId: string, orderId: string | undefined, refresh: () => void): () => void;
  calculatePrice(data: OrderPriceRequest, token: string, signal?: AbortSignal): Promise<OrderPrice>;
  create(
    data: CreateOrderRequest,
    files: OrderFiles,
    token: string,
    signal?: AbortSignal,
  ): Promise<Order>;
}

export const orderService: OrderService = USE_MOCK_API ? mockOrders : restOrders;
