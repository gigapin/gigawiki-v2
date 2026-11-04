import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { BookOpen, History } from 'lucide-react'

import { useRecentViews } from '@/api/views'
import type { RecentView } from '@/api/views'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/shared/ResourceState'
import { Badge } from '@/components/ui/badge'
import { apiErrorMessage } from '@/lib/api-error'

function visitedLabel(date: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000))
  if (minutes < 1) return 'just now'
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (minutes < 60) return formatter.format(-minutes, 'minute')
  if (minutes < 1440) return formatter.format(-Math.floor(minutes / 60), 'hour')
  return formatter.format(-Math.floor(minutes / 1440), 'day')
}
function RecentViewCard({ view }: { view: RecentView }) {
  const resource = view.page
  if (!resource) return null
  const title = resource.title
  const content = (
    <>
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-secondary p-2 text-primary">
          <BookOpen className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words font-medium">{title}</p>
          <Badge variant="outline" className="mt-1">
            Page
          </Badge>
        </div>
      </div>
      <time
        dateTime={view.lastSeenAt}
        title={new Date(view.lastSeenAt).toLocaleString('en-GB')}
        className="mt-3 block text-xs text-muted-foreground"
      >
        Visited {visitedLabel(view.lastSeenAt)}
      </time>
    </>
  )
  const className =
    'block rounded-xl border bg-card p-4 text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  return (
    <Link className={className} to="/pages/$slug" params={{ slug: resource.slug }}>
      {content}
    </Link>
  )
}
export function RecentlyVisited() {
  const [ranking, setRanking] = useState<'recent' | 'popular'>('recent')
  const query = useRecentViews(6, ranking)
  return (
    <section aria-label="Recently visited" className="mt-6 space-y-4">
      <h2
        className="flex items-center gap-2 text-2xl font-normal"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        <History className="size-5 text-muted-foreground" />
        Recently visited
      </h2>
      <label>
        Order{' '}
        <select
          aria-label="Visit order"
          value={ranking}
          onChange={(e) => setRanking(e.target.value as 'recent' | 'popular')}
        >
          <option value="recent">Recent visits</option>
          <option value="popular">Most visited</option>
        </select>
      </label>
      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError ? (
        <ErrorState
          description={apiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.views.length === 0 ? (
        <EmptyState title="No recent visits yet" description="Pages you open will appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data.views.map((view) => (
            <RecentViewCard key={view.id} view={view} />
          ))}
        </div>
      )}
    </section>
  )
}
