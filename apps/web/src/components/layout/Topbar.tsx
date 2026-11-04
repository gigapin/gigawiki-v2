import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useMatches } from '@tanstack/react-router'

import { SearchModal } from './SearchModal'
import { CreateMenu } from './CreateMenu'

import { InviteUsersLink } from '@/components/auth/InviteUsersLink'
import { ThemeToggle } from '@/components/shared/ThemeToggle'
import { useLogout } from '@/api/auth'
import { useAuthStore } from '@/stores/auth.store'
import { Icon, type IconName } from '@/components/ui/icon'

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function AvatarDropdown({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const logout = useLogout()

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  async function handleLogout() {
    try {
      await logout.mutateAsync()
    } catch {
      /* ignore */
    }
    if (!useAuthStore.getState().user) navigate({ to: '/login', search: { redirect: '' } })
  }

  const itemStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '8px 10px',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13.5,
  }

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        right: 0,
        top: 'calc(100% + 8px)',
        background: 'var(--db-surface)',
        border: '1px solid var(--db-line)',
        borderRadius: 10,
        boxShadow: 'var(--shadow-dialog)',
        padding: 6,
        minWidth: 180,
        zIndex: 30,
      }}
    >
      {[
        { icon: 'user' as IconName, label: 'Profile', color: 'var(--db-ink-2)' },
        { icon: 'settings' as IconName, label: 'Settings', color: 'var(--db-ink-2)' },
      ].map(({ icon, label, color }) => (
        <Link
          to="/settings/profile"
          onClick={onClose}
          key={label}
          style={{ ...itemStyle, color }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--db-bg-2)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Icon name={icon} size={14} />
          {label}
        </Link>
      ))}
      <InviteUsersLink onClick={onClose} />
      <div style={{ height: 1, background: 'var(--db-line)', margin: '5px 4px' }} />
      <button
        type="button"
        disabled={logout.isPending}
        onClick={handleLogout}
        style={{ ...itemStyle, width: '100%', textAlign: 'left', color: 'var(--db-rose-t)' }}
        onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--db-bg-2)')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
      >
        <Icon name="log-out" size={14} />
        Sign out
      </button>
    </div>
  )
}

