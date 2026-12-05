import { bashoYearMonth } from '../data/bashoIds'
import { bashoNickname } from '../data/kanji'
import type { ScheduledBasho } from '../data/schedule'
import { getVenue } from '../constants/venues'
import { STRINGS } from '../i18n/strings'
import type { Language } from '../types/banzuke'
import { daysUntilJst, formatDate, formatDateRange } from './dates'
import { bashoLabel } from './formatting'

export interface NextBashoText {
  /** "Next: January tournament (Hatsu), Ryogoku Kokugikan, Tokyo, Jan 10 – 24, 2027." */
  tournament: string
  /** "Banzuke out Dec 21, 2026." — null until the JSA has set the day */
  banzuke: string | null
  /** "In 16 days." — the wait for that day, for a reader with a clock; null once it has passed */
  wait: string | null
}

/**
 * What the page says about the tournament to come, once the one on the sheet is over. The Hero
 * and the build's fallback text (scripts/lib/home.ts) both print it, so it is built once here.
 * Only the Hero passes `now`: built text has no reader's clock, and a count there goes stale.
 */
export function nextBashoText(next: ScheduledBasho, language: Language, now?: Date): NextBashoText {
  const strings = STRINGS[language]
  const entry = bashoYearMonth(next.id)
  const month = new Date(Date.UTC(entry.year, entry.month - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  })
  const name =
    language === 'jp'
      ? bashoLabel(entry, 'jp')
      : strings.nextName(month, bashoNickname(entry.month))
  const venue = getVenue(entry.month)?.[language] ?? ''
  const dates = formatDateRange(next.startDate, next.endDate, language)
  const days = now && next.banzukeDate ? daysUntilJst(next.banzukeDate, now) : null
  return {
    tournament: strings.nextTournament(name, venue, dates),
    banzuke: next.banzukeDate ? strings.nextBanzuke(formatDate(next.banzukeDate, language)) : null,
    wait: days !== null && days >= 0 ? strings.nextWait(days) : null,
  }
}
