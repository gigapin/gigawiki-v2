import { useState } from 'react'

import type { LibraryImage } from '@/api/images'
import { DeleteImageDialog, RenameImageDialog } from '@/components/images/ImageDialogs'
import { ImageEditorDialog } from '@/components/images/ImageEditorDialog'
import { ImageGrid } from '@/components/images/ImageGrid'
import { ImageUploader } from '@/components/images/ImageUploader'

export function ImageLibraryPage() {
  const [editing, setEditing] = useState<LibraryImage | null>(null)
  const [renaming, setRenaming] = useState<LibraryImage | null>(null)
  const [deleting, setDeleting] = useState<LibraryImage | null>(null)

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <div>
        <h1 className="text-3xl font-semibold">Images</h1>
        <p className="text-sm text-muted-foreground">
          Upload images once and reuse them in any page. Edits are saved as new copies.
        </p>
      </div>
      <ImageUploader />
      <ImageGrid actions={{ onEdit: setEditing, onRename: setRenaming, onDelete: setDeleting }} />
      <ImageEditorDialog image={editing} onOpenChange={(open) => !open && setEditing(null)} />
      <RenameImageDialog image={renaming} onOpenChange={(open) => !open && setRenaming(null)} />
      <DeleteImageDialog image={deleting} onOpenChange={(open) => !open && setDeleting(null)} />
    </main>
  )
}
