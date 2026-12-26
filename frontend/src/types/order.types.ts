import type { Timestamps, UploadedFile } from './api.types';

export type OrderStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'READY'
  | 'PICKED_UP'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED';

export type DeliveryType = 'PICKUP' | 'DELIVERY';

interface CustomerContacts {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface EstimateRequest extends CustomerContacts {
  description: string;
}

type DeliveryOptions = (
  | { deliveryType: 'DELIVERY'; deliveryAddress: string }
  | { deliveryType: 'PICKUP'; deliveryAddress?: null }
) & { assemblyRequired: boolean };

export type OrderPriceRequest = DeliveryOptions & { cartItemIds: string[] };

export interface OrderPrice {
  calculationId: string;
  itemsPrice: number;
  deliveryPrice: number;
  assemblyPrice: number;
  totalPrice: number;
}

export type CreateOrderRequest = CustomerContacts &
  DeliveryOptions & {
    calculationId: string;
    comment?: string | null;
    items: { cartItemId: string; comment?: string | null }[];
  };

export interface OrderFiles {
  attachments: File[];
  itemAttachments: Record<string, File[]>;
}

export interface Attachment extends UploadedFile {
  id: string;
  uploadedAt: string;
}

export interface OrderAttachment extends Attachment {
  orderId: string;
  orderItemId: string | null;
}

export interface OrderItemParameter {
  id: string;
  parameterName: string;
  parameterValue: string;
  unit: string | null;
  priceModifier: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  materialName: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  comment: string | null;
  parameters: OrderItemParameter[];
  attachments: Attachment[];
}

interface OrderBase {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  deliveryType: DeliveryType;
  assemblyRequired: boolean;
  totalPrice: number;
  createdAt: string;
}

export interface OrderSummary extends OrderBase {
  itemCount: number;
}

export interface Order extends OrderBase, CustomerContacts, Timestamps {
  deliveryAddress: string | null;
  deliveryPrice: number;
  assemblyPrice: number;
  comment: string | null;
  rejectionReason: string | null;
}

export interface OrderDetails extends Order {
  items: OrderItem[];
  attachments: Attachment[];
}

export interface OrderStatusHistoryEntry {
  id: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  comment: string | null;
  changedAt: string;
  changedBy?: string;
}
