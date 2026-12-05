/**
 * What the built index.html says before JavaScript runs. Google renders the app, but Bing often
 * does not and AI search crawlers never do: for them the page is its <head> and its <noscript>.
 * So the build writes the current tournament into both: a dated title, and a plain summary and
 * Makuuchi table that mirror what the app draws. Pure: scripts/build-stubs.ts reads and writes.
 */
import type { ResultsFile } from '../../src/data/results.ts'
import { resultsFileName, scoreLabel } from '../../src/data/results.ts'
import { getVenue } from '../../src/constants/venues.ts'
import { STRINGS } from '../../src/i18n/strings.ts'
import { nextBasho, type ScheduledBasho } from '../../src/data/schedule.ts'
import type { BanzukeSet, Basho, Rikishi } from '../../src/types/banzuke.ts'
import { formatDate, getTournamentStatus } from '../../src/utils/dates.ts'
import { bashoLabel, bashoLabelLong, groupRowsByRank } from '../../src/utils/formatting.ts'
import { nextBashoText } from '../../src/utils/nextBasho.ts'
import { BASE } from './site.ts'
import { escapeHtml } from './stubs.ts'

/** Where the build puts the facts inside index.html's <noscript>. */
export const FACTS_MARKER = '<!-- banzuke-facts -->'

/** The page title the app sets for the live sheet, so the raw HTML and the rendered page agree. */
export function homeTitle(data: BanzukeSet): string {
  return STRINGS.en.homeTitle(bashoLabelLong(data.makuuchi.basho, 'en'))
}

const TOTAL_DAYS = 15

/** "November 2026": how a search names a tournament. */
function monthYear(basho: Basho): string {
  const month = new Date(Date.UTC(basho.year, basho.month - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  })
  return `${month} ${basho.year}`
}

/** "26 October 2026" from a YYYY-MM-DD date or a JST timestamp that starts with one. */
function longDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  const name = new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  })
  return `${day} ${name} ${year}`
}

/** This tournament's results, and whether its last day is in them. */
function resultsOf(basho: Basho, results: ResultsFile | null) {
  const live = results && results.bashoId === basho.id ? results : null
  return { live, final: live !== null && live.day >= TOTAL_DAYS }
}

/**
 * The description a search result prints under the title. It changes with the season, because
 * what a reader wants does: when it starts, that results are coming in, or that they are final
 * and when the next banzuke is out. Kept under 160 characters for every month (home.test.ts).
 */
export function homeDescription(
  data: BanzukeSet,
  results: ResultsFile | null,
  now: Date,
  next: ScheduledBasho | null = nextBasho(data.makuuchi.basho.id)
): string {
  const basho = data.makuuchi.basho
  const open = `Sumo banzuke (番付) for ${monthYear(basho)}:`
  const status = getTournamentStatus(basho, now)
  if (status.kind === 'upcoming') {
    return `${open} every rank in all six divisions, in English and Japanese. The tournament starts ${formatDate(basho.startDate, 'en')}. Unofficial.`
  }
  const all = `${open} all six divisions in English and Japanese,`
  if (status.kind === 'live') return `${all} with daily results and rank changes. Unofficial.`
  const { final } = resultsOf(basho, results)
  const after =
    status.kind === 'finished' && next?.banzukeDate
      ? ` Next banzuke: ${formatDate(next.banzukeDate, 'en')}.`
      : ''
  return `${all} with ${final ? 'final results' : 'rank changes'}.${after} Unofficial.`
}

/** "8–22 November 2026" from two YYYY-MM-DD dates (already JST calendar days). */
function dateRange(start: string, end: string): string {
  const month = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })
  const [sy, , sd] = start.split('-').map(Number)
  const [ey, , ed] = end.split('-').map(Number)
  if (month(start) === month(end) && sy === ey) return `${sd}–${ed} ${month(end)} ${ey}`
  return `${sd} ${month(start)} – ${ed} ${month(end)} ${ey}`
}

function nameOf(r: Rikishi): string {
  return `${escapeHtml(r.shikona.en)} <span lang="ja">${escapeHtml(r.shikona.jp)}</span>`
}

/**
 * The tournament in sentences and a table: name, dates and venue; once decided, the yusho and
 * the special prizes; then every Makuuchi rank, East and West, with the record so far.
 */
