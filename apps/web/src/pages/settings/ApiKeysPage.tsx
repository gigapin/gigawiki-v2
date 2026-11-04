import { useEffect, useRef, useState } from 'react'

import { useApiKeys, useApiKeyProjects, useCreateApiKey, useRevokeApiKey } from '@/api/api-keys'
import { useAuthStore } from '@/stores/auth.store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { apiErrorMessage } from '@/lib/api-error'

export function ApiKeysPage() {
  const user = useAuthStore((s) => s.user)
  const allowed = user?.role === 'EDITOR' || user?.role === 'ADMIN'
  // Changing account remounts the form and erases any one-time secret.
  return allowed ? (
    <ApiKeysForm key={user.id} />
  ) : (
    <p role="alert">Editor or Admin role required.</p>
  )
}
function ApiKeysForm() {
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const keys = useApiKeys(true)
  const projects = useApiKeyProjects(true)
  const [name, setName] = useState('')
  const [projectIds, setProjectIds] = useState<string[]>([])
  const [secret, setSecret] = useState<string | null>(null)
  const [copyState, setCopyState] = useState('')
  const [revokeId, setRevokeId] = useState<string | null>(null)
  const create = useCreateApiKey({
    onSecret: (value) => {
      if (mounted.current) {
        setSecret(value)
        setCopyState('')
      }
    },
    onSuccess: () => {
      if (mounted.current) {
        setName('')
        setProjectIds([])
      }
    },
  })
  const revoke = useRevokeApiKey()
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold">API and integrations</h2>
        <p className="text-sm text-muted-foreground">
          Let another application read selected projects. Only public, published pages are
          available, with public subjects and sections. Drafts and restricted pages are excluded.
        </p>
        <p className="text-sm text-muted-foreground">
          Keep the API key in your external application's backend. The secret is shown only once.
        </p>
      </div>
      <form
        className="space-y-4 rounded-lg border p-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (name.trim() && projectIds.length) create.mutate({ name: name.trim(), projectIds })
        }}
      >
        <h3 className="font-semibold">Create API key</h3>
        <div className="space-y-2">
          <Label htmlFor="api-key-name">Name</Label>
          <Input
            id="api-key-name"
            value={name}
            maxLength={100}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <fieldset className="space-y-2" disabled={create.isPending}>
          <legend className="mb-2 text-sm font-medium">Projects</legend>
          {projects.isPending && <p role="status">Loading projects…</p>}
          {projects.isError && (
            <>
              <p role="alert">{apiErrorMessage(projects.error)}</p>
              <Button type="button" variant="outline" onClick={() => void projects.refetch()}>
                Retry projects
              </Button>
            </>
          )}
          {projects.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">You do not own any projects yet.</p>
          )}
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {projects.data?.map((project) => (
              <label key={project.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={projectIds.includes(project.id)}
                  onChange={(event) =>
                    setProjectIds((ids) =>
                      event.target.checked
                        ? [...ids, project.id]
                        : ids.filter((id) => id !== project.id),
                    )
                  }
                />
                {project.name}
              </label>
            ))}
          </div>
        </fieldset>
        {create.isError && <p role="alert">{apiErrorMessage(create.error)}</p>}
        <Button
          type="submit"
          disabled={
            create.isPending ||
            projects.isPending ||
            projects.isError ||
            !name.trim() ||
            projectIds.length === 0
          }
        >
          Create API key
        </Button>
      </form>
      <div className="space-y-3">
        <h3 className="font-semibold">Your API keys</h3>
        {keys.isPending && <p role="status">Loading keys…</p>}
        {keys.isError && (
          <>
            <p role="alert">{apiErrorMessage(keys.error)}</p>
            <Button variant="outline" onClick={() => void keys.refetch()}>
              Retry keys
            </Button>
          </>
        )}
        {keys.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">No API keys yet.</p>
        )}
        {keys.data?.map((key) => (
          <article key={key.id} className="space-y-2 rounded-lg border p-4">
            <h4 className="font-medium">{key.name}</h4>
            <p className="text-sm">
              <code>{key.prefix}…</code> · {new Date(key.createdAt).toLocaleDateString()} ·{' '}
              {key.revokedAt ? 'Revoked' : 'Active'}
            </p>
            <p className="text-sm text-muted-foreground">
              Projects:{' '}
              {key.projectIds
                .map((id) => projects.data?.find((project) => project.id === id)?.name ?? id)
                .join(', ') || 'None'}
            </p>
            {!key.revokedAt && (
              <Button
                variant="outline"
                onClick={() => {
                  revoke.reset()
                  setRevokeId(key.id)
                }}
              >
                Revoke {key.name}
              </Button>
            )}
          </article>
        ))}
      </div>
      <Dialog
        open={secret !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSecret(null)
            setCopyState('')
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Save your API key</DialogTitle>
          <DialogDescription>
            This secret is shown once. Store it in your external backend before closing.
          </DialogDescription>
          <Input aria-label="API key secret" value={secret ?? ''} readOnly />
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(secret ?? '')
                setCopyState('Copied')
              } catch {
                setCopyState('Copy failed. Select and copy the key manually.')
              }
            }}
          >
            Copy API key
          </Button>
          {copyState && <p role="status">{copyState}</p>}
          <Button
            variant="outline"
            onClick={() => {
              setSecret(null)
              setCopyState('')
            }}
          >
            Done
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={revokeId !== null}
        onOpenChange={(open) => {
          if (!open && !revoke.isPending) setRevokeId(null)
        }}
      >
        <DialogContent>
          <DialogTitle>Revoke API key?</DialogTitle>
          <DialogDescription>
            The external application will lose access immediately. Create a new key to reconnect it.
          </DialogDescription>
          {revoke.isError && <p role="alert">{apiErrorMessage(revoke.error)}</p>}
          <Button
            variant="destructive"
            disabled={revoke.isPending}
            onClick={() =>
              revokeId && revoke.mutate(revokeId, { onSuccess: () => setRevokeId(null) })
            }
          >
            Confirm revocation
          </Button>
          <Button variant="outline" disabled={revoke.isPending} onClick={() => setRevokeId(null)}>
            Cancel
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  )
}
