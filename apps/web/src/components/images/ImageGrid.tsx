import { useState } from 'react'
import { Check, MoreHorizontal } from 'lucide-react'
import { toast } from 'sonner'

import { useImages, type ImageScope, type LibraryImage } from '@/api/images'
import { ErrorState } from '@/components/shared/ResourceState'
import { Pagination } from '@/components/shared/Pagination'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { apiErrorMessage } from '@/lib/api-error'
import { useAuthStore } from '@/stores/auth.store'

const LIMIT = 24

function formatSize(bytes: number | null) {
  if (!bytes) return ''
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1048576).toFixed(1)} MB`
}

export type ImageActions = {
  onEdit: (image: LibraryImage) => void
  onRename: (image: LibraryImage) => void
  onDelete: (image: LibraryImage) => void
}

export function ImageGrid({
  selectedId,
  onSelect,
  actions,
}: {
  selectedId?: string
  onSelect?: (image: LibraryImage) => void
  actions?: ImageActions
}) {
  const user = useAuthStore((state) => state.user)
  const [scope, setScope] = useState<ImageScope>('mine')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const query = useImages({ scope, q, page, limit: LIMIT })
  const canManage = (image: LibraryImage) =>
    image.createdBy.id === user?.id || user?.role === 'ADMIN'

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          aria-label="Search images"
          placeholder="Search by name…"
          value={q}
          onChange={(event) => {
            setQ(event.target.value)
            setPage(1)
          }}
        />
        <Select
          value={scope}
          onValueChange={(value) => {
            setScope(value as ImageScope)
            setPage(1)
          }}
        >
          <SelectTrigger className="sm:w-48" aria-label="Show images">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mine">My images</SelectItem>
            <SelectItem value="all">All images</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {query.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-md" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          description={apiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.data.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {q ? 'No images match your search.' : 'No images yet. Upload one to get started.'}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Images">
          {query.data.data.map((image) => {
            const selected = image.id === selectedId
            return (
              <li
                key={image.id}
                className={`group overflow-hidden rounded-md border bg-card ${selected ? 'ring-2 ring-primary' : ''}`}
              >
                <button
                  type="button"
                  className="relative block aspect-[4/3] w-full bg-muted"
                  aria-label={onSelect ? `Select ${image.name}` : `Edit ${image.name}`}
                  aria-pressed={onSelect ? selected : undefined}
                  onClick={() => (onSelect ? onSelect(image) : actions?.onEdit(image))}
                >
                  <img src={image.url} alt="" loading="lazy" className="size-full object-contain" />
                  {selected && (
                    <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground">
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                  )}
                </button>
                <div className="flex items-start gap-1 p-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={image.name}>
                      {image.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[
                        image.width && image.height ? `${image.width}×${image.height}` : '',
                        formatSize(image.size),
                        scope === 'all' ? image.createdBy.name : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {actions && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 shrink-0"
                          aria-label={`Actions for ${image.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => actions.onEdit(image)}>
                          Edit a copy
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            void navigator.clipboard
                              .writeText(image.url)
                              .then(() => toast.success('URL copied'))
                              .catch(() => toast.error('Unable to copy the URL'))
                          }
                        >
                          Copy URL
                        </DropdownMenuItem>
                        {canManage(image) && (
                          <>
                            <DropdownMenuItem onSelect={() => actions.onRename(image)}>
                              Rename
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onSelect={() => actions.onDelete(image)}
                            >
                              Delete
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {query.data && (
        <Pagination
          page={page}
          limit={LIMIT}
          total={query.data.total}
          onChange={setPage}
          disabled={query.isFetching}
        />
      )}
    </div>
  )
}
