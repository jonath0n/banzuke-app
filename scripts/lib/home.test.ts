import { describe, expect, it } from 'vitest'
import type { ScheduledBasho } from '../../src/data/schedule.ts'
import { bashoIdFor } from '../../src/data/bashoIds.ts'
import {
  makeBanzuke,
  makeBasho,
  makeJuryoBanzuke,
  makeResultsFile,
} from '../../src/test/fixtures.ts'
import {
  FACTS_MARKER,
  homeDescription,
  homeTitle,
  injectHome,
  renderNoscriptFacts,
} from './home.ts'

const data = { makuuchi: makeBanzuke(), juryo: makeJuryoBanzuke() }
/** The fixture tournament is 13–27 September 2026: before it, on day 8, and after it. */
const BEFORE = new Date('2026-09-04T03:00:00Z')
const DURING = new Date('2026-09-20T03:00:00Z')
const AFTER = new Date('2026-10-05T03:00:00Z')
const kyushu: ScheduledBasho = {
  id: 638,
  startDate: '2026-11-08',
  endDate: '2026-11-22',
  banzukeDate: '2026-10-26',
}
const final = makeResultsFile({ day: 15, yusho: { makuuchi: 4227 } })

const page = `<title>Grand Sumo Banzuke</title>
    <meta name="description" content="static" />
    <meta property="og:description" content="static" />
    <meta name="twitter:description" content="static" />
    <meta property="og:title" content="Grand Sumo Banzuke" />
    <meta name="twitter:title" content="Grand Sumo Banzuke" />
    <link rel="preload" as="fetch" href="/latest-banzuke.json" crossorigin />
  <noscript>${FACTS_MARKER}</noscript>`

