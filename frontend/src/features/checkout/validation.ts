import type { FieldError } from '../../types/api.types';
import type { CreateOrderRequest, OrderFiles, OrderPriceRequest } from '../../types/order.types';
import { attachmentError, matchesFileType } from '../../utils/attachmentValidation';
import { emailError, phoneError, normalizeEmail } from '../../utils/contactValidation';

export function orderFileError(file: File) {
  if (file.name.length > 255) return 'Имя файла не должно превышать 255 символов.';
  if (!file.name.includes('.')) return 'Укажите файл с расширением JPEG, PNG, WebP или PDF.';
  return attachmentError(file)?.message;
}

function cleanText(value: string) {
  return (typeof value === 'string' ? value : '').trim().replace(/\s+/g, ' ');
}

export function contacts({
  customerName,
  customerEmail,
  customerPhone,
}: Pick<CreateOrderRequest, 'customerName' | 'customerEmail' | 'customerPhone'>) {
  return {
    customerName: cleanText(customerName),
    customerEmail: normalizeEmail(typeof customerEmail === 'string' ? customerEmail : ''),
    customerPhone: cleanText(customerPhone),
  };
}

function validateContacts(data: CreateOrderRequest) {
  const issues: FieldError[] = [];
  if (!data.customerName) issues.push({ field: 'customerName', message: 'Введите имя и фамилию.' });
  else if (data.customerName.length > 255)
    issues.push({ field: 'customerName', message: 'Укажите не более 255 символов.' });
  const phone = phoneError(data.customerPhone);
  const email = emailError(data.customerEmail);
  if (email) issues.push({ field: 'customerEmail', message: email });
  if (phone) issues.push({ field: 'customerPhone', message: phone });
  return issues;
}

export const ADDRESS_LIMIT = 500;
export const COMMENT_LIMIT = 2000;
export function lengthOf(value: string) {
  return Array.from(value.trim()).length;
}

export function addressError(address: string) {
  if (!address.trim()) return 'Введите адрес доставки.';
  if (lengthOf(address) > ADDRESS_LIMIT) return 'Укажите адрес не длиннее 500 символов.';
}

export function deliveryErrors(data: OrderPriceRequest | CreateOrderRequest): FieldError[] {
  if (data.deliveryType !== 'PICKUP' && data.deliveryType !== 'DELIVERY')
    return [{ field: 'deliveryType', message: 'Выберите способ получения.' }];
  if (
    typeof data.assemblyRequired !== 'boolean' ||
    (data.deliveryType === 'PICKUP' && data.assemblyRequired)
  )
    return [{ field: 'assemblyRequired', message: 'Сборка доступна только при доставке.' }];
  if (data.deliveryType === 'DELIVERY') {
    const message = addressError(
      typeof data.deliveryAddress === 'string' ? data.deliveryAddress : '',
    );
    if (message) return [{ field: 'deliveryAddress', message }];
  }
  return [];
}

export function validateOrder(data: CreateOrderRequest) {
  const errors = validateContacts(data);
  errors.push(...deliveryErrors(data));
  function comment(value: string | null | undefined, field: string) {
    if (value != null && (typeof value !== 'string' || lengthOf(value) > COMMENT_LIMIT))
      errors.push({ field, message: 'Укажите не более 2 000 символов.' });
  }
  comment(data.comment, 'comment');
  for (const item of data.items) comment(item.comment, 'itemComment_' + item.cartItemId);
  return errors;
}

interface FileIssue extends FieldError {
  status: number;
  code: string;
}
export async function validateFiles(files: OrderFiles): Promise<FileIssue[]> {
  const groups = [
    ['attachments', files.attachments] as const,
    ...Object.entries(files.itemAttachments).map(
      ([id, list]) => ['itemAttachments_' + id, list] as const,
    ),
  ];
  const issues: FileIssue[] = [];
  for (const [field, list] of groups) {
    for (const file of list) {
      let message = orderFileError(file);
      if (!message) {
        try {
          if (!(await matchesFileType(file)))
            message = 'Содержимое файла не соответствует его формату.';
        } catch {
          message = 'Не удалось прочитать файл. Выберите его заново.';
        }
      }
      if (message) {
        const error = attachmentError(file);
        issues.push({
          field,
          message,
          status: error?.status ?? 415,
          code: error?.code ?? 'INVALID_FILE_TYPE',
        });
        break;
      }
    }
  }
  return issues;
}
