import assert from 'node:assert/strict'
import { setTimeout } from 'node:timers/promises'

const base = process.env.PDF_RENDERER_URL || 'http://127.0.0.1:3002'
const secret = process.env.PDF_RENDERER_SECRET
assert.ok(secret?.length >= 32, 'Set a renderer secret of at least 32 characters')

let ready = false
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    const response = await fetch(`${base}/health`, { signal: AbortSignal.timeout(1000) })
    if (response.ok) {
      ready = true
      break
    }
  } catch {
    // Docker may still be starting the gateway.
  }
  await setTimeout(1000)
}
assert.ok(ready, 'Renderer must be reachable from the host through the gateway')

const render = (body, authenticated = true) =>
  fetch(`${base}/render`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(authenticated ? { authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(40000),
  })

assert.equal((await render({ html: '<p>Private</p>' }, false)).status, 401)
assert.equal((await render({})).status, 400)
const response = await render({ html: '<h1>PDF à è</h1><p>Host gateway smoke test</p>' })
assert.equal(response.status, 200)
assert.match(response.headers.get('content-type'), /^application\/pdf\b/)
const pdf = Buffer.from(await response.arrayBuffer())
assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
assert.ok(pdf.length > 1000)
console.log(
  `PDF host gateway passed: health, authentication, validation and rendering (${pdf.length} bytes)`,
)
