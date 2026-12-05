import { describe, expect, it } from 'vitest'
import {
  makeBanzuke,
  makeJuryoBanzuke,
  makeResultsFile,
  makeRikishi,
} from '../../src/test/fixtures.ts'
import {
  dataModified,
  renderJsonLd,
  renderRobots,
  renderSitemap,
  renderStub,
  stableStub,
  wrestlerStub,
} from './stubs.ts'

describe('share pages', () => {
  const data = { makuuchi: makeBanzuke(), juryo: makeJuryoBanzuke() }

  it('describes a wrestler with rank, side, stable and home, and the JSA portrait', () => {
    const stub = wrestlerStub(makeRikishi(), 'September Grand Sumo Tournament')
    expect(stub.path).toBe('r/3842/')
    expect(stub.title).toBe('Hoshoryu 豊昇龍 · Yokozuna')
    expect(stub.description).toBe(
      'Hoshoryu, Yokozuna East on the September Grand Sumo Tournament banzuke. Tatsunami stable, Mongolia.'
    )
    expect(stub.image).toMatch(/270x474\/20170096\.jpg$/)
    expect(stub.target).toBe('?rikishi=3842')
  })

  it('describes a stable by its wrestlers on this banzuke, or nothing for an unknown id', () => {
    const stub = stableStub(data, 1, 'September Grand Sumo Tournament')
    expect(stub?.path).toBe('heya/1/')
    expect(stub?.title).toMatch(/^Tatsunami stable 立浪部屋/)
    expect(stub?.description).toMatch(/wrestlers? on the September Grand Sumo Tournament banzuke: /)
    expect(stableStub(data, 999, 'x')).toBeNull()
  })

  it('renders a page that unfurls, forwards with the query kept, and escapes', () => {
    const html = renderStub({
      ...wrestlerStub(makeRikishi({ shikona: { en: 'A & "B"', jp: '<x>' } }), 'Aki'),
    })
    expect(html).toContain(
      '<meta property="og:title" content="A &amp; &quot;B&quot; &lt;x&gt; · Yokozuna" />'
    )
    expect(html).toContain('<link rel="canonical" href="https://banzuke.app/?rikishi=3842" />')
    expect(html).toContain('<meta name="robots" content="noindex" />')
    expect(html).toContain('location.replace(to.toString())')
    expect(html).toContain(
      '<noscript><meta http-equiv="refresh" content="0; url=https://banzuke.app/?rikishi=3842" /></noscript>'
    )
  })

  it('lists only the app page: no views, share pages or language alternates', () => {
    const xml = renderSitemap()
    expect(xml.match(/<loc>/g)).toHaveLength(1)
    expect(xml).toContain('<loc>https://banzuke.app/</loc>')
    expect(xml).not.toContain('hreflang')
    expect(xml).not.toContain('/r/')
    expect(xml).not.toMatch(/banzuke\.app\/\?/)
  })

  it('points robots.txt at the sitemap on the site', () => {
    expect(renderRobots()).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://banzuke.app/sitemap.xml\n'
    )
  })

  it('writes the tournament as a SportsEvent', () => {
    const json = renderJsonLd(data)
    expect(json).toContain('"@type":"SportsEvent"')
    expect(json).toContain('"startDate":"2026-09-13"')
    expect(json).toContain('"name":"September Grand Sumo Tournament"')
  })

  it('names the champion in the event once the last day is in', () => {
    const description = (results: Parameters<typeof renderJsonLd>[1]) =>
      (
        JSON.parse(
          renderJsonLd(data, results)
            .replace(/^<script[^>]*>/, '')
            .replace(/<\/script>$/, '')
        ) as { '@graph': { description?: string }[] }
      )['@graph'][2].description
    const decided = makeResultsFile({ day: 15, yusho: { makuuchi: 4227 } })
    expect(description(decided)).toMatch(/published before it\. Won by Onosato \(10–2\)\.$/)
    // Not before the last day, not from another tournament, not without results
    expect(description(makeResultsFile({ day: 14, yusho: { makuuchi: 4227 } }))).not.toContain(
      'Won by'
    )
    expect(description({ ...decided, bashoId: 636 })).not.toContain('Won by')
    expect(description(null)).toMatch(/published before it\.$/)
  })

  it('names the site and places the tournament at its venue', () => {
    const graph = JSON.parse(
      renderJsonLd(data)
        .replace(/^<script[^>]*>/, '')
        .replace(/<\/script>$/, '')
    ) as { '@graph': Record<string, unknown>[] }
    const [site, page, event] = graph['@graph']
    expect(site).toMatchObject({ '@type': 'WebSite', url: 'https://banzuke.app/' })
    expect(page).toMatchObject({
      '@type': 'WebPage',
      isPartOf: { '@id': 'https://banzuke.app/#website' },
      about: { '@id': 'https://banzuke.app/#basho-637' },
    })
    expect(event).toMatchObject({
      '@id': 'https://banzuke.app/#basho-637',
      eventStatus: 'https://schema.org/EventScheduled',
      image: 'https://banzuke.app/og-image.png',
      location: {
        '@type': 'Place',
        name: 'Ryogoku Kokugikan, Tokyo',
        address: { addressLocality: 'Tokyo', addressCountry: 'JP' },
      },
    })
  })

  it('names the page with its own title and description when given them', () => {
    const json = renderJsonLd(data, null, { name: 'A title', description: 'A description' })
    expect(json).toContain('"@type":"WebPage","@id":"https://banzuke.app/#page"')
    expect(json).toContain('"name":"A title","description":"A description"')
  })

  it('dates the page by whichever of the banzuke and its results changed last', () => {
    const banzuke = { makuuchi: makeBanzuke({ fetchedAt: '2026-08-25T00:00:00.000Z' }) }
    expect(dataModified(banzuke, null)).toBe('2026-08-25T00:00:00.000Z')
    expect(dataModified(banzuke, makeResultsFile())).toBe('2026-09-24T10:00:00.000Z')
    // Another tournament's results say nothing about this page.
    expect(dataModified(banzuke, makeResultsFile({ bashoId: 636 }))).toBe(
      '2026-08-25T00:00:00.000Z'
    )
    expect(renderSitemap('2026-09-24T10:00:00.000Z')).toContain('<lastmod>2026-09-24</lastmod>')
  })
})
