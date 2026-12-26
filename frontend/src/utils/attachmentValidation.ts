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

export async function matchesFileType(file: File) {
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
