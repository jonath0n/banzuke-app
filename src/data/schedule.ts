/**
 * The tournaments still to come, kept by hand: the snapshot knows only the one on the sheet,
 * and between tournaments the page has to say what is next and when its banzuke is out.
 *
 * Source: the JSA's yearly schedule (年間日程表), https://www.sumo.or.jp/Admission/schedule/,
 * read 2026-12-05. Add a year when the JSA publishes it. A tournament missing from here is
 * safe: the page says nothing about what is next, and the build warns.
 */
export interface ScheduledBasho {
  /** The JSA's id (src/data/bashoIds.ts gives its year and month): 639 is January 2027. */
  id: number
  /** First day, `YYYY-MM-DD` in JST */
  startDate: string
  /** Senshuraku, `YYYY-MM-DD` in JST */
  endDate: string
  /** The day the banzuke is published, `YYYY-MM-DD` in JST; null until the JSA says */
  banzukeDate: string | null
}

export const SCHEDULE: readonly ScheduledBasho[] = [
  { id: 639, startDate: '2027-01-10', endDate: '2027-01-24', banzukeDate: '2026-12-21' },
  { id: 640, startDate: '2027-03-14', endDate: '2027-03-28', banzukeDate: '2027-03-01' },
  { id: 641, startDate: '2027-05-09', endDate: '2027-05-23', banzukeDate: '2027-04-26' },
  { id: 642, startDate: '2027-07-11', endDate: '2027-07-25', banzukeDate: '2027-06-28' },
  { id: 643, startDate: '2027-09-12', endDate: '2027-09-26', banzukeDate: '2027-08-30' },
  { id: 644, startDate: '2027-11-14', endDate: '2027-11-28', banzukeDate: '2027-11-01' },
]

/** The tournament after the one with this id, when the schedule has it. */
export function nextBasho(
  currentId: number,
  schedule: readonly ScheduledBasho[] = SCHEDULE
): ScheduledBasho | null {
  return schedule.find((row) => row.id === currentId + 1) ?? null
}
