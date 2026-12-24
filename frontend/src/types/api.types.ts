export interface PageQuery {
  page?: number;
  size?: number;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface MessageResponse {
  message: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  path: string;
  fieldErrors: FieldError[];
}

export interface UploadedFile {
  fileName: string;
  fileUrl: string;
  fileType: string;
}

export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}
