import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '../..')
const headers = readFileSync(resolve(root, 'public/_headers'), 'utf8')

/** The rule for `path` in public/_headers: the indented lines under it. */
function rule(path: string): string[] {
  const lines = headers.split('\n')
  const at = lines.indexOf(path)
  if (at < 0) return []
  const end = lines.findIndex((line, i) => i > at && !line.startsWith('  '))
  return lines.slice(at + 1, end < 0 ? undefined : end).map((line) => line.trim())
}

describe('public/_headers caching', () => {
  it('keeps the hashed bundles for a year, and nothing else', () => {
    const forever = 'Cache-Control: public, max-age=31536000, immutable'
    expect(rule('/assets/*.js')).toEqual([forever])
    expect(rule('/assets/*.css')).toEqual([forever])
    expect(headers.match(/Cache-Control/g)).toHaveLength(2)
  })

  it('has no script or stylesheet under public/assets: they would be kept for a year unhashed', () => {
    const files = readdirSync(resolve(root, 'public/assets'), { recursive: true }).map(String)
    expect(files.filter((file) => /\.(js|css)$/.test(file))).toEqual([])
  })
})
