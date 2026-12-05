import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SITE_URL } from './site.ts'

/**
 * The link-preview card is drawn by hand (design/og-image.html → public/og-image.png) and went
 * a season saying "makuuchi rankings" over the old address. Its source has to keep up with the
 * site: the address in site.ts, all six divisions, and the current plates.
 */
const root = resolve(__dirname, '../..')
const html = readFileSync(resolve(root, 'design/og-image.html'), 'utf8')
const tokens = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8')
const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(tokens)![1]

describe('the link-preview card', () => {
  it('prints the site address', () => {
    expect(html).toContain(new URL(SITE_URL).host.toUpperCase())
    expect(html).not.toMatch(/github\.io/i)
  })

  it('says what the site is now', () => {
    expect(html).toContain('All six divisions, in English and Japanese')
    expect(html).toContain('Unofficial')
    expect(html).not.toMatch(/makuuchi rankings/i)
  })

  it('is set in the site’s plates and faces', () => {
    for (const name of ['bg', 'band', 'bar', 'text']) expect(html).toContain(token(name))
    expect(html).toContain('SofiaSansCondensed-latin.woff2')
    expect(html).toContain('NotoSerifJP-700-core.woff2')
    expect(html).not.toMatch(/FranSans|#b3301f|#f3ede2/i)
  })
})
