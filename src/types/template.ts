export interface MergeField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'image';
  required: boolean;
  defaultValue?: string;
  placeholder?: string;
  // Image-specific
  maxWidth?: string;
  maxHeight?: string;
}

export interface Template {
  id: string;
  clerkUserId: string;
  name: string;
  description?: string;
  htmlContent: string;
  cssContent?: string;
  mergeFields: MergeField[];
  pageSize: string;
  orientation: string;
  margins?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
  isPublic: boolean;
  slug?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}



export type TemplateRow = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}
