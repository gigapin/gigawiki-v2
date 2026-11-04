import { Link } from '@tanstack/react-router'
import { Download, History, MoreVertical, Pencil, Star, Tags, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import type { PageDetail } from '@/api/pages'
import { useToggleFavorite } from '@/api/favorites'
import { usePDF } from '@/api/parity'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { apiErrorMessage } from '@/lib/api-error'
import { useAuthStore } from '@/stores/auth.store'

export function PageActions({
  page,
  busy,
  dialogOpen,
  onHistory,
  onTags,
  onDelete,
}: {
  page: PageDetail
  busy: boolean
  dialogOpen: boolean
  onHistory: () => void
  onTags: () => void
  onDelete: () => void
}) {
  const user = useAuthStore((state) => state.user)
  const canEdit = user?.role === 'EDITOR' || user?.role === 'ADMIN'
  const favorite = useToggleFavorite(page.slug, page.id)
  const pdf = usePDF(page.slug)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 [&_svg]:size-6"
          aria-label="Page actions"
          disabled={busy}
        >
          <MoreVertical strokeWidth={2.5} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56"
        onCloseAutoFocus={(event) => {
          if (dialogOpen) event.preventDefault()
        }}
      >
        {canEdit && (
          <>
            <DropdownMenuItem asChild>
              <Link to="/pages/$slug/edit" params={{ slug: page.slug }}>
                <Pencil />
                Edit page
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onHistory}>
              <History />
              View history
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem onSelect={onTags}>
          <Tags />
          {canEdit ? 'Manage tags' : 'View tags'}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!user || favorite.isPending}
          onSelect={() =>
            favorite.mutate(undefined, {
              onError: (error) => toast.error(apiErrorMessage(error)),
              onSuccess: ({ favorited }) => {
                if (useAuthStore.getState().user?.id === user?.id)
                  toast.success(favorited ? 'Added to favorites' : 'Removed from favorites')
              },
            })
          }
        >
          <Star className={page.favorited ? 'fill-current' : ''} />
          {page.favorited ? 'Remove favorite' : 'Add favorite'}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={pdf.isPending}
          onSelect={() =>
            pdf.mutate(undefined, {
              onError: (error) => toast.error(apiErrorMessage(error)),
            })
          }
        >
          <Download />
          {pdf.isPending ? 'Exporting…' : 'Export PDF'}
        </DropdownMenuItem>
        {user?.role === 'ADMIN' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
              <Trash2 />
              Delete page
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
