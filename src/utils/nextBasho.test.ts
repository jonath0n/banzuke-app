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
    })
  })

  it('leaves the banzuke out until its date is known', () => {
    expect(nextBashoText({ ...hatsu, banzukeDate: null }, 'en').banzuke).toBeNull()
    expect(nextBashoText({ ...hatsu, banzukeDate: null }, 'jp').banzuke).toBeNull()
  })
})
