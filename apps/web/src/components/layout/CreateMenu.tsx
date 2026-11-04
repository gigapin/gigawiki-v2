import { useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { FileText, Folder, BookOpen } from 'lucide-react'

import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog'
import { SubjectFormDialog } from '@/components/subjects/SubjectFormDialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/stores/auth.store'

export function CreateMenu({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  const user = useAuthStore((state) => state.user)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'project' | 'subject' | null>(null)

  if (!user || user.role === 'GUEST') return null

  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-64"
          onCloseAutoFocus={(event) => {
            if (dialog) event.preventDefault()
          }}
        >
          <DropdownMenuItem onSelect={() => void navigate({ to: '/new-page' })}>
            <FileText />
            New page
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog('project')}>
            <Folder />
            New project
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog('subject')}>
            <BookOpen />
            New subject
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'project' && (
        <ProjectFormDialog
          subjectId=""
          onClose={() => setDialog(null)}
          onSaved={(project) =>
            void navigate({ to: '/projects/$slug', params: { slug: project.slug } })
          }
        />
      )}
      {dialog === 'subject' && (
        <SubjectFormDialog
          onClose={() => setDialog(null)}
          onSaved={(subject) =>
            void navigate({ to: '/subjects/$slug', params: { slug: subject.slug } })
          }
        />
      )}
    </>
  )
}
