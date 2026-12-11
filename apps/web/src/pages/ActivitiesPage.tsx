import { useState, type FormEvent } from 'react'
import type { ActivityType, ResourceType } from '@shared/types/activity'

import { useMyActivities, type MyActivitiesParams } from '@/api/activities'
import { ActivityList } from '@/components/shared/ActivityList'
import { Pagination } from '@/components/shared/Pagination'
import { EmptyState, ErrorState, ListSkeleton } from '@/components/shared/ResourceState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { apiErrorMessage } from '@/lib/api-error'

const PAGE_SIZE = 20
const actionLabels: Record<ActivityType, string> = {
  CREATED: 'Created',
  UPDATED: 'Edited',
  DELETED: 'Deleted',
  COMMENTED: 'Commented',
  REPLIED: 'Replied',
  RESTORED: 'Restored',
  LOGIN: 'Signed in',
  ACCOUNT_CREATED: 'Account created',
  TEMP_PASSWORD_ISSUED: 'Temporary credentials issued',
}
const resourceLabels: Record<ResourceType, string> = {
  PAGE: 'Page',
  SECTION: 'Section',
  PROJECT: 'Project',
  SUBJECT: 'Subject',
  AUTH: 'Account',
}
const selectClassName =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function ActivitiesPage() {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<MyActivitiesParams>({})
  const [invalidDateRange, setInvalidDateRange] = useState(false)
  const query = useMyActivities({ ...filters, page, limit: PAGE_SIZE })

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '').trim() || undefined
    const from = value('from')
    const to = value('to')
    const invalid = Boolean(from && to && from > to)
    setInvalidDateRange(invalid)
    if (invalid) return

    setFilters({
      search: value('search'),
      type: value('type'),
      resourceType: value('resourceType'),
      from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
      to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
    })
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-9">
      <h1 className="text-3xl font-semibold">Activities</h1>
      <form
        aria-label="Activity filters"
        onSubmit={applyFilters}
        onReset={() => {
          setFilters({})
          setPage(1)
          setInvalidDateRange(false)
        }}
        className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="space-y-2 sm:col-span-2 lg:col-span-4">
          <Label htmlFor="activity-search">Search activities</Label>
          <Input
            id="activity-search"
            name="search"
            type="search"
            maxLength={500}
            placeholder="Resource name or activity details"
          />
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="activity-type">Action</Label>
          <select id="activity-type" name="type" className={selectClassName}>
            <option value="">All actions</option>
            {Object.entries(actionLabels).map(([type, label]) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="activity-resource">Resource</Label>
          <select id="activity-resource" name="resourceType" className={selectClassName}>
            <option value="">All resources</option>
            {Object.entries(resourceLabels).map(([type, label]) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="activity-from">From</Label>
          <Input
            id="activity-from"
            name="from"
            type="date"
            max="9999-12-31"
            aria-invalid={invalidDateRange}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor="activity-to">To</Label>
          <Input
            id="activity-to"
            name="to"
            type="date"
            max="9999-12-31"
            aria-invalid={invalidDateRange}
          />
        </div>
        {invalidDateRange && (
          <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-4">
            End date must be on or after the start date.
          </p>
        )}
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit">Apply filters</Button>
          <Button type="reset" variant="outline">
            Clear filters
          </Button>
        </div>
      </form>

      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError ? (
        <ErrorState
          title="Unable to load activities"
          description={apiErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : query.data.activities.length === 0 ? (
        <EmptyState
          title="No activities found"
          action={
            page > 1 && (
              <Button variant="outline" onClick={() => setPage(1)}>
                Back to first page
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="rounded-lg border bg-card">
            <ActivityList activities={query.data.activities} />
          </div>
          <Pagination page={page} total={query.data.total} limit={PAGE_SIZE} onChange={setPage} />
        </>
      )}
    </div>
  )
}