interface TopbarProps {
  onMenuToggle?: () => void
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const user = useAuthStore((s) => s.user)
  const [createOpen, setCreateOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const matches = useMatches()
  const avatarInitials = user ? initials(user.name) : '?'

  // Cmd+K opens search
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Build breadcrumb from route matches
  const crumbs = matches
    .filter((m) => (m.staticData as { title?: string })?.title)
    .map((m) => (m.staticData as { title: string }).title)

  return (
    <>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <div
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-3.5 sm:gap-4 sm:px-5"
        style={{
          borderBottom: '1px solid var(--db-line)',
          background: 'color-mix(in srgb, var(--db-bg) 80%, transparent)',
          backdropFilter: 'saturate(140%) blur(8px)',
          position: 'sticky',
          top: 0,
          zIndex: 5,
          fontFamily: 'var(--font-ui)',
        }}
      >
        {/* breadcrumbs */}
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--db-muted)',
            fontSize: 13,
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}
        >
          {onMenuToggle && (
            <button
              type="button"
              aria-label="Toggle navigation"
              onClick={onMenuToggle}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                display: 'grid',
                placeItems: 'center',
                background: 'transparent',
                border: 'none',
                color: 'var(--db-muted)',
                cursor: 'pointer',
                flexShrink: 0,
                marginRight: 2,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--db-bg-2)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <Icon name="menu" size={14} />
            </button>
          )}
          <span className="hidden items-center gap-1.5 xl:flex">
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                background: 'var(--db-surface)',
                border: '1px solid var(--db-line)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--db-ink-2)',
                flexShrink: 0,
              }}
            >
              <Icon name="home" size={12} stroke={1.8} />
            </span>
            {crumbs.map((title, i) => (
              <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'var(--db-muted-2)', fontSize: 11 }}>
                  <Icon name="chev-right" size={11} />
                </span>
                <span
                  style={{
                    color: i === crumbs.length - 1 ? 'var(--db-ink)' : 'var(--db-ink-2)',
                    fontWeight: i === crumbs.length - 1 ? 500 : 400,
                  }}
                >
                  {title}
                </span>
              </span>
            ))}
            {crumbs.length === 0 && (
              <>
                <span style={{ color: 'var(--db-muted-2)', fontSize: 11 }}>
                  <Icon name="chev-right" size={11} />
                </span>
                <span style={{ color: 'var(--db-ink)', fontWeight: 500 }}>Dashboard</span>
              </>
            )}
          </span>
        </nav>

        {/* search */}
        <button
          type="button"
          aria-label="Search pages, projects, people"
          className="w-full max-w-[520px] justify-self-center text-left"
          onClick={() => setSearchOpen(true)}
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'var(--db-surface)',
            border: '1px solid var(--db-line)',
            borderRadius: 8,
            padding: '7px 10px 7px 12px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
            cursor: 'text',
            minWidth: 0,
          }}
        >
          <span style={{ color: 'var(--db-muted)', flexShrink: 0 }}>
            <Icon name="search" size={14} stroke={1.8} />
          </span>
          <span
            className="truncate"
            style={{
              flex: 1,
              fontFamily: 'var(--font-ui)',
              fontSize: 13.5,
              color: 'var(--db-muted)',
              userSelect: 'none',
            }}
          >
            Search pages, projects, people…
          </span>
          <span
            className="hidden sm:block"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--db-muted)',
              background: 'var(--db-bg-2)',
              border: '1px solid var(--db-line)',
              padding: '1px 6px',
              borderRadius: 4,
              flexShrink: 0,
            }}
          >
            ⌘K
          </span>
        </button>

        {/* right actions */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            justifyContent: 'flex-end',
            minWidth: 0,
          }}
        >
          <ThemeToggle />
          <button
            className="hidden xl:grid"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'var(--db-surface)',
              border: '1px solid var(--db-line)',
              placeItems: 'center',
              color: 'var(--db-ink-2)',
              cursor: 'pointer',
            }}
            title="Notifications"
          >
            <Icon name="bell" size={15} />
          </button>
          <button
            className="hidden xl:grid"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'var(--db-surface)',
              border: '1px solid var(--db-line)',
              placeItems: 'center',
              color: 'var(--db-ink-2)',
              cursor: 'pointer',
            }}
            title="What's new"
          >
            <Icon name="spark" size={15} />
          </button>

          {/* create button */}
          <CreateMenu
            open={createOpen}
            onOpenChange={(open) => {
              setCreateOpen(open)
              if (open) setAvatarOpen(false)
            }}
          >
            <button
              type="button"
              aria-label="Create menu"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--db-em)',
                backgroundImage:
                  'linear-gradient(180deg, color-mix(in oklch, var(--db-em) 88%, white), var(--db-em))',
                color: 'oklch(var(--primary-foreground))',
                fontWeight: 500,
                fontSize: 13.5,
                padding: '7px 8px 7px 12px',
                borderRadius: 8,
                border: '1px solid color-mix(in oklch, var(--db-em-deep) 60%, transparent)',
                boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset, 0 1px 2px rgba(20,20,15,0.1)',
                cursor: 'pointer',
                fontFamily: 'var(--font-ui)',
              }}
            >
              <Icon name="plus" size={14} stroke={2.2} />
              <span className="hidden sm:inline">Create</span>
              <span
                className="hidden sm:inline-flex"
                style={{
                  borderLeft: '1px solid color-mix(in oklch, var(--db-em-deep) 70%, transparent)',
                  paddingLeft: 8,
                  marginLeft: 2,
                  alignItems: 'center',
                }}
              >
                <Icon name="chev-down" size={12} stroke={2} />
              </span>
            </button>
          </CreateMenu>

          {/* avatar */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => {
                setAvatarOpen((o) => !o)
                setCreateOpen(false)
              }}
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, oklch(0.7 0.13 30), oklch(0.55 0.15 350))',
                color: 'white',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 600,
                fontSize: 12.5,
                cursor: 'pointer',
                border: '2px solid var(--db-surface)',
                boxShadow: '0 0 0 1px var(--db-line)',
                fontFamily: 'var(--font-ui)',
              }}
              title={user?.name ?? ''}
            >
              {user?.avatar?.url ? (
                <img
                  src={user.avatar.url}
                  alt=""
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                avatarInitials
              )}
            </button>
            {avatarOpen && <AvatarDropdown onClose={() => setAvatarOpen(false)} />}
          </div>
        </div>
      </div>
    </>
  )
}
