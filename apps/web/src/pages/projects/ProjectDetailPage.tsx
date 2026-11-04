import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { FileText, Folder, Lock, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'

import { Description } from '@/components/shared/Description'
import { useDeleteProject, useProject } from '@/api/projects'
import { usePages } from '@/api/pages'
import { useDeleteSection, useSections, type SectionWithCount } from '@/api/sections'
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog'
import { ProjectTagsDialog } from '@/components/projects/ProjectTagsDialog'
import { SectionFormDialog } from '@/components/projects/SectionFormDialog'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/shared/ResourceState'
import { ProjectBreadcrumb } from '@/components/shared/ProjectBreadcrumb'
import { Pagination } from '@/components/shared/Pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { apiErrorMessage } from '@/lib/api-error'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuthStore } from '@/stores/auth.store'

const PAGE_SIZE = 10

function SectionAction({
  label,
  onClick,
  children,
  destructive = false,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  destructive?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          className={destructive ? 'size-9 shrink-0 text-destructive' : 'size-9 shrink-0'}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function ProjectDetailPage() {
  const { slug } = useParams({ from: '/_auth/projects/$slug' })
  const { section } = useSearch({ from: '/_auth/projects/$slug' })
  // Remount selection and dialogs when moving to another project.
  return <ProjectDetail key={`${slug}:${section ?? ''}`} slug={slug} sectionSlug={section} />
}

export function ProjectDetail({ slug, sectionSlug }: { slug: string; sectionSlug?: string }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const projectQuery = useProject(slug, { refetchOnMount: 'always' })
  const sectionsQuery = useSections(slug)
  const remove = useDeleteSection(slug)
  const [selectedId, setSelectedId] = useState<string>()
  const [page, setPage] = useState(1)
  const [editProject, setEditProject] = useState(false)
  const [tagsOpen, setTagsOpen] = useState(false)
  const [sectionForm, setSectionForm] = useState<SectionWithCount | 'new' | null>(null)
  const [deleteSection, setDeleteSection] = useState<SectionWithCount | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const sections = sectionsQuery.data ?? []
  const activeSection =
    sections.find((section) =>
      selectedId ? section.id === selectedId : section.slug === sectionSlug,
    ) ?? sections[0]
  const pagesQuery = usePages(activeSection?.slug, page, PAGE_SIZE)
  const project = projectQuery.data
  const canCreate = user?.role === 'ADMIN' || user?.role === 'EDITOR'
  const canManage = Boolean(
    canCreate && project && (user?.role === 'ADMIN' || user?.id === project.userId),
  )
  const isAdmin = user?.role === 'ADMIN'
  const deletion = useDeleteProject(slug, {
    onSuccess: async () => {
      toast.success('Project deleted')
      await navigate({ to: '/subjects' })
    },
  })

  function selectSection(section: { id: string; slug: string }) {
    setSelectedId(section.id)
    setPage(1)
    void navigate({ to: '/projects/$slug', params: { slug }, search: { section: section.slug } })
  }

  if (projectQuery.isPending)
    return (
      <div className="p-6 md:p-9">
        <ListSkeleton />
      </div>
    )
  if (projectQuery.isError || !project) {
    const status = isAxiosError(projectQuery.error)
      ? projectQuery.error.response?.status
      : undefined
    return (
      <div className="p-6 md:p-9">
        <ErrorState
          title={
            status === 404
              ? 'Project not found'
              : status === 403
                ? 'You do not have access to this project'
                : undefined
          }
          description={apiErrorMessage(projectQuery.error)}
          onRetry={() => void projectQuery.refetch()}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-9">
      <header className="space-y-4">
        {project.image?.url && (
          <img
            src={project.image.url}
            alt=""
            className="h-48 w-full rounded-xl object-cover sm:h-60"
          />
        )}
        <ProjectBreadcrumb subject={project.subject} project={project} current={project.name} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-3">
              <Folder className="size-7 shrink-0 text-primary" aria-hidden="true" />
              <h1 className="break-words text-3xl font-semibold tracking-tight">{project.name}</h1>
            </div>
            {project.description && (
              <div className="max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                <Description value={project.description} format={project.descriptionFormat} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                {project.visibility === 'PRIVATE' && <Lock className="mr-1 size-3" />}
                {project.visibility}
              </Badge>
              {project.tags?.map((tag) => (
                <Badge key={tag.id} variant="secondary" className="max-w-full break-all">
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canManage && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditProject(true)}>
                  <Pencil /> Edit project
                </Button>
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    onClick={() => {
                      deletion.reset()
                      setDeleteOpen(true)
                    }}
                  >
                    <Trash2 /> Delete project
                  </Button>
                )}
              </div>
            )}
            {canCreate && (
              <Button variant="outline" size="sm" onClick={() => setTagsOpen(true)}>
                <Tags /> Add tags
              </Button>
            )}
          </div>
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card role="region" aria-label="Sections">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 border-b">
            <CardTitle className="min-w-0 break-words text-base leading-6">
              {activeSection?.title ?? 'Sections'}
            </CardTitle>
            <TooltipProvider delayDuration={300}>
              <div className="flex items-center gap-1">
                {canCreate && (
                  <SectionAction label="Add section" onClick={() => setSectionForm('new')}>
                    <Plus />
                  </SectionAction>
                )}
                {canManage && activeSection && (
                  <SectionAction label="Edit section" onClick={() => setSectionForm(activeSection)}>
                    <Pencil />
                  </SectionAction>
                )}
                {isAdmin && activeSection && (
                  <SectionAction
                    label="Delete section"
                    destructive
                    onClick={() => {
                      remove.reset()
                      setDeleteSection(activeSection)
                    }}
                  >
                    <Trash2 />
                  </SectionAction>
                )}
              </div>
            </TooltipProvider>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {activeSection && (
              <div className="space-y-2">
                <Badge variant="outline">{activeSection.visibility}</Badge>
                {activeSection.description && (
                  <div className="whitespace-pre-wrap text-sm text-muted-foreground">
                    <Description
                      value={activeSection.description}
                      format={activeSection.descriptionFormat}
                    />
                  </div>
                )}
              </div>
            )}
            {sectionsQuery.isPending ? (
              <ListSkeleton />
            ) : sectionsQuery.isError ? (
              <ErrorState
                description={apiErrorMessage(sectionsQuery.error)}
                onRetry={() => void sectionsQuery.refetch()}
              />
            ) : sections.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sections yet.</p>
            ) : (
              <ul aria-label="Project sections" className="space-y-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <button
                      type="button"
                      aria-current={activeSection?.id === section.id ? 'true' : undefined}
                      onClick={() => selectSection(section)}
                      className={`block w-full break-words rounded-md px-3 py-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeSection?.id === section.id ? 'bg-accent' : 'hover:bg-accent/50'}`}
                    >
                      {section.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0" role="region" aria-label="Section pages">
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b">
            <CardTitle className="text-base leading-6">Pages</CardTitle>
            {canCreate && activeSection && (
              <Button size="sm" asChild>
                <Link
                  to="/projects/$projectSlug/sections/$sectionSlug/pages/new"
                  params={{ projectSlug: slug, sectionSlug: activeSection.slug }}
                >
                  <Plus /> New page
                </Link>
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {sectionsQuery.isPending || sectionsQuery.isError ? null : !activeSection ? (
              <div className="p-6">
                <EmptyState
                  title="Create your first section"
                  description="Sections organize the pages in this project."
                />
              </div>
            ) : pagesQuery.isPending ? (
              <div className="p-6">
                <ListSkeleton />
              </div>
            ) : pagesQuery.isError ? (
              <div className="p-6">
                <ErrorState
                  description={apiErrorMessage(pagesQuery.error)}
                  onRetry={() => void pagesQuery.refetch()}
                />
              </div>
            ) : pagesQuery.data?.pages.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No pages in this section"
                  description="Pages added to this section will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y">
                {pagesQuery.data?.pages.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 p-4">
                    <FileText
                      className="mt-1 size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <h3 className="break-words font-medium">
                        <Link
                          className="hover:underline"
                          to="/pages/$slug"
                          params={{ slug: item.slug }}
                        >
                          {item.title}
                        </Link>
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {item.isDraft && <Badge variant="secondary">Draft</Badge>}
                        <Badge variant="outline">{item.visibility}</Badge>
                        {item.restricted && (
                          <Badge variant="outline">
                            <Lock className="mr-1 size-3" />
                            Restricted
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Created by {item.createdBy.name} · Updated{' '}
                        <time dateTime={new Date(item.updatedAt).toISOString()}>
                          {new Date(item.updatedAt).toLocaleDateString('en-GB')}
                        </time>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {activeSection && pagesQuery.data && (
              <div className="border-t px-6 py-4">
                <Pagination
                  page={page}
                  total={pagesQuery.data.total}
                  limit={PAGE_SIZE}
                  disabled={pagesQuery.isFetching}
                  onChange={setPage}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {tagsOpen && (
        <ProjectTagsDialog
          project={{ id: project.id, slug, tags: project.tags ?? [] }}
          onClose={() => setTagsOpen(false)}
        />
      )}
      {editProject && (
        <ProjectFormDialog
          project={project}
          subjectId={project.subjectId}
          onClose={() => setEditProject(false)}
          onSaved={(saved) => {
            if (saved.slug !== slug)
              void navigate({ to: '/projects/$slug', params: { slug: saved.slug } })
          }}
        />
      )}
      {sectionForm && (
        <SectionFormDialog
          section={sectionForm === 'new' ? undefined : sectionForm}
          projectId={project.id}
          projectSlug={slug}
          onClose={() => setSectionForm(null)}
          onSaved={(saved) => {
            selectSection(saved)
          }}
        />
      )}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this project?"
        description="The project will be removed from browsing. This action is only available to administrators."
        pending={deletion.isPending}
        error={deletion.isError ? apiErrorMessage(deletion.error) : undefined}
        onConfirm={() => deletion.mutate()}
      />
      <ConfirmDialog
        open={Boolean(deleteSection)}
        onOpenChange={(open) => {
          if (!open) setDeleteSection(null)
        }}
        title="Delete this section?"
        description="The section will be removed from this project."
        pending={remove.isPending}
        error={remove.isError ? apiErrorMessage(remove.error) : undefined}
        onConfirm={() => {
          if (deleteSection)
            remove.mutate(deleteSection.slug, {
              onSuccess: () => {
                const next =
                  activeSection?.id === deleteSection.id
                    ? sections.find((section) => section.id !== deleteSection.id)
                    : activeSection
                setDeleteSection(null)
                setSelectedId(next?.id)
                setPage(1)
                void navigate({
                  to: '/projects/$slug',
                  params: { slug },
                  search: { section: next?.slug },
                })
              },
            })
        }}
      />
    </div>
  )
}
