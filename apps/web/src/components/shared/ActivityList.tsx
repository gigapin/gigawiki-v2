import type { ActivityWithRelations } from '@/api/activities'
import { Icon, type IconName } from '@/components/ui/icon'

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

const VERB_ICON: Record<string, IconName> = {
  CREATED: 'plus',
  UPDATED: 'edit',
  DELETED: 'doc',
  COMMENTED: 'msg',
  REPLIED: 'msg',
  RESTORED: 'history',
}

const VERB_LABEL: Record<string, string> = {
  CREATED: 'created',
  UPDATED: 'edited',
  DELETED: 'deleted',
  COMMENTED: 'commented on',
  REPLIED: 'replied to',
  RESTORED: 'restored',
  LOGIN: 'signed in',
  ACCOUNT_CREATED: 'created an account',
  TEMP_PASSWORD_ISSUED: 'reissued temporary credentials',
}

const avatarGradients = [
  'linear-gradient(135deg,oklch(0.7 0.13 30),oklch(0.55 0.15 350))',
  'linear-gradient(135deg,oklch(0.7 0.13 200),oklch(0.55 0.15 260))',
  'linear-gradient(135deg,oklch(0.75 0.12 90),oklch(0.55 0.16 50))',
  'linear-gradient(135deg,oklch(0.7 0.13 18),oklch(0.5 0.16 350))',
]

const activityDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function ActivityList({
  activities,
  formatTime,
}: {
  activities: ActivityWithRelations[]
  formatTime?: (date: Date) => string
}) {
  return (
    <ol className="divide-y divide-[var(--db-line)]">
      {activities.map((a, i) => {
        const resourceName =
          a.page?.title ?? a.project?.name ?? a.section?.title ?? a.subject?.name ?? a.resourceType
        const grad = avatarGradients[i % avatarGradients.length]
        const userInitials = initials(a.user?.name ?? '?')
        const date = new Date(a.createdAt)
        const exactTime = activityDate.format(date)
        return (
          <li
            key={a.id}
            className={
              formatTime
                ? 'grid-cols-[36px_minmax(0,1fr)_auto]'
                : 'grid-cols-[36px_minmax(0,1fr)] sm:grid-cols-[36px_minmax(0,1fr)_auto]'
            }
            style={{
              display: 'grid',
              gap: 12,
              alignItems: 'flex-start',
              padding: '14px 16px',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: grad,
                display: 'grid',
                placeItems: 'center',
                color: 'white',
                fontWeight: 600,
                fontSize: 12,
                position: 'relative',
              }}
            >
              {userInitials}
              <span
                style={{
                  position: 'absolute',
                  right: -3,
                  bottom: -3,
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--db-surface)',
                  border: '1.5px solid var(--db-surface)',
                  color: 'var(--db-em-deep)',
                }}
              >
                <Icon name={VERB_ICON[a.type] ?? 'edit'} size={9} stroke={2.2} />
              </span>
            </div>
            <div
              style={{
                minWidth: 0,
                overflowWrap: 'anywhere',
                fontSize: 13.5,
                color: 'var(--db-ink-2)',
                lineHeight: 1.5,
              }}
            >
              <b style={{ fontWeight: 600, color: 'var(--db-ink)' }}>{a.user?.name}</b>{' '}
              {VERB_LABEL[a.type] ?? a.type.toLowerCase()}{' '}
              <span
                style={{
                  color: 'var(--db-em-deep)',
                  borderBottom: '1px dashed color-mix(in oklch, var(--db-em) 50%, transparent)',
                  paddingBottom: 1,
                }}
              >
                {resourceName}
              </span>
              <span style={{ color: 'var(--db-muted)' }}> · {a.resourceType}</span>
              {a.details && (
                <div
                  style={{
                    marginTop: 6,
                    padding: '8px 10px',
                    background: 'var(--db-surface-2)',
                    border: '1px solid var(--db-line)',
                    borderLeft: '2px solid var(--db-em)',
                    borderRadius: 4,
                    fontSize: 12.5,
                    color: 'var(--db-ink-2)',
                  }}
                >
                  {a.details}
                </div>
              )}
            </div>
            <time
              dateTime={date.toISOString()}
              title={exactTime}
              className={formatTime ? undefined : 'col-start-2 sm:col-start-auto'}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'var(--db-muted)',
                whiteSpace: 'nowrap',
                marginTop: 4,
              }}
            >
              {formatTime?.(date) ?? exactTime}
            </time>
          </li>
        )
      })}
    </ol>
  )
}
