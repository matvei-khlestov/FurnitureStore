import { attachmentError, matchesFileType } from '../utils/attachmentValidation';
import { ApiError } from './api/ApiError';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export async function validateImage(file: File) {
  const path = '/api/admin/uploads/images';
  const issue = attachmentError(file);
  if (issue?.status === 413) throw new ApiError({ path, ...issue });
  const invalid = new ApiError({
    path,
    status: 415,
    code: 'INVALID_FILE_TYPE',
    message: 'Выберите корректное изображение JPEG, PNG или WebP.',
  });
  if (issue || !IMAGE_TYPES.includes(file.type) || !(await matchesFileType(file))) throw invalid;
  const url = URL.createObjectURL(file);
  try {
    const preview = new Image();
    preview.src = url;
    await preview.decode();
  } catch {
    throw invalid;
  } finally {
    URL.revokeObjectURL(url);
  }
}
