export type Template = {
  id: string
  name: string
  description?: string | null
  htmlContent: string
  cssContent?: string | null
  mergeFields: unknown
  pageSize: string
  orientation: string
  margins?: unknown
  isPublic: boolean
  slug?: string | null
  version: number
  createdAt: string
  updatedAt: string
}

export type TemplateRow = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}
