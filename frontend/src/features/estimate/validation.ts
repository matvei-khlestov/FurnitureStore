import type { FieldError } from '../../types/api.types';
import type { EstimateRequest } from '../../types/order.types';
import { emailError, phoneError } from '../../utils/contactValidation';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'application/pdf': ['pdf'],
};

export const ACCEPT_ATTACHMENTS = Object.keys(FILE_TYPES).join(',');

export function attachmentError(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    return {
      status: 413,
      code: 'FILE_TOO_LARGE',
      message: 'Размер файла не должен превышать 10 МБ.',
    };
  }
  const extension = file.name.split('.').pop()?.toLowerCase();
  const valid = Object.entries(FILE_TYPES).some(
    ([type, extensions]) => type === file.type && extension && extensions.includes(extension),
  );
  if (!file.size || !valid) {
    return {
      status: 415,
      code: 'INVALID_FILE_TYPE',
      message: 'Выберите непустой файл JPEG, PNG, WEBP или PDF.',
    };
  }
}

export function validateEstimate(data: EstimateRequest): FieldError[] {
  const errors: FieldError[] = [];
  if (!data.customerName.trim()) errors.push({ field: 'customerName', message: 'Введите имя.' });
  const email = emailError(data.customerEmail);
  if (email) errors.push({ field: 'customerEmail', message: email });
  const phone = phoneError(data.customerPhone);
  if (phone) errors.push({ field: 'customerPhone', message: phone });
  if (!data.description.trim())
    errors.push({ field: 'description', message: 'Опишите, какая мебель вам нужна.' });
  return errors;
}
