import { useState } from 'react'

import { useResourceMetadata } from '@/api/resource-metadata'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { apiErrorMessage } from '@/lib/api-error'

export function ProjectTagsDialog({
  project,
  onClose,
}: {
  project: { id: string; slug: string; tags: { id: string; name: string }[] }
  onClose: () => void
}) {
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const mutation = useResourceMetadata({ type: 'projects', id: project.id, slug: project.slug })
  const existing = new Set(project.tags.map((tag) => tag.name.trim().toLowerCase()))
  const names = [...new Set(value.split(/[,;\n]/).map((name) => name.trim().toLowerCase()))].filter(
    (name) => name && !existing.has(name),
  )
  const available = Math.max(0, 10 - project.tags.length)

  async function submit() {
    if (saving || names.length === 0) return
    setError('')
    if (names.some((name) => name.length > 50))
      return setError('Use at most 50 characters per tag.')
    if (names.length > available)
      return setError(
        `You can add ${available} more ${available === 1 ? 'tag' : 'tags'} to this project.`,
      )
    setSaving(true)
    const remaining = [...names]
    try {
      // Keep only unsaved names if a later request fails, so retry cannot duplicate earlier tags.
      setValue(remaining.join(', '))
      while (remaining.length) {
        await mutation.mutateAsync({ type: 'tag', name: remaining[0] })
        remaining.shift()
        setValue(remaining.join(', '))
      }
      onClose()
    } catch (cause) {
      setError(apiErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose()
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (saving) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>Add project tags</DialogTitle>
          <DialogDescription>
            Enter one or more tags, separated by commas or new lines.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          {project.tags.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Existing project tags">
              {project.tags.map((tag) => (
                <Badge key={tag.id} variant="secondary" className="max-w-full break-all">
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="project-tags">Tags</Label>
            <Textarea
              id="project-tags"
              autoFocus
              rows={3}
              value={value}
              disabled={saving || available === 0}
              placeholder="design, backend, documentation"
              aria-describedby="project-tags-help"
              onChange={(event) => {
                setValue(event.target.value)
                setError('')
              }}
            />
            <p id="project-tags-help" className="text-xs text-muted-foreground">
              {project.tags.length}/10 tags used. Existing and repeated names are skipped.
            </p>
          </div>
          {names.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Tags to add">
              {names.map((name) => (
                <Badge key={name} variant="outline" className="max-w-full break-all">
                  {name}
                </Badge>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || names.length === 0 || available === 0}>
              {saving ? 'Adding tags…' : 'Add tags'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