export function renderNoscriptFacts(
  data: BanzukeSet,
  results: ResultsFile | null,
  now: Date = new Date(),
  next: ScheduledBasho | null = nextBasho(data.makuuchi.basho.id)
): string {
  const basho = data.makuuchi.basho
  const venue = getVenue(basho.month)
  const { live, final } = resultsOf(basho, results)
  const finished = getTournamentStatus(basho, now).kind === 'finished'
  const everyone = new Map(
    Object.values(data)
      .flatMap((b) => b?.rikishi ?? [])
      .map((r) => [r.id, r])
  )
  const record = (r: Rikishi) => {
    const rec = live?.records[String(r.id)]
    return rec ? ` (${scoreLabel(rec, 'en')})` : ''
  }
  const lines: string[] = []
  lines.push(
    `<h2>${escapeHtml(basho.name.en)} ${basho.year} <span lang="ja">${escapeHtml(
      bashoLabel(basho, 'jp')
    )}</span></h2>`
  )
  lines.push(
    `<p>${dateRange(basho.startDate, basho.endDate)}${
      venue ? `, ${escapeHtml(venue.en)}` : ''
    }.${basho.announcedAt ? ` Banzuke announced ${longDate(basho.announcedAt)}.` : ''}${
      !live || live.day <= 0
        ? ''
        : final
          ? ` Final results (day ${TOTAL_DAYS} of ${TOTAL_DAYS}).`
          : ` Results through day ${live.day} of ${TOTAL_DAYS}.`
    }</p>`
  )
  const champions: string[] = []
  for (const division of ['makuuchi', 'juryo'] as const) {
    const id = live?.yusho[division]
    const r = id ? everyone.get(id) : undefined
    if (!r) continue
    champions.push(
      // Each line names its tournament: a reader that lifts one sentence keeps the context
      `${STRINGS.en.division[division]} yusho, ${monthYear(basho)}: ${escapeHtml(r.rankName.en)} ${nameOf(r)}${record(r)}${
        live?.playoff?.[division]?.length ? ', after a playoff' : ''
      }.`
    )
  }
  if (champions.length) lines.push(`<p>${champions.join(' ')}</p>`)
  const prizes = (live?.sansho ?? [])
    .map((s) => {
      const r = everyone.get(s.rikishiId)
      return r ? `${STRINGS.en.sansho[s.kind]} Prize: ${nameOf(r)}` : null
    })
    .filter((s): s is string => s !== null)
  if (prizes.length) lines.push(`<p>Special prizes (sansho): ${prizes.join('; ')}.</p>`)
  // Between tournaments, what the Hero says under the headline: what is next, and when
  if (finished && next) {
    const say = (language: 'en' | 'jp') => {
      const text = nextBashoText(next, language)
      const gap = language === 'jp' ? '' : ' '
      return escapeHtml(`${text.tournament}${text.banzuke ? `${gap}${text.banzuke}` : ''}`)
    }
    lines.push(`<p>${say('en')} <span lang="ja">${say('jp')}</span></p>`)
  }

  // The top of the sheet as a sentence too: some text extractors drop tables.
  const groups = groupRowsByRank(data.makuuchi.rikishi)
  const sanyaku = (['yokozuna', 'ozeki', 'sekiwake', 'komusubi'] as const)
    .map((level) => {
      const names = groups
        .filter((g) => g.rankLevel === level)
        .flatMap((g) => [g.east, g.west])
        .filter((r): r is Rikishi => r !== null)
        .map((r) => `${escapeHtml(r.shikona.en)}${record(r)}`)
      if (names.length === 0) return null
      const rank = data.makuuchi.rikishi.find((r) => r.rankLevel === level)?.rankName.en ?? level
      return `${escapeHtml(rank)}: ${names.join(', ')}`
    })
    .filter((s): s is string => s !== null)
  if (sanyaku.length) lines.push(`<p>Top of the banzuke. ${sanyaku.join('. ')}.</p>`)

  const rows = groups.map((g) => {
    const rank = (g.east ?? g.west)?.rankName ?? g.name
    const cell = (r: Rikishi | null) => (r ? `${nameOf(r)}${record(r)}` : '')
    return `<tr><td>${cell(g.east)}</td><th scope="row">${escapeHtml(rank.en)} <span lang="ja">${escapeHtml(
      rank.jp
    )}</span></th><td>${cell(g.west)}</td></tr>`
  })
  lines.push(
    `<table><caption>Makuuchi banzuke, ${escapeHtml(
      bashoLabel(basho, 'en')
    )}</caption><thead><tr><th scope="col">East</th><th scope="col">Rank</th><th scope="col">West</th></tr></thead><tbody>${rows.join(
      ''
    )}</tbody></table>`
  )
  // The guide the footer shows, for readers that never run the app.
  for (const language of ['en', 'jp'] as const) {
    const lang = language === 'jp' ? 'ja' : 'en'
    lines.push(`<h2 lang="${lang}">${escapeHtml(STRINGS[language].guideHeading)}</h2>`)
    for (const paragraph of STRINGS[language].guide) {
      lines.push(`<p lang="${lang}">${escapeHtml(paragraph)}</p>`)
    }
  }
  return lines.join('\n      ')
}

/**
 * The built index.html with the dated title and the season's description (and their og/twitter
 * copies) and the facts filled in,
 * and, while the tournament has a results file, a preload for it beside the banzuke's: the app
 * waits for it before the first draw (App.tsx, FIRST_DRAW_WAIT_MS), so it should not start late.
 */
export function injectHome(
  html: string,
  data: BanzukeSet,
  results: ResultsFile | null,
  now: Date = new Date(),
  next: ScheduledBasho | null = nextBasho(data.makuuchi.basho.id)
): string {
  const title = escapeHtml(homeTitle(data))
  const description = escapeHtml(homeDescription(data, results, now, next))
  const content = (_: string, a: string, b: string) => `${a}${description}${b}`
  const href =
    results && results.bashoId === data.makuuchi.basho.id
      ? `${BASE}results/${resultsFileName(results.bashoId)}`
      : null
  const preload = href ? `\n    <link rel="preload" as="fetch" href="${href}" crossorigin />` : ''
  return html
    .replace(
      /<link rel="preload" as="fetch" href="[^"]*latest-banzuke\.json" crossorigin \/>/,
      (link) => (href && html.includes(href) ? link : `${link}${preload}`)
    )
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(
      /(<meta\s+property="og:title"\s+content=")[^"]*(")/,
      (_, a: string, b: string) => `${a}${title}${b}`
    )
    .replace(
      /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/,
      (_, a: string, b: string) => `${a}${title}${b}`
    )
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, content)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, content)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, content)
    .replace(FACTS_MARKER, renderNoscriptFacts(data, results, now, next))
}
