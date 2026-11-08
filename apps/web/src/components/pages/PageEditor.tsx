import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import Placeholder from '@tiptap/extension-placeholder'
import { BubbleMenu } from '@tiptap/react/menus'
import { TextSelection, type SelectionBookmark } from '@tiptap/pm/state'

import { EditorToolbar } from './EditorToolbar'

import { Button } from '@/components/ui/button'
import { prepareWikiContent, wikiExtensions } from '@/lib/wiki-extensions'
import { normalizeLink } from '@/lib/editor-link'
import { useUploadImage, type LibraryImage } from '@/api/images'
import { ImagePickerDialog } from '@/components/images/ImagePickerDialog'
import { apiErrorMessage } from '@/lib/api-error'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

export function PageEditor({
  content,
  onChange,
  disabled,
  onStatusChange,
}: {
  content: string
  onChange: (html: string) => void
  disabled: boolean
  onStatusChange: (status: { uploading: boolean; invalid: boolean }) => void
}) {
  const upload = useUploadImage('INLINE')
  const [pickerOpen, setPickerOpen] = useState(false)
  const imageBookmark = useRef<SelectionBookmark | null>(null)
  const uploadingRef = useRef(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkError, setLinkError] = useState('')
  const bookmark = useRef<SelectionBookmark | null>(null)
  const prepared = useMemo(() => {
    try {
      return { value: prepareWikiContent(content, true), error: '' }
    } catch {
      return {
        value: '',
        error:
          'This page contains unsupported content. Saving is disabled to preserve the original.',
      }
    }
  }, [content])
  const blocked = disabled || uploading || Boolean(prepared.error)
  useEffect(() => {
    onStatusChange({ uploading, invalid: Boolean(prepared.error) })
  }, [uploading, prepared.error, onStatusChange])
  const editor = useEditor({
    extensions: [...wikiExtensions(true), Placeholder.configure({ placeholder: 'Start writing…' })],
    content: prepared.value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? [])
        if (!files.length) return false
        event.preventDefault()
        if (files.length > 1) {
          setUploadError('Upload one image at a time.')
          return true
        }
        void insertImage(files[0])
        return true
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = Array.from(event.dataTransfer?.files ?? [])
        if (moved || !files.length) return false
        event.preventDefault()
        if (files.length > 1) {
          setUploadError('Upload one image at a time.')
          return true
        }
        const position = view.posAtCoords({ left: event.clientX, top: event.clientY })
        if (position) editor?.commands.setTextSelection(position.pos)
        void insertImage(files[0])
        return true
      },
      attributes: {
        role: 'textbox',
        'aria-label': 'Page content',
        'aria-multiline': 'true',
        class: 'min-h-[400px] px-5 py-6 sm:px-8 sm:py-8',
      },
    },
  })
  useEffect(() => {
    editor?.setEditable(!blocked, false)
  }, [editor, blocked])
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold'),
      italic: editor?.isActive('italic'),
      link: editor?.isActive('link'),
    }),
  })
  const controls = [
    { label: 'Bold', active: state?.bold, run: () => editor?.chain().focus().toggleBold().run() },
    {
      label: 'Italic',
      active: state?.italic,
      run: () => editor?.chain().focus().toggleItalic().run(),
    },
  ]
  async function insertImage(file: File) {
    if (!editor || blocked || uploadingRef.current) return
    uploadingRef.current = true
    setUploading(true)
    setUploadError('')
    try {
      const image = await upload.mutateAsync(file)
      if (!editor.isDestroyed) {
        editor.chain().focus().setImage({ src: image.url, alt: file.name }).run()
      }
    } catch (error) {
      setUploadError(
        error instanceof Error && !('isAxiosError' in error)
          ? error.message
          : apiErrorMessage(error),
      )
    } finally {
      uploadingRef.current = false
      setUploading(false)
    }
  }

  function openImagePicker() {
    if (!editor || blocked) return
    imageBookmark.current = editor.state.selection.getBookmark()
    setUploadError('')
    setPickerOpen(true)
  }

  // The picker steals focus; restore the caret saved when it was opened.
  function insertLibraryImage(image: LibraryImage) {
    if (!editor || editor.isDestroyed) return
    const chain = editor.chain().focus()
    const bookmark = imageBookmark.current
    if (bookmark) {
      const selection = bookmark.resolve(editor.state.doc)
      chain.setTextSelection({ from: selection.from, to: selection.to })
    }
    chain.setImage({ src: image.url, alt: image.name }).run()
    imageBookmark.current = null
  }

  function openLink() {
    if (!editor) return
    bookmark.current = editor.state.selection.getBookmark()
    setLinkUrl(editor.getAttributes('link').href ?? '')
    setLinkError('')
    setLinkOpen(true)
  }

  function applyLink(remove = false) {
    if (!editor) return
    const href = normalizeLink(linkUrl)
    if (!remove && !href) {
      setLinkError('Enter a valid web, email or local URL.')
      return
    }
    const selection = bookmark.current?.resolve(editor.state.doc)
    if (selection) editor.view.dispatch(editor.state.tr.setSelection(selection))
    const chain = editor.chain().focus().extendMarkRange('link')
    if (remove) chain.unsetLink().run()
    else chain.setLink({ href: href! }).run()
    setLinkOpen(false)
  }

  const [fullscreen, setFullscreen] = useState(false)
  return (
    <fieldset
      onKeyDown={(event) => {
        if (event.key === 'Escape' && fullscreen && !linkOpen) {
          event.preventDefault()
          setFullscreen(false)
        }
      }}
      disabled={blocked}
      className={`min-w-0 overflow-auto rounded-lg border bg-card ${fullscreen ? 'fixed inset-0 z-50 h-dvh' : ''}`}
    >
      <EditorToolbar
        editor={editor}
        disabled={blocked}
        uploading={uploading}
        fullscreen={fullscreen}
        onFullscreen={() => setFullscreen(!fullscreen)}
        onLink={openLink}
        onImage={openImagePicker}
      />
      <ImagePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onInsert={insertLibraryImage}
      />
      {(uploadError || prepared.error) && (
        <p role="alert" className="px-5 py-2 text-sm text-destructive">
          {prepared.error || uploadError}
        </p>
      )}
      {uploading && (
        <p role="status" className="px-5 py-2 text-sm text-muted-foreground">
          Uploading image… Wait before saving.
        </p>
      )}
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{state?.link ? 'Edit link' : 'Add link'}</DialogTitle>
            <DialogDescription>
              Apply a link to the selected text, or type linked text after saving.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="editor-link">URL</Label>
            <Input
              id="editor-link"
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://example.com"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  applyLink()
                }
              }}
            />
          </div>
          {linkError && (
            <p role="alert" className="text-sm text-destructive">
              {linkError}
            </p>
          )}
          <DialogFooter>
            {state?.link && (
              <Button type="button" variant="destructive" onClick={() => applyLink(true)}>
                Remove link
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => applyLink()}>
              Apply link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editor && !blocked && (
        <BubbleMenu
          editor={editor}
          shouldShow={({ editor, state }) =>
            editor.isEditable &&
            state.selection instanceof TextSelection &&
            !state.selection.empty &&
            state.selection.$from.parent.isTextblock &&
            !editor.isActive('codeBlock')
          }
        >
          <div
            role="toolbar"
            aria-label="Selection formatting"
            className="flex gap-1 rounded-md border bg-popover p-1 shadow-lg"
          >
            {controls.slice(0, 2).map((control) => (
              <Button
                type="button"
                key={control.label}
                size="sm"
                variant={control.active ? 'secondary' : 'ghost'}
                aria-pressed={Boolean(control.active)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={control.run}
              >
                {control.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onMouseDown={(event) => event.preventDefault()}
              onClick={openLink}
            >
              {state?.link ? 'Edit link' : 'Add link'}
            </Button>
          </div>
        </BubbleMenu>
      )}
      <EditorContent
        editor={editor}
        className={`wiki-content ${blocked ? 'pointer-events-none opacity-60' : ''}`}
      />
    </fieldset>
  )
}
