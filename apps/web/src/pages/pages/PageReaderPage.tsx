import { useState } from 'react'
import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react'
import { toast } from 'sonner'

import { useParityRead, type ResourceLink } from '@/api/parity'
import { useDeletePage, usePage } from '@/api/pages'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ProjectBreadcrumb } from '@/components/shared/ProjectBreadcrumb'
import { CommentSection } from '@/components/comments/CommentSection'
import { PageActions } from '@/components/pages/PageActions'
import { PageTagsDialog } from '@/components/pages/PageTagsDialog'
import { PageContent } from '@/components/pages/PageContent'
import { RevisionsDrawer } from '@/components/revisions/RevisionsDrawer'
import { ErrorState, ListSkeleton } from '@/components/shared/ResourceState'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { apiErrorMessage } from '@/lib/api-error'
import { useAuthStore } from '@/stores/auth.store'

export function PageReaderPage() {
  const { slug } = useParams({ from: '/_auth/pages/$slug' })
  const navigation = useParityRead<{ previous: ResourceLink | null; next: ResourceLink | null }>(
    'page-navigation',
    `/pages/${slug}/navigation`,
  )
  const query = usePage(slug, { refetchOnMount: 'always' })
  const user = useAuthStore((s) => s.user)
  const canEdit = user?.role === 'EDITOR' || user?.role === 'ADMIN'
  const page = query.data
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'history' | 'tags' | 'delete' | null>(null)
  const deletion = useDeletePage(slug, {
    onSuccess: async () => {
      toast.success('Page deleted')
      if (page) {
        await navigate({
          to: '/projects/$slug',
          params: { slug: page.project.slug },
          search: { section: page.section.slug },
        })
      }
    },
  })
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-9">
      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError || !page ? (
        <ErrorState
          description={apiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <ProjectBreadcrumb
            subject={page.project.subject}
            project={page.project}
            section={page.section}
            current={page.title}
          />
          <header className="space-y-2">
            <div className="flex items-start justify-between gap-4">
              <h1 className="min-w-0 break-words text-3xl font-semibold">{page.title}</h1>
              <div className="flex shrink-0 items-center gap-1">
                {canEdit && (
                  <TooltipProvider delayDuration={300}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-11 [&_svg]:size-5"
                          asChild
                        >
                          <Link
                            to="/new-page"
                            search={{ project: page.project.slug }}
                            aria-label="create a page"
                          >
                            <Plus aria-hidden="true" />
                          </Link>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>create a page</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
                <PageActions
                  key={page.id}
                  page={page}
                  busy={deletion.isPending}
                  dialogOpen={dialog !== null}
                  onHistory={() => setDialog('history')}
                  onTags={() => setDialog('tags')}
                  onDelete={() => {
                    deletion.reset()
                    setDialog('delete')
                  }}
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Created by {page.createdBy.name} · Updated{' '}
              {new Date(page.updatedAt).toLocaleDateString('en-GB')}
              {page.visibility === 'PRIVATE' && ' · Private'}
              {page.restricted && ' · Restricted'}
              {page.isDraft && ' · Draft'}
            </p>
          </header>
          <PageContent key={`${page.id}:${page.currentRevision}`} content={page.content} />
          {(navigation.data?.previous || navigation.data?.next) && (
            <nav aria-label="Page navigation" className="grid grid-cols-2 gap-4 border-t pt-4">
              {navigation.data.previous && (
                <Link
                  to="/pages/$slug"
                  params={{ slug: navigation.data.previous.slug }}
                  rel="prev"
                  aria-label={`Previous page: ${navigation.data.previous.title}`}
                  className="col-start-1 flex min-w-0 items-center gap-2 justify-self-start text-sm text-primary hover:underline"
                >
                  <ArrowLeft className="size-4 shrink-0" />
                  <span className="break-words">{navigation.data.previous.title}</span>
                </Link>
              )}
              {navigation.data.next && (
                <Link
                  to="/pages/$slug"
                  params={{ slug: navigation.data.next.slug }}
                  rel="next"
                  aria-label={`Next page: ${navigation.data.next.title}`}
                  className="col-start-2 flex min-w-0 items-center gap-2 justify-self-end text-right text-sm text-primary hover:underline"
                >
                  <span className="break-words">{navigation.data.next.title}</span>
                  <ArrowRight className="size-4 shrink-0" />
                </Link>
              )}
            </nav>
          )}
          <CommentSection
            key={`comments:${page.id}`}
            resource={{ type: 'pages', id: page.id, slug: page.slug }}
          />
          {canEdit && dialog === 'history' && (
            <RevisionsDrawer key={page.slug} page={page} onClose={() => setDialog(null)} />
          )}
          {dialog === 'tags' && (
            <PageTagsDialog key={page.id} page={page} onClose={() => setDialog(null)} />
          )}
          {user?.role === 'ADMIN' && (
            <ConfirmDialog
              open={dialog === 'delete'}
              onOpenChange={(open) => {
                if (!open) setDialog(null)
              }}
              title="Delete this page?"
              description={`“${page.title}” will be removed from browsing. You will return to its section.`}
              pending={deletion.isPending}
              error={deletion.isError ? apiErrorMessage(deletion.error) : undefined}
              onConfirm={() => {
                if (!deletion.isPending) deletion.mutate()
              }}
            />
          )}
        </>
      )}
    </div>
  )
}
