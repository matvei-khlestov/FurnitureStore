import { attachmentError, validateEstimate } from '../../features/estimate/validation';
import { ApiError } from '../api/ApiError';
import type { EstimateRequestService } from '../estimateRequestService';
import { storageService } from '../storage/storageService';
import { mockDelay } from './mockStore';

const PATH = '/api/estimate-requests';
const LAST_ID_KEY = 'mock:estimate:lastId';

async function matchesFileType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const header = String.fromCharCode(...bytes);
  switch (file.type) {
    case 'image/jpeg':
      return header.startsWith('\xff\xd8\xff');
    case 'image/png':
      return header.startsWith('\x89PNG\r\n\x1a\n');
    case 'image/webp':
      return header.startsWith('RIFF') && header.slice(8) === 'WEBP';
    case 'application/pdf':
      return header.startsWith('%PDF-');
    default:
      return false;
  }
}

function nextRequestId() {
  const last = storageService.read(
    LAST_ID_KEY,
    (id): id is string => typeof id === 'string' && /^\d+$/.test(id),
  );
  return String(BigInt(last ?? '0') + 1n);
}

export const mockEstimateRequest: EstimateRequestService = {
  demoNotice: 'Демонстрационная форма. Используйте вымышленные контакты и тестовый файл.',
  async submit(data, attachment) {
    await mockDelay();
    const fieldErrors = validateEstimate(data);
    if (fieldErrors.length) {
      throw new ApiError({
        path: PATH,
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные.',
        fieldErrors,
      });
    }

    try {
      if (attachment) {
        const problem = attachmentError(attachment);
        if (problem || !(await matchesFileType(attachment))) {
          const error = problem ?? {
            status: 415,
            code: 'INVALID_FILE_TYPE',
            message: 'Содержимое файла не соответствует его формату.',
          };
          throw new ApiError({
            ...error,
            path: PATH,
            fieldErrors: [{ field: 'attachments', message: error.message }],
          });
        }
      }
      // Only the sequence survives a reload. No contact or file data is stored.
      storageService.write(LAST_ID_KEY, nextRequestId());
      return { message: 'Тестовый запрос принят. Данные в магазин не отправлены.' };
    } catch (cause) {
      if (cause instanceof ApiError) throw cause;
      throw new ApiError(
        {
          path: PATH,
          status: 500,
          code: 'INTERNAL_ERROR',
          message: 'Не удалось обработать запрос. Проверьте доступ к файлу и хранилищу браузера.',
        },
        cause,
      );
    }
  },
};