describe('the home page before JavaScript', () => {
  it('titles the page as the app does: dated, with the Japanese term', () => {
    expect(homeTitle(data)).toBe('Grand Sumo Banzuke: Sumo Rankings, September 2026 · 大相撲番付')
  })

  it('states the tournament and lists every Makuuchi rank, East and West', () => {
    const html = renderNoscriptFacts(data, null)
    expect(html).toContain('September Grand Sumo Tournament 2026')
    expect(html).toContain('13–27 September 2026, Ryogoku Kokugikan, Tokyo.')
    expect(html).toContain('<th scope="row">Yokozuna <span lang="ja">横綱</span></th>')
    expect(html).toMatch(/Hoshoryu <span lang="ja">豊昇龍<\/span><\/td><th scope="row">Yokozuna/)
    expect(html).toMatch(/Onosato <span lang="ja">大の里<\/span><\/td><\/tr>/)
    // No results yet: no records, no yusho
    expect(html).not.toContain('Makuuchi yusho:')
    expect(html).not.toMatch(/\(\d+–\d+\)/)
  })

  it('adds the records and, once decided, the champion and the prizes', () => {
    const results = makeResultsFile({
      day: 15,
      yusho: { makuuchi: 4227 },
      sansho: [{ kind: 'shukun', rikishiId: 4055 }],
    })
    const html = renderNoscriptFacts(data, results, AFTER, null)
    expect(html).toContain('Banzuke announced 31 August 2026.')
    expect(html).toContain('Final results (day 15 of 15).')
    // Each sentence names its tournament: a reader that lifts one line keeps the context
    expect(html).toContain(
      'Makuuchi yusho, September 2026: Yokozuna Onosato <span lang="ja">大の里</span> (10–2).'
    )
    expect(html).toMatch(/Outstanding Performance Prize: Wakatakakage/)
    expect(html).toContain('Onosato <span lang="ja">大の里</span> (10–2)</td>')
  })

  it('says the top of the sheet in a sentence and carries the reading guide in both languages', () => {
    const html = renderNoscriptFacts(data, null)
    expect(html).toMatch(
      /<p>Sumo rankings, September 2026: the top of the banzuke\. Yokozuna: Hoshoryu, Onosato\./
    )
    expect(html).toContain('<h2 lang="en">Reading the banzuke</h2>')
    expect(html).toContain('<h2 lang="ja">番付の見方</h2>')
    expect(html).toMatch(/<p lang="ja">番付は大相撲の本場所の順位表です/)
  })

  it('ignores another tournament’s results', () => {
    const html = renderNoscriptFacts(
      data,
      makeResultsFile({ bashoId: 636, yusho: { makuuchi: 4227 } })
    )
    expect(html).not.toContain('Makuuchi yusho:')
  })

  it('counts the days while the tournament is on, and claims nothing final', () => {
    const html = renderNoscriptFacts(data, makeResultsFile({ day: 8 }), DURING, kyushu)
    expect(html).toContain('Results through day 8 of 15.')
    expect(html).not.toContain('Final results')
    expect(html).not.toContain('Next:')
  })

  it('names the next tournament once this one is over, in both languages', () => {
    const html = renderNoscriptFacts(data, final, AFTER, kyushu)
    expect(html).toMatch(
      /<p>Next: November tournament \(Kyushu\), Fukuoka Kokusai Center, Nov 8\s–\s22, 2026\. Banzuke out Oct 26, 2026\. <span lang="ja">次場所：令和八年十一月場所、/
    )
    expect(renderNoscriptFacts(data, final, AFTER, null)).not.toContain('Next:')
    const undated = renderNoscriptFacts(data, final, AFTER, { ...kyushu, banzukeDate: null })
    expect(undated).toContain('Next: November tournament')
    expect(undated).not.toContain('Banzuke out')
  })

  describe('the description a search result shows', () => {
    it('fits the season', () => {
      expect(homeDescription(data, null, BEFORE, null)).toBe(
        'Sumo rankings (banzuke, 番付) for September 2026: every rank in all six divisions, in English and Japanese. The tournament starts Sep 13, 2026. Unofficial.'
      )
      expect(homeDescription(data, makeResultsFile({ day: 8 }), DURING, kyushu)).toBe(
        'Sumo rankings (banzuke, 番付) for September 2026: all six divisions in English and Japanese, with daily results and rank changes. Unofficial.'
      )
      expect(homeDescription(data, final, AFTER, kyushu)).toBe(
        'Sumo rankings (banzuke, 番付) for September 2026: all six divisions in English and Japanese, with final results. Next banzuke: Oct 26, 2026. Unofficial.'
      )
    })

    it('claims final results only when it has them', () => {
      const others = makeResultsFile({ bashoId: 636, day: 15, yusho: { makuuchi: 4227 } })
      for (const results of [null, others, makeResultsFile({ day: 14 })]) {
        expect(homeDescription(data, results, AFTER, kyushu)).toBe(
          'Sumo rankings (banzuke, 番付) for September 2026: all six divisions in English and Japanese, with rank changes. Next banzuke: Oct 26, 2026. Unofficial.'
        )
      }
    })

    it('leaves the next banzuke out when the schedule has none, or no day for it', () => {
      expect(homeDescription(data, final, AFTER, null)).not.toContain('Next')
      expect(homeDescription(data, final, AFTER, { ...kyushu, banzukeDate: null })).not.toContain(
        'Next'
      )
    })

    it('fits a search result in every month and season, and so does the title', () => {
      for (const month of [1, 3, 5, 7, 9, 11]) {
        const mm = String(month).padStart(2, '0')
        const basho = makeBasho({
          id: bashoIdFor(2026, month)!,
          month,
          startDate: `2026-${mm}-10`,
          endDate: `2026-${mm}-24`,
        })
        const set = { makuuchi: makeBanzuke({ basho }), juryo: makeJuryoBanzuke() }
        const results = makeResultsFile({ bashoId: basho.id, day: 15 })
        expect(homeTitle(set).length, `title, month ${month}`).toBeLessThanOrEqual(60)
        for (const day of ['01', '15', '28']) {
          const now = new Date(`2026-${mm}-${day}T03:00:00Z`)
          const text = homeDescription(set, results, now, { ...kyushu, banzukeDate: '2026-12-28' })
          expect(text.length, `${text}`).toBeLessThanOrEqual(160)
        }
      }
    })
  })

  it('fills the title, social titles, facts and the results preload into the built page', () => {
    const html = injectHome(page, data, makeResultsFile(), DURING, null)
    const title = 'Grand Sumo Banzuke: Sumo Rankings, September 2026 · 大相撲番付'
    expect(html).toContain(`<title>${title}</title>`)
    expect(html).toContain(`<meta property="og:title" content="${title}" />`)
    expect(html).toContain(`<meta name="twitter:title" content="${title}" />`)
    expect(html).toContain('<link rel="preload" as="fetch" href="/results/637.json" crossorigin />')
    expect(html).not.toContain(FACTS_MARKER)
    expect(injectHome(page, data, null)).not.toContain('results/')
    // The description, in all three places it is repeated
    const description = homeDescription(data, makeResultsFile(), DURING, null)
    expect(html).toContain(`<meta name="description" content="${description}" />`)
    expect(html).toContain(`<meta property="og:description" content="${description}" />`)
    expect(html).toContain(`<meta name="twitter:description" content="${description}" />`)
    expect(html).not.toContain('content="static"')
  })
})
