import { describe, expect, it } from 'vitest'
import { bashoYearMonth } from './bashoIds'
import { SCHEDULE, nextBasho, type ScheduledBasho } from './schedule'

const hatsu: ScheduledBasho = {
  id: 639,
  startDate: '2027-01-10',
  endDate: '2027-01-24',
  banzukeDate: '2026-12-21',
}

describe('the schedule of coming tournaments', () => {
  it('finds the tournament after the one on the sheet, and only that one', () => {
    expect(nextBasho(638, [hatsu])).toEqual(hatsu)
    expect(nextBasho(639, [hatsu])).toBeNull()
    expect(nextBasho(637, [hatsu])).toBeNull()
  })

  it('knows January 2027 as the JSA published it', () => {
    expect(nextBasho(638)).toEqual(hatsu)
  })

  it('keeps every row honest: its month, its order, its dates', () => {
    expect(SCHEDULE.length).toBeGreaterThan(0)
    SCHEDULE.forEach((row, i) => {
      const { year, month } = bashoYearMonth(row.id)
      expect(row.startDate.slice(0, 7)).toBe(`${year}-${String(month).padStart(2, '0')}`)
      expect(row.endDate > row.startDate).toBe(true)
      // Fifteen days, Sunday to Sunday
      expect(Date.parse(row.endDate) - Date.parse(row.startDate)).toBe(14 * 86_400_000)
      expect(new Date(`${row.startDate}T00:00:00Z`).getUTCDay()).toBe(0)
      if (row.banzukeDate) expect(row.banzukeDate < row.startDate).toBe(true)
      if (i > 0) expect(row.id).toBe(SCHEDULE[i - 1].id + 1)
    })
  })
})
