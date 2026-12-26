import type { FieldError } from '../../types/api.types';
import type { EstimateRequest } from '../../types/order.types';
import { emailError, phoneError } from '../../utils/contactValidation';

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
