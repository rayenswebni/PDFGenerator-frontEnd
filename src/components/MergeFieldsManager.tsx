import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, Type, Hash, Image as ImageIcon } from 'lucide-react';
import type { MergeField } from '@/types/template';

interface MergeFieldsManagerProps {
  fields: MergeField[];
  onChange: (fields: MergeField[]) => void;
}

export function MergeFieldsManager({ fields, onChange }: MergeFieldsManagerProps) {
  const [draftFields, setDraftFields] = React.useState<MergeField[]>(fields)
  const draftFieldsRef = React.useRef<MergeField[]>(fields)
  const [draftKeys, setDraftKeys] = React.useState<string[]>(() =>
    fields.map((f, i) => `mf_${i}_${f.name}`),
  )
  const isEditingRef = React.useRef(false)
  const debounceRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    if (isEditingRef.current) return
    setDraftFields(fields)
    draftFieldsRef.current = fields
    setDraftKeys(fields.map((f, i) => `mf_${i}_${f.name}`))
  }, [fields])

  const flush = React.useCallback(() => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    onChange(draftFieldsRef.current)
  }, [onChange])

  const scheduleFlush = React.useCallback(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null
      onChange(draftFieldsRef.current)
    }, 250)
  }, [onChange])

  const onFieldFocus = React.useCallback(() => {
    isEditingRef.current = true
  }, [])

  const onFieldBlur = React.useCallback(() => {
    isEditingRef.current = false
    flush()
  }, [flush])

  const handleAddField = () => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    const newField: MergeField = {
      name: `field_${Date.now()}`,
      label: `New Field`,
      type: 'string',
      required: false,
    };
    const next = [...draftFieldsRef.current, newField]
    setDraftFields(next)
    draftFieldsRef.current = next
    setDraftKeys((prev) => [...prev, `mf_${Date.now()}_${Math.random().toString(16).slice(2)}`])
    onChange(next)
  };

  const handleRemoveField = (index: number) => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    const next = draftFieldsRef.current.filter((_, i) => i !== index)
    setDraftFields(next)
    draftFieldsRef.current = next
    setDraftKeys((prev) => prev.filter((_, i) => i !== index))
    onChange(next)
  };

  const handleFieldChange = (
    index: number,
    key: keyof MergeField,
    value: any
  ) => {
    const updated = [...draftFieldsRef.current];
    updated[index] = { ...updated[index], [key]: value };
    
    // Reset image-specific fields if type changes from image
    if (key === 'type' && value !== 'image') {
      delete updated[index].maxWidth;
      delete updated[index].maxHeight;
    }
    
    setDraftFields(updated)
    draftFieldsRef.current = updated

    if (
      key === 'name' ||
      key === 'label' ||
      key === 'defaultValue' ||
      key === 'placeholder' ||
      key === 'maxWidth' ||
      key === 'maxHeight'
    ) {
      scheduleFlush()
      return
    }

    flush()
  };

  const getFieldIcon = (type: string) => {
    switch (type) {
      case 'string':
        return <Type className="h-4 w-4" />;
      case 'number':
        return <Hash className="h-4 w-4" />;
      case 'image':
        return <ImageIcon className="h-4 w-4" />;
      default:
        return <Type className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Merge Fields</h3>
          <p className="text-sm text-muted-foreground">
            Define dynamic fields for your template
          </p>
        </div>
        <Button type="button" onClick={handleAddField} size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Add Field
        </Button>
      </div>

      {draftFields.length === 0 ? (
        <Card className="p-8 text-center">
          <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground mb-4">
            No merge fields defined yet. Add fields to make your template dynamic.
          </p>
          <Button onClick={handleAddField} variant="outline" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Field
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {draftFields.map((field, index) => (
            <Card key={draftKeys[index] ?? index} className="p-4">
              <div className="space-y-4">
                {/* Field Name and Label */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs flex items-center gap-1">
                      {getFieldIcon(field.type)}
                      Field Name (for template)
                    </Label>
                    <Input
                      value={field.name}
                      onChange={(e) =>
                        handleFieldChange(index, 'name', e.target.value)
                      }
                      onFocus={onFieldFocus}
                      onBlur={onFieldBlur}
                      placeholder="customer_name"
                      className="mt-1 font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Use in template: <code className="bg-muted px-1 py-0.5 rounded">{`{{${field.name}}}`}</code>
                    </p>
                  </div>

                  <div>
                    <Label className="text-xs">Display Label</Label>
                    <Input
                      value={field.label}
                      onChange={(e) =>
                        handleFieldChange(index, 'label', e.target.value)
                      }
                      onFocus={onFieldFocus}
                      onBlur={onFieldBlur}
                      placeholder="Customer Name"
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Type Selection */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Field Type</Label>
                    <Select
                      value={field.type}
                      onValueChange={(value) =>
                        handleFieldChange(index, 'type', value)
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="string">
                          <div className="flex items-center gap-2">
                            <Type className="h-4 w-4" />
                            String (Text)
                          </div>
                        </SelectItem>
                        <SelectItem value="number">
                          <div className="flex items-center gap-2">
                            <Hash className="h-4 w-4" />
                            Number
                          </div>
                        </SelectItem>
                        <SelectItem value="image">
                          <div className="flex items-center gap-2">
                            <ImageIcon className="h-4 w-4" />
                            Image (URL)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-xs">Default Value (Optional)</Label>
                    <Input
                      value={field.defaultValue || ''}
                      onChange={(e) =>
                        handleFieldChange(index, 'defaultValue', e.target.value)
                      }
                      onFocus={onFieldFocus}
                      onBlur={onFieldBlur}
                      placeholder={
                        field.type === 'image' 
                          ? 'https://example.com/image.jpg' 
                          : field.type === 'number'
                          ? '0'
                          : 'Default text'
                      }
                      type={field.type === 'number' ? 'number' : 'text'}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label className="text-xs">Placeholder (Optional)</Label>
                    <Input
                      value={field.placeholder || ''}
                      onChange={(e) =>
                        handleFieldChange(index, 'placeholder', e.target.value)
                      }
                      onFocus={onFieldFocus}
                      onBlur={onFieldBlur}
                      placeholder="Enter value..."
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* Image-specific options */}
                {field.type === 'image' && (
                  <div className="grid grid-cols-2 gap-3 p-3 bg-muted rounded-lg">
                    <div>
                      <Label className="text-xs">Max Width (Optional)</Label>
                      <Input
                        value={field.maxWidth || ''}
                        onChange={(e) =>
                          handleFieldChange(index, 'maxWidth', e.target.value)
                        }
                        onFocus={onFieldFocus}
                        onBlur={onFieldBlur}
                        placeholder="200px or 50%"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Max Height (Optional)</Label>
                      <Input
                        value={field.maxHeight || ''}
                        onChange={(e) =>
                          handleFieldChange(index, 'maxHeight', e.target.value)
                        }
                        onFocus={onFieldFocus}
                        onBlur={onFieldBlur}
                        placeholder="150px or auto"
                        className="mt-1"
                      />
                    </div>
                    <p className="col-span-2 text-xs text-muted-foreground">
                      💡 Images will be inserted as &lt;img&gt; tags with these dimensions
                    </p>
                  </div>
                )}

                {/* Footer: Required checkbox and Remove button */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`required-${index}`}
                      checked={field.required}
                      onCheckedChange={(checked) =>
                        handleFieldChange(index, 'required', checked === true)
                      }
                    />
                    <Label
                      htmlFor={`required-${index}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      Required field
                    </Label>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveField(index)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Quick Guide */}
      {draftFields.length > 0 && (
        <Card className="p-4 bg-muted/50">
          <h4 className="text-sm font-semibold mb-2">💡 Quick Guide</h4>
          <div className="space-y-1 text-xs text-muted-foreground">
            <p><strong>String:</strong> Use for text like names, addresses, descriptions</p>
            <p><strong>Number:</strong> Use for quantities, prices, IDs</p>
            <p><strong>Image:</strong> Provide image URL (will render as &lt;img src="..." /&gt;)</p>
          </div>
        </Card>
      )}
    </div>
  );
}