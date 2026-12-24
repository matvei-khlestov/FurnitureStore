import type { MessageResponse } from '../types/api.types';

export type Row = Record<string, unknown>;

export function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isText(value: unknown) {
  return value === null || typeof value === 'string';
}

export function hasDates(item: Row) {
  return typeof item.createdAt === 'string' && typeof item.updatedAt === 'string';
}

export function isMessage(value: unknown): value is MessageResponse {
  return isRow(value) && typeof value.message === 'string' && value.message.trim().length > 0;
}
