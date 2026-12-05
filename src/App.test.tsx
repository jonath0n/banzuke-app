import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  makeArchiveIndex,
  makeArchivedBanzuke,
  makeRawLowerSnapshot,
  makeRawSnapshot,
  makeRecord,
  makeResultsFile,
  makeStablesFile,
} from './test/fixtures'
import { resetArchiveCache } from './hooks/useArchive'
import { resetLowerCache } from './hooks/useLowerBanzuke'
import { resetResultsCache } from './hooks/useResults'
import { resetStablesCache } from './hooks/useStables'
import App from './App'

// The schedule is hand-kept and moves on with the calendar; the fixtures stay in September
// 2026, so the tournament after any sheet is pinned here.
vi.mock('./data/schedule', () => ({
  nextBasho: (id: number) => ({
    id: id + 1,
    startDate: '2026-11-08',
    endDate: '2026-11-22',
    banzukeDate: '2026-10-26',
  }),
}))

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: vi.fn().mockResolvedValue(body) } as unknown as Response
}

const recordOf10 = { wins: 10, losses: 2, absences: 0, bouts: [] }

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    resetArchiveCache()
    resetLowerCache()
    resetResultsCache()
    resetStablesCache()
    // From 2026-09-12 the fixture basho (637: 2026-09-13…27) is in season for
    // every un-faked test, which makes the shared stub's Hoshoryu ambiguous
    // with the Bouts card's fighter button of the same name. Pin the clock
    // before day 1 so results stay off unless a test opts in with its own
    // vi.setSystemTime.
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-09-04T12:00:00+09:00'))
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) =>
        Promise.resolve(
          String(url).includes('latest-lower.json')
            ? jsonResponse(makeRawLowerSnapshot())
            : String(url).includes('banzuke/index.json')
              ? jsonResponse(makeArchiveIndex())
              : String(url).includes('banzuke/636.json')
                ? jsonResponse(makeArchivedBanzuke())
                : String(url).includes('rikishi-profiles')
                  ? jsonResponse({ version: 1, fetchedAt: '2026-09-04T00:00:00Z', profiles: {} })
                  : String(url).includes('stables.json')
                    ? jsonResponse(makeStablesFile())
                    : String(url).includes('results/637.json')
                      ? jsonResponse(
                          makeResultsFile({
                            records: { '1000': makeRecord(), '1001': recordOf10 },
                            torikumi: {
                              '12': [
                                {
                                  division: 'makuuchi',
                                  matchNo: 1,
                                  east: { id: 1000, shikona: { en: 'Hoshoryu', jp: '豊昇龍' } },
                                  west: { id: 1001, shikona: { en: 'Onosato', jp: '大の里' } },
                                  winnerId: 1001,
                                  kimarite: 'yorikiri',
                                },
                              ],
                            },
                          })
                        )
                      : jsonResponse(makeRawSnapshot())
        )
      )
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    window.history.replaceState(null, '', '/')
    vi.useRealTimers()
  })

  it('renders the banzuke and sets the document title', async () => {
    render(<App />)
    expect(await screen.findByRole('button', { name: /Hoshoryu, East/ })).toBeInTheDocument()
    await waitFor(() =>
      expect(document.title).toBe('Grand Sumo Banzuke · September 2026 (Aki) Rankings · 大相撲番付')
    )
  })

  it('keeps the screen-reader announcements outside <main>', () => {
    render(<App />)
    // One painted child in <main> before the sheet is drawn, even a hidden one, makes the
    // first draw count as a layout shift of the whole of it.
    const live = document.querySelector('[role="status"].visually-hidden')
    expect(live).not.toBeNull()
    expect(screen.getByRole('main')).not.toContainElement(live as HTMLElement)
  })

  it('loads behind a skeleton of the list when the banzuke is slow', async () => {
    const fetchDefault = vi.mocked(fetch).getMockImplementation()!
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => (release = resolve))
    vi.mocked(fetch).mockImplementation((url, init) =>
      String(url).includes('latest-banzuke.json')
        ? gate.then(() => fetchDefault(url, init))
        : fetchDefault(url, init)
    )
    render(<App />)
    // A quick load draws once: no skeleton, no footer, nothing to push down.
    expect(screen.queryByRole('status', { busy: true })).toBeNull()
    expect(screen.queryByRole('contentinfo')).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(screen.getByRole('status', { busy: true })).toHaveTextContent('Loading the banzuke')
    release()
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('still opens links made when there was a Sheet and a guide', async () => {
    window.history.replaceState(null, '', '/?view=list&guide=1')
    render(<App />)
    expect(await screen.findByRole('button', { name: /Hoshoryu, East/ })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Layout' })).toBeNull()
  })

  it('marks a kadoban Ozeki from the previous banzuke and its results', async () => {
    const stub = fetch as unknown as Mock<(url: RequestInfo | URL) => Promise<Response>>
    const fallback = stub.getMockImplementation()!
    stub.mockImplementation((url) => {
      if (String(url).includes('banzuke/636.json')) {
        return Promise.resolve(
          jsonResponse(
            makeArchivedBanzuke({
              rikishi: [
                { ...makeArchivedBanzuke().rikishi[0], id: 1002, rankCode: 200 },
                { ...makeArchivedBanzuke().rikishi[0], id: 1003, rankCode: 200 },
              ],
            })
          )
        )
      }
      if (String(url).includes('results/636.json')) {
        return Promise.resolve(
          jsonResponse(
            makeResultsFile({
              bashoId: 636,
              day: 15,
              records: {
                '1002': { wins: 7, losses: 8, absences: 0, bouts: [] },
                '1003': { wins: 9, losses: 6, absences: 0, bouts: [] },
              },
              torikumi: {},
            })
          )
        )
      }
      return fallback(url)
    })
    render(<App />)
    const kirishima = await screen.findByRole('button', { name: /Kirishima, East/ })
    // (The fixture's rank names are all Maegashira; the code, not the name, decides.)
    await waitFor(() => expect(kirishima).toHaveAccessibleName(/Kirishima, East\. .*Kadoban\./))
    expect(screen.getByRole('button', { name: /Kotozakura, West/ })).not.toHaveAccessibleName(
      /Kadoban/
    )
    expect(within(kirishima).getByText('Kadoban')).toBeInTheDocument()
  })

  it('shows an archived tournament from ?basho=, with a way back to the live sheet', async () => {
    window.history.replaceState(null, '', '/?basho=636')
    render(<App />)
    // The archived July rows, not the live September ones
    expect(await screen.findByRole('button', { name: /Wakatakakage, East/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Kirishima/ })).toBeNull()
    expect(screen.getByText('July Grand Sumo Tournament 2026')).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Earlier tournaments' })
    expect(nav).toHaveTextContent('Archived banzuke: Jul 2026 (Nagoya)')
    await userEvent.setup().click(screen.getAllByRole('link', { name: 'Current banzuke' })[0])
    expect(await screen.findByRole('button', { name: /Hoshoryu, East/ })).toBeInTheDocument()
    expect(window.location.search).toBe('')
  })

  it('names the next tournament under a finished live sheet, never under an archived one', async () => {
    vi.setSystemTime(new Date('2026-10-05T00:00:00Z'))
    const { unmount } = render(<App />)
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    expect(screen.getByText(/^Next: November tournament \(Kyushu\)/)).toBeInTheDocument()
    unmount()
    // July's sheet is history: what follows it is not news
    window.history.replaceState(null, '', '/?basho=636')
    render(<App />)
    await screen.findByRole('button', { name: /Wakatakakage, East/ })
    expect(screen.queryByText(/^Next:/)).toBeNull()
  })

  it('links the live sheet back to the tournament before it, not to itself', async () => {
    // The real index ends at the live tournament (archive-files.test.ts insists on it).
    const archived = makeArchiveIndex().basho[1]
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) =>
        Promise.resolve(
          String(url).includes('banzuke/index.json')
            ? jsonResponse(
                makeArchiveIndex({
                  basho: [
                    archived,
                    {
                      ...archived,
                      bashoId: 637,
                      month: 9,
                      startDate: '2026-09-13',
                      file: '637.json',
                    },
                  ],
                })
              )
            : String(url).includes('rikishi-profiles')
              ? jsonResponse({ version: 1, fetchedAt: '2026-09-04T00:00:00Z', profiles: {} })
              : jsonResponse(makeRawSnapshot())
        )
      )
    )
    render(<App />)
    const link = await screen.findByRole('link', { name: /^Previous tournament/ })
    expect(link).toHaveAccessibleName('Previous tournament: Jul 2026 (Nagoya)')
    expect(link).toHaveAttribute('href', '/?basho=636')
  })

  it('ignores a ?basho= the archive does not know', async () => {
    window.history.replaceState(null, '', '/?basho=600')
    render(<App />)
    expect(await screen.findByRole('button', { name: /Hoshoryu, East/ })).toBeInTheDocument()
    await waitFor(() => expect(window.location.search).toBe(''))
  })

  it('opens a wrestler from the URL and closes without leaving the deep link', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/?rikishi=1001')
    render(<App />)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName('Onosato')
    await user.click(screen.getByRole('button', { name: 'Close wrestler details' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(window.location.search).toBe('')
  })

  it('clears a deep link to a wrestler who is not on this banzuke', async () => {
    window.history.replaceState(null, '', '/?rikishi=424242')
    render(<App />)
    await screen.findByRole('button', { name: /Onosato, West/ })
    await waitFor(() => expect(window.location.search).toBe(''))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('names the tab after the open dialog, then after the tournament again', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /Hoshoryu, East/ }))
    await waitFor(() => expect(document.title).toBe('Hoshoryu · Grand Sumo Banzuke'))
    await user.click(screen.getByRole('button', { name: 'Tatsunami stable' }))
    await waitFor(() => expect(document.title).toBe('Tatsunami stable · Grand Sumo Banzuke'))
    // Closing the stable walks Back to the wrestler; closing the wrestler leaves the chain.
    await user.click(await screen.findByRole('button', { name: 'Close stable details' }))
    await waitFor(() => expect(document.title).toBe('Hoshoryu · Grand Sumo Banzuke'))
    await user.click(screen.getByRole('button', { name: 'Close wrestler details' }))
    await waitFor(() =>
      expect(document.title).toBe('Grand Sumo Banzuke · September 2026 (Aki) Rankings · 大相撲番付')
    )
  })

  it('selecting a wrestler writes the deep link', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /Onosato, West/ }))
    expect(window.location.search).toBe('?rikishi=1001')
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Onosato')
  })

  it('mounts a dialog on its first open and keeps it for the close transition', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('button', { name: /Onosato, West/ })
    // Neither dialog element exists yet: their chunks are not fetched with the page.
    expect(document.querySelector('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Onosato, West/ }))
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Onosato')
    await user.click(screen.getByRole('button', { name: 'Close wrestler details' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.querySelector('dialog')).not.toBeNull()
  })

  it('filters from ?q= and keeps the URL in step with the search box', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/?q=ozeki')
    render(<App />)
    await screen.findByRole('searchbox')
    expect(within(screen.getByRole('search')).getByRole('status')).toHaveTextContent(
      '2 of 24 wrestlers'
    )
    expect(screen.queryByRole('button', { name: /Hoshoryu/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(window.location.search).toBe('')
    expect(await screen.findByRole('button', { name: /Hoshoryu/ })).toBeInTheDocument()
  })

  it('keeps the partner of a match in view and counts matches per division', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByRole('searchbox'), 'onosato')
    // Onosato (West Yokozuna) matches; Hoshoryu stays as the dimmed East partner
    expect(screen.getByRole('button', { name: /Onosato, West/ })).not.toHaveAttribute('data-dimmed')
    expect(screen.getByRole('button', { name: /Hoshoryu, East/ })).toHaveAttribute('data-dimmed')
    expect(screen.queryByRole('button', { name: /Kirishima/ })).toBeNull()
    expect(screen.getByRole('tab', { name: /Makuuchi/ })).toHaveTextContent('1/24')
    expect(screen.getByRole('tab', { name: /Juryo/ })).toHaveTextContent('0/28')
  })

  it('points to the other division when only it has matches', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByRole('searchbox'), 'dewanoryu')
    await user.click(screen.getByRole('button', { name: 'Show 1 in Juryo' }))
    expect(window.location.search).toBe('?q=dewanoryu&div=juryo')
    expect(await screen.findByRole('button', { name: /Dewanoryu, East/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Juryo/ })).toHaveAttribute('aria-selected', 'true')
    // The button went with the empty state: focus is on the tab it switched to (2.4.3)
    await waitFor(() => expect(screen.getByRole('tab', { name: /Juryo/ })).toHaveFocus())
  })

  it('shows a helpful empty state for a search with no matches', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await screen.findByRole('searchbox'), 'zzzz')
    expect(screen.getByText(/Nothing on the sheet for/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all wrestlers' }))
    expect(await screen.findByRole('button', { name: /Hoshoryu/ })).toBeInTheDocument()
    // The button went with the empty state: focus is back in the search field (2.4.3)
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveFocus())
  })

  it('toggles language with the L key and writes ?lang', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('searchbox')
    await user.keyboard('l')
    expect(await screen.findByRole('button', { name: /豊昇龍/ })).toBeInTheDocument()
    expect(new URLSearchParams(window.location.search).get('lang')).toBe('jp')
    expect(document.documentElement.lang).toBe('ja')
  })

  it('offers division tabs and switches to Juryo through the URL', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    expect(screen.getByRole('tab', { name: /Makuuchi/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: /Juryo/ }))
    expect(window.location.search).toBe('?div=juryo')
    expect(await screen.findByRole('button', { name: /Dewanoryu, East/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Hoshoryu/ })).toBeNull()
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName(/Juryo/)
    await user.click(screen.getByRole('tab', { name: /Makuuchi/ }))
    expect(window.location.search).toBe('')
  })

  it('opens Juryo from ?div= and a Juryo wrestler from ?rikishi=', async () => {
    window.history.replaceState(null, '', '/?div=juryo&rikishi=2001')
    render(<App />)
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Kyokukaiyu')
    expect(screen.getByRole('tab', { name: /Juryo/ })).toHaveAttribute('aria-selected', 'true')
  })

  it('has Changes on by default before day 1, and ?diff=0 turns it off', async () => {
    // The default clock is 2026-09-04: the banzuke is out, day 1 is nine days away.
    const user = userEvent.setup()
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /Changes.*since July 2026/ })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    // Hoshoryu (id 1000 in the raw fixture) is not in the archive fixture → new.
    expect(
      await screen.findByRole('button', { name: /Hoshoryu, East.*New to the sheet/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: /Left Makuuchi since July 2026/ })
    ).toBeInTheDocument()
    await user.click(toggle)
    expect(window.location.search).toBe('?diff=0')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /Hoshoryu, East/ })).not.toHaveAccessibleName(
      /New to the sheet/
    )
  })

  it('has Changes off by default during the tournament, and ?diff=1 turns it on', async () => {
    vi.setSystemTime(new Date('2026-09-24T12:00:00+09:00'))
    const user = userEvent.setup()
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /Changes.*since July 2026/ })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(window.location.search).toBe('?diff=1')
    expect(
      await screen.findByRole('button', { name: /Hoshoryu, East.*New to the sheet/ })
    ).toBeInTheDocument()
  })

  it('names the previous tournament with its year in Japanese when the year differs', async () => {
    window.history.replaceState(null, '', '/?lang=jp')
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) =>
        Promise.resolve(
          String(url).includes('banzuke/index.json')
            ? jsonResponse(
                makeArchiveIndex({
                  basho: [
                    {
                      bashoId: 632,
                      year: 2025,
                      month: 11,
                      startDate: '2025-11-09',
                      file: '632.json',
                      source: 'sumo-api',
                      divisions: ['makuuchi', 'juryo'],
                    },
                    {
                      bashoId: 637,
                      year: 2026,
                      month: 9,
                      startDate: '2026-09-13',
                      file: '637.json',
                      source: 'sumo-api',
                      divisions: ['makuuchi', 'juryo'],
                    },
                  ],
                })
              )
            : jsonResponse(makeRawSnapshot())
        )
      )
    )
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /変動/ })
    expect(toggle).toHaveAttribute('title', '令和七年十一月場所からの変動')
  })

  it('names the previous tournament without a year in Japanese when the year is the same', async () => {
    window.history.replaceState(null, '', '/?lang=jp')
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /変動/ })
    expect(toggle).toHaveAttribute('title', '七月場所からの変動')
  })

  it('hides the toggle when there is no archive', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) =>
        Promise.resolve(
          String(url).includes('banzuke/')
            ? ({ ok: false, status: 404 } as Response)
            : String(url).includes('rikishi-profiles')
              ? jsonResponse({ version: 1, fetchedAt: '2026-09-04T00:00:00Z', profiles: {} })
              : jsonResponse(makeRawSnapshot())
        )
      )
    )
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    render(<App />)
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    expect(screen.queryByRole('button', { name: /Changes/ })).toBeNull()
  })

  it('shows results by default during the tournament and hides them with ?results=0', async () => {
    vi.setSystemTime(new Date('2026-09-24T12:00:00+09:00'))
    const user = userEvent.setup()
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /Results.*through day 12/ })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(
      await screen.findByRole('button', { name: /Onosato, West.*10 wins, 2 losses/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Day 12' })).toBeInTheDocument()
    await user.click(toggle)
    expect(window.location.search).toBe('?results=0')
    expect(screen.queryByRole('region', { name: 'Day 12' })).toBeNull()
    expect(screen.getByRole('button', { name: /Onosato, West/ })).not.toHaveAccessibleName(/wins/)
  })

  it('in season, draws the sheet once, with its results, not before them', async () => {
    vi.setSystemTime(new Date('2026-09-24T12:00:00+09:00'))
    const fetchDefault = vi.mocked(fetch).getMockImplementation()!
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => (release = resolve))
    vi.mocked(fetch).mockImplementation((url, init) =>
      String(url).includes('results/637.json')
        ? gate.then(() => fetchDefault(url, init))
        : fetchDefault(url, init)
    )
    render(<App />)
    // The banzuke is here, the results are not: no half-drawn sheet yet.
    await waitFor(() => expect(document.title).toMatch(/September 2026/))
    expect(screen.queryByRole('button', { name: /Onosato, West/ })).toBeNull()
    release()
    expect(
      await screen.findByRole('button', { name: /Onosato, West.*10 wins, 2 losses/ })
    ).toBeInTheDocument()
  })

  it('keeps the page in place while another tournament loads after the first draw', async () => {
    const fetchDefault = vi.mocked(fetch).getMockImplementation()!
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => (release = resolve))
    vi.mocked(fetch).mockImplementation((url, init) =>
      String(url).includes('banzuke/636.json')
        ? gate.then(() => fetchDefault(url, init))
        : fetchDefault(url, init)
    )
    const user = userEvent.setup()
    render(<App />)
    const previous = await screen.findByRole('link', { name: /^Previous tournament/ })
    await user.click(previous)
    // The archive file is on its way: the skeleton at once, as before, and the footer stays.
    expect(screen.getByRole('status', { busy: true })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    release()
    expect(await screen.findByRole('button', { name: /Wakatakakage, East/ })).toBeInTheDocument()
  })

  it('in season, draws the sheet anyway when the results are slow', async () => {
    vi.setSystemTime(new Date('2026-09-24T12:00:00+09:00'))
    const fetchDefault = vi.mocked(fetch).getMockImplementation()!
    vi.mocked(fetch).mockImplementation((url, init) =>
      String(url).includes('results/637.json')
        ? new Promise<Response>(() => undefined)
        : fetchDefault(url, init)
    )
    render(<App />)
    await waitFor(() => expect(document.title).toMatch(/September 2026/))
    expect(screen.queryByRole('button', { name: /Onosato, West/ })).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(await screen.findByRole('button', { name: /Onosato, West/ })).toBeInTheDocument()
  })

  it('shows only the card before day 1, with no 0–0 under every name', async () => {
    // The eve of day 1: the day-1 card is out, every record is empty.
    vi.setSystemTime(new Date('2026-09-12T20:00:00+09:00'))
    const empty = { wins: 0, losses: 0, absences: 0, bouts: [] }
    const stub = fetch as unknown as Mock<(url: RequestInfo | URL) => Promise<Response>>
    const fallback = stub.getMockImplementation()!
    stub.mockImplementation((url) =>
      String(url).includes('results/637.json')
        ? Promise.resolve(
            jsonResponse(
              makeResultsFile({
                day: 0,
                records: { '1000': empty, '1001': empty },
                torikumi: {
                  '1': [
                    {
                      division: 'makuuchi',
                      matchNo: 1,
                      east: { id: 1000, shikona: { en: 'Hoshoryu', jp: '豊昇龍' } },
                      west: { id: 1001, shikona: { en: 'Onosato', jp: '大の里' } },
                      winnerId: null,
                      kimarite: '',
                    },
                  ],
                },
                yusho: {},
              })
            )
          )
        : fallback(url)
    )
    render(<App />)
    const toggle = await screen.findByRole('button', { name: /Results.*The day 1 card/ })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Day 1 · Shonichi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Onosato, West/ })).not.toHaveAccessibleName(/wins/)
    expect(screen.queryByText('0–0')).toBeNull()
  })

  it('offers no results toggle out of season or when the file is missing', async () => {
    render(<App />)
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    expect(screen.queryByRole('button', { name: /Results/ })).toBeNull()
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('results/'))
  })

  it('walks the banzuke from the dialog without growing the history', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /Hoshoryu, East/ }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName('Hoshoryu')
    const depth = window.history.length
    await user.click(screen.getByRole('button', { name: 'Next: Onosato' }))
    await waitFor(() => expect(dialog).toHaveAccessibleName('Onosato'))
    expect(window.location.search).toBe('?rikishi=1001')
    expect(window.history.length).toBe(depth)
    expect(window.history.state?.urlParam).toBe('rikishi')
    expect(screen.queryByRole('button', { name: /Previous: Hoshoryu/ })).toBeInTheDocument()
  })

  /** Simulates the Back button landing on `path`. */
  function goBack(path: string) {
    window.history.replaceState(null, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  it('walks wrestler → stable → member, each step one history entry deeper', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(await screen.findByRole('button', { name: /Hoshoryu, East/ }))
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Hoshoryu')
    const depth = window.history.length

    await user.click(screen.getByRole('button', { name: 'Tatsunami stable' }))
    const stableDialog = await screen.findByRole('dialog')
    expect(stableDialog).toHaveAccessibleName('Tatsunami')
    expect(window.location.search).toBe('?heya=1')
    expect(window.history.length).toBe(depth + 1)
    expect(window.history.state?.urlParam).toBe('heya')
    // The master line arrives from the stables file
    expect(
      await screen.findByText('Stablemaster Tatsunami Taiji, former Komusubi Asahiyutaka')
    ).toBeInTheDocument()

    // The member row inside the dialog, not Onosato's row on the list behind it
    await user.click(within(stableDialog).getByRole('button', { name: /^Onosato, West\./ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Onosato'))
    expect(window.location.search).toBe('?rikishi=1001')
    expect(window.history.length).toBe(depth + 2)

    goBack('/?heya=1')
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Tatsunami'))
    goBack('/?rikishi=1000')
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAccessibleName('Hoshoryu'))
  })

  it('shows a stable on the banzuke by filling the search, in place of the dialog entry', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/?heya=1')
    render(<App />)
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Tatsunami')
    await user.click(screen.getByRole('button', { name: 'Show on the banzuke' }))
    expect(window.location.search).toBe('?q=Tatsunami')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('searchbox')).toHaveValue('Tatsunami')
    // A deep link has no opener: focus goes to the field now holding the filter (2.4.3)
    expect(screen.getByRole('searchbox')).toHaveFocus()
  })

  it('lets the wrestler win when a URL names both, and drops an unknown stable', async () => {
    window.history.replaceState(null, '', '/?rikishi=1000&heya=1')
    const { unmount } = render(<App />)
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Hoshoryu')
    unmount()

    window.history.replaceState(null, '', '/?heya=999')
    render(<App />)
    await screen.findByRole('button', { name: /Hoshoryu, East/ })
    await waitFor(() => expect(window.location.search).toBe(''))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  describe('the divisions below Juryo', () => {
    const stub = () => fetch as unknown as Mock<(url: RequestInfo | URL) => Promise<Response>>
    const lowerRequests = () =>
      stub().mock.calls.filter(([url]) => String(url).includes('latest-lower.json'))

    it('loads a lower division on demand from ?div= and offers what the file has', async () => {
      window.history.replaceState(null, '', '/?div=makushita')
      render(<App />)
      expect(await screen.findByRole('button', { name: /Inami, East/ })).toBeInTheDocument()
      // The fixture's lower file has Makushita and Jonokuchi; once it is here, those are offered.
      expect(screen.getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual([
        'MakuuchiM',
        'JuryoJ',
        'MakushitaMs',
        'JonokuchiJk',
      ])
      expect(screen.getByRole('tab', { name: /Makushita/ })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      expect(screen.getByRole('tab', { name: /Makushita/ })).toHaveTextContent('100')
      expect(lowerRequests()).toHaveLength(1)
    })

    it('does not fetch the lower file for the first paint', async () => {
      render(<App />)
      await screen.findByRole('button', { name: /Hoshoryu, East/ })
      expect(lowerRequests()).toHaveLength(0)
      // The tabs are offered before the file is here, without counts.
      expect(screen.getAllByRole('tab')).toHaveLength(6)
      expect(screen.getByRole('tab', { name: /Jonidan/ })).toHaveTextContent(/^JonidanJd$/)
      // …but does once the page has been idle a while, so a search is instant.
      await vi.advanceTimersByTimeAsync(3000)
      await waitFor(() => expect(lowerRequests()).toHaveLength(1))
      expect(screen.getByRole('tab', { name: /Jonokuchi/ })).toHaveTextContent('12')
    })

    it('searches into the lower divisions and offers the way there', async () => {
      const user = userEvent.setup()
      render(<App />)
      await user.type(await screen.findByRole('searchbox'), 'inami')
      await user.click(await screen.findByRole('button', { name: 'Show 1 in Makushita' }))
      expect(window.location.search).toBe('?q=inami&div=makushita')
      expect(await screen.findByRole('button', { name: /Inami, East/ })).toBeInTheDocument()
    })

    it('opens a lower wrestler from ?rikishi= once his file has loaded', async () => {
      window.history.replaceState(null, '', '/?rikishi=3001')
      render(<App />)
      const dialog = await screen.findByRole('dialog')
      expect(dialog).toHaveAccessibleName('Izumifuji')
      expect(window.location.search).toBe('?rikishi=3001')
    })

    it('keeps Makuuchi and Juryo when the lower file fails, and says so on a lower tab', async () => {
      const fallback = stub().getMockImplementation()!
      stub().mockImplementation((url) =>
        String(url).includes('latest-lower.json')
          ? Promise.resolve({ ok: false, status: 500 } as Response)
          : fallback(url)
      )
      window.history.replaceState(null, '', '/?div=jonidan')
      render(<App />)
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The divisions below Juryo could not be loaded.'
      )
      const user = userEvent.setup()
      await user.click(screen.getByRole('tab', { name: /Makuuchi/ }))
      expect(await screen.findByRole('button', { name: /Hoshoryu, East/ })).toBeInTheDocument()
    })

    it('hides a lower file for another tournament', async () => {
      const fallback = stub().getMockImplementation()!
      const old = makeRawLowerSnapshot()
      for (const division of Object.values(old.divisions)) {
        division!.payloads.en.basho_id = 636
        division!.payloads.jp.basho_id = 636
      }
      stub().mockImplementation((url) =>
        String(url).includes('latest-lower.json')
          ? Promise.resolve(jsonResponse(old))
          : fallback(url)
      )
      window.history.replaceState(null, '', '/?div=makushita')
      render(<App />)
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The divisions below Juryo could not be loaded.'
      )
      expect(screen.queryByRole('button', { name: /Inami/ })).toBeNull()
    })
  })
})
