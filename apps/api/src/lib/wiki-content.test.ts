import { expect, it } from 'vitest'
import { wikiHTML, sanitizeContent } from 'wiki-content/server'

it('renders text, wrapped HTML and JSON consistently without active content', () => {
  expect(wikiHTML('literal <script>alert(1)</script>')).toContain('&lt;script&gt;')
  expect(wikiHTML('<html><body><p>à è</p></body></html>')).toBe('<p>à è</p>')
  const html = wikiHTML(
    JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [
            {
              type: 'text',
              text: 'Color',
              marks: [{ type: 'textStyle', attrs: { color: '#ff0000' } }],
            },
          ],
        },
      ],
    }),
  )
  expect(html).toContain('text-align:center')
  expect(html).toContain('color:#ff0000')
  expect(
    sanitizeContent(
      '<p style="background-image:url(http://internal)"><img src="file:///etc/passwd" onerror="x()"><script>x()</script></p>',
    ),
  ).not.toMatch(/file:|onerror|<script|internal/)
})

it('preserves editor table columns and safe dimensions for PDF output', () => {
  const content =
    '<table style="min-width: 50px"><colgroup><col style="min-width: 25px"><col style="width: 160px"></colgroup><tbody><tr><td colwidth="25"><p>QA</p></td><td colwidth="160"><p>42</p></td></tr></tbody></table>'
  const html = wikiHTML(content)
  expect(html).toContain('<colgroup>')
  expect(html).toContain('min-width:50px')
  expect(html).toContain('min-width:25px')
  expect(html).toContain('width:160px')
  expect(html).toContain('colwidth="160"')
  expect(html).toContain('<p>42</p>')
  expect(
    sanitizeContent(
      '<table style="min-width:expression(alert(1));background-image:url(http://internal)"><colgroup><col style="width:url(http://internal)"></colgroup></table>',
    ),
  ).not.toMatch(/expression|url\(|internal/)
})
