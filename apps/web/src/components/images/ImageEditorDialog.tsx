import { useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react'

import { useEditImage, type LibraryImage } from '@/api/images'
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
import { buildEdit, normalise } from '@/lib/image-edit'

const ASPECTS = [
  { label: 'Original', value: 0 },
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '3:4', value: 3 / 4 },
]

type EditorProps = {
  image: LibraryImage
  onOpenChange: (open: boolean) => void
  onSaved?: (image: LibraryImage) => void
  saveLabel: string
}

export function ImageEditorDialog({
  image,
  onOpenChange,
  onSaved,
  saveLabel = 'Save as copy',
}: Omit<EditorProps, 'image' | 'saveLabel'> & { image: LibraryImage | null; saveLabel?: string }) {
  return (
    <Dialog open={Boolean(image)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        {image && (
          <EditorBody
            key={image.id}
            image={image}
            onOpenChange={onOpenChange}
            onSaved={onSaved}
            saveLabel={saveLabel}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

// Keyed by image so every opening starts from a clean crop state.
function EditorBody({ image, onOpenChange, onSaved, saveLabel }: EditorProps) {
  const save = useEditImage()
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [aspectIndex, setAspectIndex] = useState(0)
  const [area, setArea] = useState<Area | null>(null)
  const [width, setWidth] = useState('')
  const [original, setOriginal] = useState<{ width: number; height: number } | null>(
    image.width && image.height ? { width: image.width, height: image.height } : null,
  )
  const [error, setError] = useState('')

  const aspect =
    ASPECTS[aspectIndex].value ||
    (original
      ? Math.abs(rotation) === 90
        ? original.height / original.width
        : original.width / original.height
      : 4 / 3)

  async function submit() {
    setError('')
    try {
      const saved = await save.mutateAsync({
        id: image.id,
        edit: buildEdit({ rotation, flipH, flipV, area, width, original }),
      })
      onSaved?.(saved)
      onOpenChange(false)
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Edit image</DialogTitle>
        <DialogDescription>
          Crop, rotate or flip. The original stays unchanged; a new copy is added to the library.
        </DialogDescription>
      </DialogHeader>
      <div className="relative h-[min(55dvh,420px)] overflow-hidden rounded-md bg-muted">
        <Cropper
          image={image.url}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onRotationChange={(value) => setRotation(normalise(value))}
          onCropComplete={(_, pixels) => setArea(pixels)}
          onMediaLoaded={(media) =>
            setOriginal({ width: media.naturalWidth, height: media.naturalHeight })
          }
          mediaProps={{ alt: image.name }}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Aspect ratio</Label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Aspect ratio">
            {ASPECTS.map((option, index) => (
              <Button
                key={option.label}
                type="button"
                size="sm"
                variant={index === aspectIndex ? 'default' : 'outline'}
                aria-pressed={index === aspectIndex}
                onClick={() => setAspectIndex(index)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label>Rotate &amp; flip</Label>
          <div className="flex flex-wrap gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Rotate left"
              onClick={() => setRotation(normalise(rotation - 90))}
            >
              <RotateCcw className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Rotate right"
              onClick={() => setRotation(normalise(rotation + 90))}
            >
              <RotateCw className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant={flipH ? 'default' : 'outline'}
              aria-label="Flip horizontally"
              aria-pressed={flipH}
              onClick={() => setFlipH(!flipH)}
            >
              <FlipHorizontal2 className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant={flipV ? 'default' : 'outline'}
              aria-label="Flip vertically"
              aria-pressed={flipV}
              onClick={() => setFlipV(!flipV)}
            >
              <FlipVertical2 className="size-4" />
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="image-zoom">Zoom</Label>
          <input
            id="image-zoom"
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="w-full accent-primary"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="image-rotation">Straighten ({rotation}°)</Label>
          <input
            id="image-rotation"
            type="range"
            min={-180}
            max={180}
            step={1}
            value={rotation}
            onChange={(event) => setRotation(Number(event.target.value))}
            className="w-full accent-primary"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="image-width">Final width (px, optional)</Label>
          <Input
            id="image-width"
            type="number"
            min={16}
            max={2000}
            placeholder={area ? String(Math.round(area.width)) : 'Unchanged'}
            value={width}
            onChange={(event) => setWidth(event.target.value)}
          />
        </div>
        <p className="self-end text-sm text-muted-foreground">
          {flipH || flipV
            ? 'Flips are applied to the cropped result.'
            : 'Drag to position, scroll or pinch to zoom.'}
        </p>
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
        <Button type="button" disabled={!area || save.isPending} onClick={() => void submit()}>
          {save.isPending ? 'Saving…' : saveLabel}
        </Button>
      </DialogFooter>
    </>
  )
}
