export enum TransformationType {
  YOUNG = 'YOUNG',
  OLD = 'OLD',
  CUSTOM = 'CUSTOM',
  BRUSH_EDIT = 'BRUSH_EDIT'
}

export interface ImageFile {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface GenerationResult {
  imageUrl: string;
  type: TransformationType;
}

export interface ApiError {
  message: string;
}

export interface User {
  email: string;
  password?: string;
  isPremium: boolean;
  generationCount: number;
}
