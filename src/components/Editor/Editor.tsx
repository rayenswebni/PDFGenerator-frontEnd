import { Editor } from '@tinymce/tinymce-react'
import * as React from 'react'
import type { MergeField } from '@/types/template'

interface TinymceEditorProps {
  value?: string
  onChange?: (value: string) => void
  initOverrides?: Record<string, any>
  mergeFields?: MergeField[]
  onMergeFieldsChange?: (next: MergeField[]) => void
}

export function TinymceEditor({ 
  value, 
  onChange, 
  initOverrides,
  mergeFields = [],
  onMergeFieldsChange,
}: TinymceEditorProps) {
  // TinyMCE registers event handlers once during initialization.
  // If we capture `mergeFields` directly in those handlers, the list can become stale
  // when the user edits fields in the sidebar. We keep the latest list in a ref so
  // handlers always read current data.
  const mergeFieldsRef = React.useRef<MergeField[]>(mergeFields)
  React.useEffect(() => {
    mergeFieldsRef.current = mergeFields
  }, [mergeFields])

  const onMergeFieldsChangeRef = React.useRef<typeof onMergeFieldsChange>(onMergeFieldsChange)
  React.useEffect(() => {
    onMergeFieldsChangeRef.current = onMergeFieldsChange
  }, [onMergeFieldsChange])

  // Escape user-controlled strings before embedding them into HTML attributes.
  // This prevents quote-breaking / attribute injection when we build markup strings.
  const escapeHtml = (input: string) =>
    input
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')

  // Merge field names are used inside the {{...}} token and as identifiers.
  // We only allow a conservative set of characters.
  const isSafeFieldName = (name: string) => /^[a-zA-Z0-9_.-]+$/.test(name)

  // Image merge fields optionally allow max width/height to control the inserted <img>.
  // We only allow well-formed CSS sizes to avoid style attribute injection.
  const sanitizeCssSize = (value?: string) => {
    const v = (value ?? '').trim()
    if (!v) return ''
    if (v === 'auto') return v
    if (/^\d+(?:\.\d+)?(?:px|%|em|rem|vh|vw)$/.test(v)) return v
    return ''
  }

  // Keep a handle to the TinyMCE editor instance so we can update existing DOM nodes
  // when merge field definitions change (e.g. a field gets renamed).
  const editorRef = React.useRef<any>(null)
  // Get the merge field name from an image node.
  const getMergeFieldNameFromImageNode = React.useCallback((node: Element | null) => {
    if (!node || (node as any).tagName !== 'IMG') return null
    const el = node as HTMLImageElement
    if (!el.classList.contains('merge-field-image')) return null
    const src = (el.getAttribute('src') ?? '').trim()
    const match = src.match(/^\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}$/)
    return match?.[1] ?? null
  }, [])
  // Sync the image size to the merge field.
  const syncImageSizeToMergeField = React.useCallback((img: HTMLImageElement) => {
    const fieldName = getMergeFieldNameFromImageNode(img)
    if (!fieldName) return
    const rect = img.getBoundingClientRect()
    const nextMaxWidth = Number.isFinite(rect.width) && rect.width > 0 ? `${Math.round(rect.width)}px` : undefined
    const nextMaxHeight = Number.isFinite(rect.height) && rect.height > 0 ? `${Math.round(rect.height)}px` : undefined
    if (!nextMaxWidth && !nextMaxHeight) return

    const current = mergeFieldsRef.current
    const idx = current.findIndex((f) => f.name === fieldName)
    if (idx === -1) return
    const field = current[idx]
    if (field.type !== 'image') return

    const updatedField: MergeField = {
      ...field,
      maxWidth: nextMaxWidth ?? field.maxWidth,
      maxHeight: nextMaxHeight ?? field.maxHeight,
    }

    if (updatedField.maxWidth === field.maxWidth && updatedField.maxHeight === field.maxHeight) return

    const next = [...current]
    next[idx] = updatedField
    onMergeFieldsChangeRef.current?.(next)
  }, [getMergeFieldNameFromImageNode])

  React.useEffect(() => {
    const editor = editorRef.current
    if (!editor) return

    const validNames = new Set(mergeFields.map((f) => f.name))

    // Mark placeholders whose token no longer exists as invalid.
    const spanNodes = Array.from(
      editor.getBody?.().querySelectorAll?.('span.merge-field, span.merge-field-number') ?? [],
    ) as HTMLElement[]

    for (const el of spanNodes) {
      const text = (el.textContent ?? '').trim()
      const match = text.match(/^\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}$/)
      const tokenName = match?.[1]
      const isValid = !!tokenName && validNames.has(tokenName)
      el.classList.toggle('merge-field-invalid', !isValid)
    }

    const imgNodes = Array.from(
      editor.getBody?.().querySelectorAll?.('img.merge-field-image') ?? [],
    ) as HTMLImageElement[]

    for (const el of imgNodes) {
      const src = (el.getAttribute('src') ?? '').trim()
      const match = src.match(/^\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}$/)
      const tokenName = match?.[1]
      const isValid = !!tokenName && validNames.has(tokenName)
      el.classList.toggle('merge-field-invalid', !isValid)
    }
  }, [mergeFields])

  return (
    <Editor
      tinymceScriptSrc="https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.2/tinymce.min.js"
      licenseKey="gpl"
      value={value}
      onEditorChange={onChange}
      onInit={(_, editor) => {
        editorRef.current = editor
      }}
      init={{
        plugins: [
          "accordion",
          "advlist",
          "anchor",
          "autolink",
          "autoresize",
          "autosave",
          "charmap",
          "code",
          "codesample",
          "directionality",
          "emoticons",
          "fullscreen",
          "help",
          "image",
          "importcss",
          "insertdatetime",
          "link",
          "lists",
          "media",
          "nonbreaking",
          "pagebreak",
          "preview",
          "quickbars",
          "save",
          "searchreplace",
          "table",
          "visualblocks",
          "visualchars",
          "wordcount",
        ],
        resize: true,
        editimage_cors_hosts: ["picsum.photos"],
        menubar: "file edit view insert format tools table help",
        toolbar:
          "undo redo | accordion accordionremove | blocks fontfamily fontsize | bold italic underline strikethrough | align numlist bullist | link image | table media | lineheight outdent indent| forecolor backcolor removeformat | charmap emoticons | code fullscreen preview | save print | pagebreak anchor codesample | ltr rtl | mergefield",
        autosave_ask_before_unload: true,
        autosave_interval: "30s",
        autosave_prefix: "{path}{query}-{id}-",
        autosave_restore_when_empty: true,
        autosave_retention: "2m",
        image_advtab: true,
        link_list: [
          { title: "My page 1", value: "https://www.tiny.cloud" },
          { title: "My page 2", value: "http://www.moxiecode.com" },
        ],
        image_list: [
          { title: "My page 1", value: "https://www.tiny.cloud" },
          { title: "My page 2", value: "http://www.moxiecode.com" },
        ],
        image_class_list: [
          { title: "None", value: "" },
          { title: "Some class", value: "class-name" },
        ],
        importcss_append: true,
        min_height: 800,
        image_caption: true,
        quickbars_selection_toolbar:
          "bold italic | quicklink h2 h3 blockquote quickimage quicktable",
        noneditable_class: "mceNonEditable",
        toolbar_mode: "sliding",
        contextmenu: "link image table",
        content_style: `
          body { font-family:Helvetica,Arial,sans-serif; font-size:16px }
          .merge-field {
            background-color: #e3f2fd;
            padding: 2px 8px;
            border-radius: 4px;
            color: #1976d2;
            font-weight: 500;
            font-family: monospace;
            display: inline-block;
            margin: 0 2px;
          }
          .merge-field-image {
            background-color: #f3e5f5;
            padding: 2px 8px;
            border-radius: 4px;
            color: #7b1fa2;
            font-weight: 500;
            font-family: monospace;
            display: inline-block;
            margin: 0 2px;
          }
          .merge-field-number {
            background-color: #e8f5e9;
            padding: 2px 8px;
            border-radius: 4px;
            color: #2e7d32;
            font-weight: 500;
            font-family: monospace;
            display: inline-block;
            margin: 0 2px;
          }
          .merge-field-invalid {
            background-color: #ffebee;
            color: #c62828;
            outline: 1px solid #ef9a9a;
          }
          img.merge-field-image.merge-field-invalid {
            outline: 2px solid #ef9a9a;
          }
        `,
        promotion: false,
        
        // Setup custom merge field UI + behavior.
        // This adds a toolbar menu for insertion and also auto-converts typed tokens
        // like {{customer_name}} into non-editable placeholders.
        setup: (editor: any) => {
          const tryConvertTypedMergeField = () => {
            // Avoid converting if the selection is already inside an existing placeholder.
            const selectedNode = editor.selection.getNode?.()
            if (selectedNode && editor.dom.getParent(selectedNode, 'span.merge-field, span.merge-field-number, img.merge-field-image')) {
              return
            }

            const rng = editor.selection.getRng?.()
            if (!rng) return

            const container = rng.startContainer
            if (!container || container.nodeType !== 3) return

            const textNode = container as Text
            const beforeCursor = textNode.data.slice(0, rng.startOffset)
            const match = beforeCursor.match(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}$/)
            if (!match) return

            // Look up the typed token against the currently defined merge fields.
            // Only known field names are converted.
            const fieldName = match[1]
            const field = mergeFieldsRef.current.find(f => f.name === fieldName)
            if (!field) return
            if (!isSafeFieldName(field.name)) return

            const from = rng.startOffset - match[0].length
            const to = rng.startOffset

            const replaceRange = editor.dom.createRng()
            replaceRange.setStart(textNode, from)
            replaceRange.setEnd(textNode, to)
            editor.selection.setRng(replaceRange)

            // Convert the raw {{name}} token into a richer placeholder element.
            // - image fields become <img src="{{name}}" ...>
            // - string/number fields become <span contenteditable="false">{{name}}</span>
            if (field.type === 'image') {
              const styleAttr: string[] = []
              const maxWidth = sanitizeCssSize(field.maxWidth)
              const maxHeight = sanitizeCssSize(field.maxHeight)
              if (maxWidth) styleAttr.push(`max-width: ${maxWidth}`)
              if (maxHeight) styleAttr.push(`max-height: ${maxHeight}`)
              const style = styleAttr.length > 0 ? ` style="${styleAttr.join('; ')}"` : ''
              const safeAlt = escapeHtml(field.label ?? '')
              editor.selection.setContent(
                `<img src="{{${field.name}}}" alt="${safeAlt}" class="merge-field-image"${style} />`
              )
              return
            }

            const fieldClass = field.type === 'number'
              ? 'merge-field-number'
              : 'merge-field'

            editor.selection.setContent(
              `<span class="${fieldClass}" contenteditable="false">{{${field.name}}}</span>&nbsp;`
            )
          }

          // Register the "Insert Field" toolbar menu.
          // The menu list is generated from the current merge field definitions.
          editor.ui.registry.addMenuButton('mergefield', {
            text: 'Insert Field',
            icon: 'duplicate',
            fetch: (callback: any) => {
              // Build menu items lazily when the menu opens so it reflects the latest fields.
              const items: any[] = mergeFieldsRef.current.map(field => {
                if (!isSafeFieldName(field.name)) {
                  return null
                }
                const fieldClass = field.type === 'image' 
                  ? 'merge-field-image' 
                  : field.type === 'number'
                  ? 'merge-field-number'
                  : 'merge-field';

                // Different icon based on type
                let icon = 'text-color';
                if (field.type === 'number') icon = 'plus';
                if (field.type === 'image') icon = 'image';

                return {
                  type: 'menuitem' as const,
                  text: `${field.label} (${field.type})`,
                  icon: icon,
                  onAction: () => {
                    if (field.type === 'image') {
                      // For images, insert as img placeholder with styles
                      const styleAttr: string[] = []
                      const maxWidth = sanitizeCssSize(field.maxWidth)
                      const maxHeight = sanitizeCssSize(field.maxHeight)
                      if (maxWidth) styleAttr.push(`max-width: ${maxWidth}`)
                      if (maxHeight) styleAttr.push(`max-height: ${maxHeight}`)
                      const style = styleAttr.length > 0 ? ` style="${styleAttr.join('; ')}"` : ''
                      const safeAlt = escapeHtml(field.label ?? '')
                      
                      editor.insertContent(
                        `<img src="{{${field.name}}}" alt="${safeAlt}" class="merge-field-image"${style} />`
                      )
                    } else {
                      // For string/number, insert as span
                      editor.insertContent(
                        `<span class="${fieldClass}" contenteditable="false">{{${field.name}}}</span>&nbsp;`
                      )
                    }
                  }
                }
              }).filter(Boolean)
              
              if (items.length === 0) {
                items.push({
                  type: 'menuitem' as const,
                  text: 'No fields defined - Go to "Merge Fields" tab',
                  icon: 'warning',
                  disabled: true,
                  onAction: () => {}
                })
              }
              
              callback(items)
            }
          })
 
          // Convert typed merge fields on common end-of-token actions.
          // - '}' completes the token
          // - Enter/Space are common after typing a token
          editor.on('keyup', (e: KeyboardEvent) => {
            if (e.key !== '}' && e.key !== 'Enter' && e.key !== ' ') return
            tryConvertTypedMergeField()
          })

          // Also attempt conversion after paste so pasted {{field}} tokens become placeholders.
          editor.on('paste', () => {
            window.setTimeout(() => {
              tryConvertTypedMergeField()
            }, 0)
          })

          // When the user resizes a merge-field image placeholder, sync the new size
          // back into the merge field definition so the sidebar and future insertions
          // reflect the resized dimensions.
          editor.on('ObjectResized', (e: any) => {
            const target = e?.target as HTMLImageElement | undefined
            if (!target) return
            if (target.tagName !== 'IMG') return
            if (!target.classList.contains('merge-field-image')) return
            syncImageSizeToMergeField(target)
          })
        },
  ...initOverrides,
      }}
/>
);
}
