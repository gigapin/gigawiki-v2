import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'

import {
  useDeleteImage,
  useImageUsage,
  useRenameImage,
  type ImageUsage,
  type LibraryImage,
} from '@/api/images'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiErrorMessage } from '@/lib/api-error'

type DialogProps = { image: LibraryImage; onOpenChange: (open: boolean) => void }

export function RenameImageDialog({
  image,
  onOpenChange,
}: {
  image: LibraryImage | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(image)} onOpenChange={onOpenChange}>
      <DialogContent>
        {image && <RenameForm key={image.id} image={image} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  )
}

function RenameForm({ image, onOpenChange }: DialogProps) {
  const rename = useRenameImage()
  const [name, setName] = useState(image.name)
  const [error, setError] = useState('')

  async function submit() {
    if (!name.trim()) return
    try {
      await rename.mutateAsync({ id: image.id, name: name.trim() })
      toast.success('Image renamed')
      onOpenChange(false)
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <DialogHeader>
        <DialogTitle>Rename image</DialogTitle>
        <DialogDescription>The name is used as alt text when inserting it.</DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor="image-name">Name</Label>
        <Input
          id="image-name"
          value={name}
          maxLength={200}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim() || rename.isPending}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}

export function DeleteImageDialog({
  image,
  onOpenChange,
}: {
  image: LibraryImage | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(image)} onOpenChange={onOpenChange}>
      <DialogContent>
        {image && <DeleteBody key={image.id} image={image} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  )
}

function DeleteBody({ image, onOpenChange }: DialogProps) {
  const remove = useDeleteImage()
  const usage = useImageUsage(image.id)
  const [conflict, setConflict] = useState<ImageUsage['pages'] | null>(null)
  const [error, setError] = useState('')

  const pages = conflict ?? usage.data?.pages ?? []

  async function submit() {
    setError('')
    try {
      await remove.mutateAsync({ id: image.id, force: pages.length > 0 })
      toast.success('Image deleted')
      onOpenChange(false)
    } catch (err) {
      // Usage can change between the preview and the delete; show the server's list.
      if (isAxiosError<{ pages?: ImageUsage['pages'] }>(err) && err.response?.status === 409) {
        setConflict(err.response.data?.pages ?? [])
        return
      }
      setError(apiErrorMessage(err))
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete image?</DialogTitle>
        <DialogDescription>
          “{image.name}” will be removed permanently. This cannot be undone.
        </DialogDescription>
      </DialogHeader>
      {usage.isPending ? (
        <p className="text-sm text-muted-foreground">Checking where it is used…</p>
      ) : pages.length > 0 ? (
        <div className="space-y-2 rounded-md border border-destructive/40 p-3 text-sm">
          <p className="font-medium text-destructive">
            Used in {pages.length} page{pages.length === 1 ? '' : 's'} — it will appear broken
            there:
          </p>
          <ul className="max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
            {pages.map((page) => (
              <li key={page.id}>
                {page.deleted ? (
                  <span>{page.title} (in recycle bin)</span>
                ) : (
                  <Link to="/pages/$slug" params={{ slug: page.slug }}>
                    {page.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Not used in any page.</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={usage.isPending || remove.isPending}
          onClick={() => void submit()}
        >
          {pages.length > 0 ? 'Delete anyway' : 'Delete'}
        </Button>
      </DialogFooter>
    </>
  )
}
