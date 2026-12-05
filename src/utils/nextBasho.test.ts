import { describe, expect, it } from 'vitest'
import type { ScheduledBasho } from '../data/schedule'
import { nextBashoText } from './nextBasho'

const hatsu: ScheduledBasho = {
  id: 639,
  startDate: '2027-01-10',
  endDate: '2027-01-24',
  banzukeDate: '2026-12-21',
}

describe('the line that names the next tournament', () => {
  it('names it, its hall and its days, then the day its banzuke is out', () => {
    const text = nextBashoText(hatsu, 'en')
    // Intl sets the range with thin spaces round the dash
    expect(text.tournament).toMatch(
      /^Next: January tournament \(Hatsu\), Ryogoku Kokugikan, Tokyo, Jan 10\s–\s24, 2027\.$/
    )
    expect(text.banzuke).toBe('Banzuke out Dec 21, 2026.')
  })

  it('says it in Japanese', () => {
    expect(nextBashoText(hatsu, 'jp')).toEqual({
      tournament: '次場所：令和九年一月場所、両国国技館（東京）、2027年1月10日～24日。',
      banzuke: '番付発表は2026年12月21日。',
      wait: null,
    })
  })

  it('leaves the banzuke out until its date is known', () => {
    expect(nextBashoText({ ...hatsu, banzukeDate: null }, 'en').banzuke).toBeNull()
    expect(nextBashoText({ ...hatsu, banzukeDate: null }, 'jp').banzuke).toBeNull()
  })

  it('counts the days to the banzuke for a reader with a clock, on Tokyo days', () => {
    const at = (iso: string, language: 'en' | 'jp' = 'en') =>
      nextBashoText(hatsu, language, new Date(iso)).wait
    expect(at('2026-12-05T03:00:00Z')).toBe('In 16 days.')
    expect(at('2026-12-05T03:00:00Z', 'jp')).toBe('あと16日です。')
    // 20 December in Tokyo from 15:00 UTC on the 19th
    expect(at('2026-12-19T14:59:00Z')).toBe('In 2 days.')
    expect(at('2026-12-19T15:00:00Z')).toBe('Tomorrow.')
    expect(at('2026-12-19T15:00:00Z', 'jp')).toBe('明日です。')
    expect(at('2026-12-20T15:00:00Z')).toBe('Today.')
    expect(at('2026-12-20T15:00:00Z', 'jp')).toBe('本日です。')
  })

  it('stops counting once the day has passed, and never counts without a date or a clock', () => {
    expect(nextBashoText(hatsu, 'en', new Date('2026-12-21T15:00:00Z')).wait).toBeNull()
    expect(
      nextBashoText({ ...hatsu, banzukeDate: null }, 'en', new Date('2026-12-05T03:00:00Z')).wait
    ).toBeNull()
    // The build's fallback text has no reader's clock: a count there would go stale
    expect(nextBashoText(hatsu, 'en').wait).toBeNull()
  })
})
