import { useState } from 'react'

import { ImageEditorDialog } from './ImageEditorDialog'
import { ImageGrid } from './ImageGrid'
import { ImageUploader } from './ImageUploader'

import type { LibraryImage } from '@/api/images'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type Tab = 'library' | 'upload'

export function ImagePickerDialog({
  open,
  onOpenChange,
  onInsert,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInsert: (image: LibraryImage) => void
}) {
  // The editor replaces the picker rather than stacking two modal focus traps.
  const [editing, setEditing] = useState<LibraryImage | null>(null)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          {/* Content unmounts on close, so each opening starts on the library tab. */}
          <PickerBody
            onCancel={() => onOpenChange(false)}
            onInsert={(image) => {
              onInsert(image)
              onOpenChange(false)
            }}
            onEdit={(image) => {
              setEditing(image)
              onOpenChange(false)
            }}
          />
        </DialogContent>
      </Dialog>
      <ImageEditorDialog
        image={editing}
        saveLabel="Save & insert"
        onOpenChange={(value) => !value && setEditing(null)}
        onSaved={onInsert}
      />
    </>
  )
}

function PickerBody({
  onCancel,
  onInsert,
  onEdit,
}: {
  onCancel: () => void
  onInsert: (image: LibraryImage) => void
  onEdit: (image: LibraryImage) => void
}) {
  const [tab, setTab] = useState<Tab>('library')
  const [selected, setSelected] = useState<LibraryImage | null>(null)

  return (
    <>
      <DialogHeader>
        <DialogTitle>Insert image</DialogTitle>
        <DialogDescription>Pick an image from your library or upload a new one.</DialogDescription>
      </DialogHeader>
      <div role="tablist" aria-label="Image source" className="flex gap-1 border-b">
        {(['library', 'upload'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === value ? 'border-primary font-medium' : 'border-transparent text-muted-foreground'}`}
          >
            {value === 'library' ? 'Library' : 'Upload'}
          </button>
        ))}
      </div>
      {tab === 'library' ? (
        <ImageGrid selectedId={selected?.id} onSelect={setSelected} />
      ) : (
        <ImageUploader
          multiple={false}
          onUploaded={(image) => {
            setSelected(image)
            setTab('library')
          }}
        />
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!selected}
          onClick={() => selected && onEdit(selected)}
        >
          Edit &amp; insert
        </Button>
        <Button type="button" disabled={!selected} onClick={() => selected && onInsert(selected)}>
          Insert
        </Button>
      </DialogFooter>
    </>
  )
}
