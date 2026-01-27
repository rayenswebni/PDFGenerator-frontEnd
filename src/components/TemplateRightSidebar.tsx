import type { MergeField } from '@/types/template'
import { MergeFieldsManager } from '@/components/MergeFieldsManager'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

interface TemplateRightSidebarProps {
  description: string
  onDescriptionChange: (next: string) => void
  mergeFields: MergeField[]
  onMergeFieldsChange: (next: MergeField[]) => void
  onClose?: () => void
  className?: string
}

export function TemplateRightSidebar({
  description,
  onDescriptionChange,
  mergeFields,
  onMergeFieldsChange,
  onClose,
  className,
}: TemplateRightSidebarProps) {
  return (
    <div className={cn('flex h-full flex-col gap-6 overflow-hidden', className)}>
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Template Details</CardTitle>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="template-description" className="text-sm font-medium">
            Description (Optional)
          </Label>
          <Textarea
            id="template-description"
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Describe what this template is used for..."
            rows={4}
          />
        </CardContent>
      </Card>

      <div className="min-h-0 flex-1 overflow-auto">
        <MergeFieldsManager fields={mergeFields} onChange={onMergeFieldsChange} />
      </div>
    </div>
  )
}
