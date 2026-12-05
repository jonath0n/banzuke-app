import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider } from '../../contexts/LanguageContext'
import type { ScheduledBasho } from '../../data/schedule'
import { makeBanzuke, makeJuryoBanzuke, makeResultsFile } from '../../test/fixtures'
import { Hero } from './Hero'

/** The tournament after the fixture's September one, as the schedule would hold it. */
const kyushu: ScheduledBasho = {
  id: 638,
  startDate: '2026-11-08',
  endDate: '2026-11-22',
  banzukeDate: '2026-10-26',
}

function renderHero(
  now: string,
  lang: 'en' | 'jp' = 'en',
  resultsFetchedAt?: string,
  next: ScheduledBasho | null = null
) {
  vi.setSystemTime(new Date(now))
  window.history.replaceState({}, '', `/?lang=${lang}`)
  return render(
    <LanguageProvider>
      <Hero
        data={makeBanzuke({ fetchedAt: new Date(now).toISOString() })}
        resultsFetchedAt={resultsFetchedAt}
        next={next}
      />
    </LanguageProvider>
  )
}

describe('Hero', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
    window.history.replaceState({}, '', '/')
  })

  it('renders the title, the tournament deck and JST dates', () => {
    renderHero('2026-09-01T12:00:00Z')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Grand Sumo Banzuke')
    // The tournament heads the page under the wordmark, with its year: the dated searches land here
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'September Grand Sumo Tournament 2026 (Aki)'
    )
    expect(screen.getByText(/Ryogoku Kokugikan, Tokyo/)).toBeInTheDocument()
    expect(screen.getByText(/Sep 13\s*[–-]\s*27, 2026/)).toBeInTheDocument()
    expect(
      screen.getByText(/Banzuke announced Aug 31, 2026,? 6:00\sAM JST · Banzuke from sumo.or.jp/)
    ).toBeInTheDocument()
  })

  it('shows a countdown before the tournament', () => {
    renderHero('2026-09-01T12:00:00Z')
    expect(screen.getByText('Starts in 12 days')).toBeInTheDocument()
  })

  it('computes the day number during the tournament', () => {
    renderHero('2026-09-20T03:00:00Z')
    expect(screen.getByText('Day 8')).toBeInTheDocument()
  })

  it('marks a finished tournament as completed', () => {
    renderHero('2026-10-05T00:00:00Z')
    expect(screen.getByText('Completed')).toBeInTheDocument()
  })

  it('switches names and dates to Japanese', () => {
    renderHero('2026-09-01T12:00:00Z', 'jp')
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('令和八年九月場所')
    expect(screen.getByText(/両国国技館（東京）/)).toBeInTheDocument()
    expect(screen.getByText(/2026年9月13日/)).toBeInTheDocument()
    expect(screen.getByText('初日まであと12日')).toBeInTheDocument()
    expect(screen.getByText(/番付発表 2026年8月31日/)).toBeInTheDocument()
  })

  it('reports the results freshness in season in place of the snapshot stamp', () => {
    renderHero('2026-09-20T03:00:00Z', 'en', '2026-09-20T01:00:00Z')
    expect(
      screen.getByText(/Banzuke from sumo.or.jp, results via sumo-api.com, updated 2 hours ago/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/checked/)).toBeNull()
  })

  it('reports the results freshness in Japanese', () => {
    renderHero('2026-09-20T03:00:00Z', 'jp', '2026-09-20T01:00:00Z')
    expect(screen.getByText(/星取：sumo-api.com（2\s?時間前に更新）/)).toBeInTheDocument()
  })

  it('opens by saying what a banzuke is, with a way down to the guide', () => {
    renderHero('2026-09-01T12:00:00Z')
    const standfirst = screen.getByText(/^The banzuke \(/).closest('p')!
    expect(standfirst).toHaveTextContent(
      /^The banzuke \(番付\) is the official sumo ranking sheet, published by the Japan Sumo Association before each grand sumo tournament\./
    )
    expect(standfirst.querySelector('[lang="ja"]')).toHaveTextContent('番付')
    expect(screen.getByRole('link', { name: 'How to read it' })).toHaveAttribute(
      'href',
      '#guide-heading'
    )
  })

  it('opens the same way in Japanese', () => {
    renderHero('2026-09-01T12:00:00Z', 'jp')
    expect(
      screen.getByText(/^番付は、日本相撲協会が本場所ごとに発表する力士の順位表です。/)
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '番付の見方' })).toBeInTheDocument()
  })

  it('names the next tournament once this one is over', () => {
    renderHero('2026-10-05T00:00:00Z', 'en', undefined, kyushu)
    // The count is its own element (semibold); the line reads as one sentence run
    expect(screen.getByText('In 21 days.').parentElement).toHaveTextContent(
      /^Next: November tournament \(Kyushu\), Fukuoka Kokusai Center, Nov 8\s–\s22, 2026\. Banzuke out Oct 26, 2026\. In 21 days\.$/
    )
  })

  it('names it in Japanese', () => {
    renderHero('2026-10-05T00:00:00Z', 'jp', undefined, kyushu)
    expect(screen.getByText('あと21日です。').parentElement).toHaveTextContent(
      /^次場所：令和八年十一月場所、福岡国際センター、.*番付発表は2026年10月26日。あと21日です。$/
    )
  })

  it('leaves the banzuke day out until the JSA has set it', () => {
    renderHero('2026-10-05T00:00:00Z', 'en', undefined, { ...kyushu, banzukeDate: null })
    expect(screen.getByText(/^Next: November tournament/)).toBeInTheDocument()
    expect(screen.queryByText(/Banzuke out/)).toBeNull()
  })

  it('says nothing of the next tournament while this one is ahead or on, or when none is known', () => {
    renderHero('2026-09-01T12:00:00Z', 'en', undefined, kyushu)
    expect(screen.queryByText(/^Next:/)).toBeNull()
    renderHero('2026-09-20T03:00:00Z', 'en', undefined, kyushu)
    expect(screen.queryByText(/^Next:/)).toBeNull()
    renderHero('2026-10-05T00:00:00Z')
    expect(screen.queryByText(/^Next:/)).toBeNull()
  })

  it('dates the results by the last day once they are final, not by how long ago', () => {
    renderHero('2026-10-05T00:00:00Z', 'en', '2026-09-27T17:00:00Z')
    expect(
      screen.getByText(/Banzuke from sumo.or.jp, results via sumo-api.com, final Sep 27, 2026/)
    ).toBeInTheDocument()
    expect(screen.queryByText(/ago/)).toBeNull()
  })

  it('names the bundled sample data as such', () => {
    vi.setSystemTime(new Date('2026-09-01T12:00:00Z'))
    window.history.replaceState({}, '', '/?lang=en')
    render(
      <LanguageProvider>
        <Hero data={makeBanzuke({ source: 'sample' })} />
      </LanguageProvider>
    )
    expect(screen.getByText(/Bundled sample data/)).toBeInTheDocument()
    expect(screen.queryByText(/checked/)).toBeNull()
  })

  it('titles the page in Japanese when the UI is Japanese', () => {
    renderHero('2026-09-01T12:00:00Z', 'jp')
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent('大相撲 番付表')
    expect(heading).toHaveAttribute('lang', 'ja')
  })

  it('headlines the champion with the record, the prizes and the Juryo yusho once decided', () => {
    vi.setSystemTime(new Date('2026-09-28T12:00:00Z'))
    const banzuke = makeBanzuke()
    const everyone = [...banzuke.rikishi, ...makeJuryoBanzuke().rikishi]
    const rankById = new Map(everyone.map((r) => [r.id, r]))
    const results = makeResultsFile({
      day: 15,
      yusho: { makuuchi: 4227, juryo: 3842 },
      sansho: [
        { kind: 'kanto', rikishiId: 4055 },
        { kind: 'kanto', rikishiId: 3983 },
        { kind: 'gino', rikishiId: 4055 },
      ],
    })
    render(
      <LanguageProvider>
        <Hero data={banzuke} results={results} rankById={rankById} />
      </LanguageProvider>
    )
    expect(screen.getByText(/Yusho: Onosato/)).toHaveTextContent('Yusho: Onosato (10–2)')
    expect(screen.getByText('Fighting Spirit').parentElement).toHaveTextContent(
      'Fighting Spirit Wakatakakage, Dewanoryu'
    )
    expect(screen.getByText('Technique').parentElement).toHaveTextContent('Technique Wakatakakage')
    expect(screen.queryByText('Outstanding Performance')).toBeNull()
    expect(screen.getByText('Juryo yusho: Hoshoryu')).toBeInTheDocument()
  })

  it('headlines a new banzuke, stamped 新番付, from its announcement until day 1', () => {
    const { container } = renderHero('2026-09-01T12:00:00Z')
    expect(screen.getByText('New banzuke, out Aug 31')).toBeInTheDocument()
    const stamp = container.querySelector('[data-stamp="new"]')
    expect(stamp).toHaveTextContent('新番付')
    expect(stamp).toHaveAttribute('lang', 'ja')
    // In English the headline says it; the stamp is the same word in Japanese
    expect(stamp).toHaveAttribute('aria-hidden', 'true')
    expect(stamp).toHaveAttribute('data-press')
  })

  it('reads the stamp as the headline’s first word in Japanese', () => {
    const { container } = renderHero('2026-09-01T12:00:00Z', 'jp')
    const stamp = container.querySelector('[data-stamp="new"]')
    expect(stamp).not.toHaveAttribute('aria-hidden')
    expect(stamp?.parentElement).toHaveTextContent('新番付8月31日発表')
  })

  it('has no new-banzuke headline once the tournament is on or over', () => {
    for (const now of ['2026-09-13T03:00:00Z', '2026-10-05T00:00:00Z']) {
      const { container, unmount } = renderHero(now)
      expect(container.querySelector('[data-stamp="new"]')).toBeNull()
      unmount()
    }
  })

  it('shows no headline while the yusho is open', () => {
    vi.setSystemTime(new Date('2026-09-20T12:00:00Z'))
    render(
      <LanguageProvider>
        <Hero data={makeBanzuke()} results={makeResultsFile()} rankById={new Map()} />
      </LanguageProvider>
    )
    expect(screen.queryByText(/Yusho:/)).toBeNull()
  })

  it('renders a placeholder deck without data', () => {
    render(
      <LanguageProvider>
        <Hero data={null} />
      </LanguageProvider>
    )
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText(/Starts in/)).toBeNull()
  })
})
