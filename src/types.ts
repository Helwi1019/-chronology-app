export const DEFAULT_YEAR_START = 1900
export const DEFAULT_YEAR_END = 2026
export const MIN_YEAR = 1
export const MAX_YEAR = 9999

/** @deprecated use chronology yearStart/yearEnd */
export const TIMELINE_START = DEFAULT_YEAR_START
/** @deprecated use chronology yearStart/yearEnd */
export const TIMELINE_END = DEFAULT_YEAR_END

export const CHRONOLOGIES_STORAGE_KEY = 'chronology-app-chronologies'
export const ACTIVE_CHRONOLOGY_KEY = 'chronology-app-active-chronology'
/** @deprecated migrated into chronologies */
export const EVENTS_STORAGE_KEY = 'chronology-app-events'
export const GENRES_STORAGE_KEY = 'chronology-app-genres'

export interface Chronology {
  id: string
  name: string
  yearStart: number
  yearEnd: number
  events: TimelineEvent[]
}

export interface YearRange {
  yearStart: number
  yearEnd: number
}

export interface Genre {
  id: string
  name: string
  color: string
}

export const TIMELINE_BASE_HEIGHT = 2400
export const TIMELINE_AXIS_GUTTER = 52
export const GENRE_ROW_WIDTH = 112
export const GENRE_HEADER_HEIGHT = 22
export const EVENT_CHIP_WIDTH = 84
export const EVENT_CHIP_GAP = 4
export const TIMELINE_PADDING = 40

/** @deprecated use GENRE_ROW_WIDTH */
export const TIMELINE_LANE_WIDTH = GENRE_ROW_WIDTH

export const ZOOM_MIN = 0.4
export const ZOOM_MAX = 4
export const ZOOM_STEP = 0.2
export const ZOOM_DEFAULT = 1
export const MONTH_TICK_MIN_PX = 5

export interface TimelineEvent {
  id: string
  year: number
  month?: number
  title: string
  author: string
  description: string
  genreId: string
}

export const DEFAULT_GENRE: Genre = {
  id: 'default',
  name: '未分類',
  color: '#8b9cb3',
}

export function getYearSpan(range: YearRange): number {
  return range.yearEnd - range.yearStart
}

export function isValidYearRange(start: number, end: number): boolean {
  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= MIN_YEAR &&
    end <= MAX_YEAR &&
    start < end
  )
}

export function eventToTimeValue(year: number, month?: number): number {
  if (month != null && month >= 1 && month <= 12) {
    return year + (month - 1) / 12
  }
  return year + 0.5
}

export function timeValueToPosition(value: number, range: YearRange): number {
  const span = getYearSpan(range)
  if (span <= 0) return 0
  const clamped = Math.max(range.yearStart, Math.min(range.yearEnd, value))
  return ((clamped - range.yearStart) / span) * 100
}

export function timeValueToPx(
  value: number,
  range: YearRange,
  zoomY = 1,
  headerOffset = GENRE_HEADER_HEIGHT,
): number {
  const baseTop = (timeValueToPosition(value, range) / 100) * TIMELINE_BASE_HEIGHT + TIMELINE_PADDING
  return headerOffset + TIMELINE_PADDING + (baseTop - TIMELINE_PADDING) * zoomY
}

export function genreRowLeftPx(rowIndex: number, zoomX = 1): number {
  return TIMELINE_AXIS_GUTTER + rowIndex * GENRE_ROW_WIDTH * zoomX
}

/** @deprecated use genreRowLeftPx */
export function laneToLeftPx(lane: number, zoomX = 1): number {
  return genreRowLeftPx(lane, zoomX)
}

export function sortEventsByDate(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => {
    const diff = eventToTimeValue(a.year, a.month) - eventToTimeValue(b.year, b.month)
    if (diff !== 0) return diff
    return a.title.localeCompare(b.title, 'ja') || a.author.localeCompare(b.author, 'ja')
  })
}

export function formatEventDate(year: number, month?: number): string {
  if (month != null && month >= 1 && month <= 12) {
    return `${year}.${month}`
  }
  return `${year}`
}

export function estimateEventChipHeight(title: string): number {
  const charsPerLine = 10
  const lines = Math.max(1, Math.ceil(title.length / charsPerLine))
  return Math.max(16, 10 + lines * 10)
}

export function assignEventLanes(events: TimelineEvent[], range: YearRange): Map<string, number> {
  const sorted = sortEventsByDate(events)
  const lanes = new Map<string, number>()
  const laneTimeValues: number[] = []

  for (const event of sorted) {
    const pos = timeValueToPosition(eventToTimeValue(event.year, event.month), range)
    let lane = 0
    while (lane < laneTimeValues.length && Math.abs(laneTimeValues[lane] - pos) < 1e-8) {
      lane++
    }
    if (lane >= laneTimeValues.length) {
      laneTimeValues.push(pos)
    } else {
      laneTimeValues[lane] = pos
    }
    lanes.set(event.id, lane)
  }

  return lanes
}

export function computeGenreColumnWidths(
  events: TimelineEvent[],
  genreIds: string[],
  subLanes: Map<string, number>,
  zoomX: number,
): number[] {
  return genreIds.map((genreId) => {
    const maxLane = events
      .filter((e) => e.genreId === genreId)
      .reduce((max, e) => Math.max(max, subLanes.get(e.id) ?? 0), 0)
    const needed = (maxLane + 1) * (EVENT_CHIP_WIDTH + EVENT_CHIP_GAP) + 6
    return Math.max(GENRE_ROW_WIDTH * zoomX, needed)
  })
}

export function genreRowLeftFromWidths(widths: number[], rowIndex: number): number {
  let left = TIMELINE_AXIS_GUTTER
  for (let i = 0; i < rowIndex; i++) left += widths[i]
  return left
}

export function getCanvasSizeFromGenreWidths(widths: number[], zoomY = 1): {
  width: number
  height: number
} {
  const totalWidth = widths.reduce((sum, w) => sum + w, 0)
  return {
    width: TIMELINE_AXIS_GUTTER + Math.max(totalWidth, GENRE_ROW_WIDTH) + 16,
    height: GENRE_HEADER_HEIGHT + TIMELINE_PADDING * 2 + TIMELINE_BASE_HEIGHT * zoomY,
  }
}

const NICE_YEAR_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500] as const

function pickNiceYearStep(minYearsBetween: number): number {
  for (const step of NICE_YEAR_STEPS) {
    if (step >= minYearsBetween) return step
  }
  return NICE_YEAR_STEPS[NICE_YEAR_STEPS.length - 1]
}

export interface TimelineTick {
  id: string
  timeValue: number
  label: string
  kind: 'year' | 'month'
  major: boolean
}

export function getTimelineTicks(range: YearRange, zoomY = 1): TimelineTick[] {
  const span = getYearSpan(range)
  if (span <= 0) return []

  const pxPerYear = (TIMELINE_BASE_HEIGHT * zoomY) / span
  const pxPerMonth = pxPerYear / 12
  const showMonths = pxPerMonth >= MONTH_TICK_MIN_PX

  const ticks: TimelineTick[] = []
  const majorYearStep = pickNiceYearStep(36 / pxPerYear)
  const minorYearStep = pxPerYear >= 4 ? 1 : pickNiceYearStep(10 / pxPerYear)

  for (let year = range.yearStart; year <= range.yearEnd; year += minorYearStep) {
    const offset = year - range.yearStart
    const isMajor =
      year === range.yearStart ||
      year === range.yearEnd ||
      offset % majorYearStep === 0
    ticks.push({
      id: `y-${year}`,
      timeValue: year,
      label: isMajor ? String(year) : '',
      kind: 'year',
      major: isMajor,
    })
  }

  const lastYearTick = ticks[ticks.length - 1]
  if (lastYearTick && lastYearTick.timeValue !== range.yearEnd) {
    const offset = range.yearEnd - range.yearStart
    ticks.push({
      id: `y-${range.yearEnd}`,
      timeValue: range.yearEnd,
      label: offset % majorYearStep === 0 ? String(range.yearEnd) : '',
      kind: 'year',
      major: offset % majorYearStep === 0,
    })
  }

  if (showMonths) {
    const monthLabelStep = pxPerMonth >= 22 ? 1 : pxPerMonth >= 10 ? 3 : 6
    for (let year = range.yearStart; year <= range.yearEnd; year++) {
      for (let month = 1; month <= 12; month++) {
        if (month === 1 || month === 12) continue
        const timeValue = year + (month - 1) / 12
        if (timeValue < range.yearStart || timeValue > range.yearEnd) continue
        const showLabel = month % monthLabelStep === 0
        ticks.push({
          id: `m-${year}-${month}`,
          timeValue,
          label: showLabel ? `${month}月` : '',
          kind: 'month',
          major: showLabel,
        })
      }
    }
  }

  return ticks.sort((a, b) => a.timeValue - b.timeValue)
}

export interface YearTickMark {
  year: number
  label: boolean
}

export function getYearTicks(range: YearRange, zoomY = 1): YearTickMark[] {
  return getTimelineTicks(range, zoomY)
    .filter((t) => t.kind === 'year')
    .map((t) => ({ year: t.timeValue, label: t.major }))
}

export function computeSubLanesByGenre(
  events: TimelineEvent[],
  genreIds: string[],
  range: YearRange,
): Map<string, number> {
  const result = new Map<string, number>()
  for (const genreId of genreIds) {
    const genreEvents = events.filter((e) => e.genreId === genreId)
    const lanes = assignEventLanes(genreEvents, range)
    for (const [id, lane] of lanes) result.set(id, lane)
  }
  return result
}

export function normalizeChronology(c: Chronology): Chronology {
  const yearStart = c.yearStart ?? DEFAULT_YEAR_START
  const yearEnd = c.yearEnd ?? DEFAULT_YEAR_END
  return {
    ...c,
    yearStart: isValidYearRange(yearStart, yearEnd) ? yearStart : DEFAULT_YEAR_START,
    yearEnd: isValidYearRange(yearStart, yearEnd) ? yearEnd : DEFAULT_YEAR_END,
    events: sortEventsByDate(
      (c.events ?? []).map((e) => ({
        ...e,
        author: e.author ?? '',
        description: e.description ?? '',
      })),
    ),
  }
}

interface LegacyEvent {
  id?: string
  date?: string
  title: string
  author?: string
  description?: string
  year?: number
  month?: number
  genreId?: string
}

export function migrateEvent(raw: LegacyEvent, defaultGenreId: string): TimelineEvent | null {
  if (!raw.title?.trim()) return null
  const author = raw.author?.trim() ?? ''
  const description = raw.description?.trim() ?? ''

  if (typeof raw.year === 'number') {
    return {
      id: raw.id ?? crypto.randomUUID(),
      year: raw.year,
      month: raw.month,
      title: raw.title.trim(),
      author,
      description,
      genreId: raw.genreId ?? defaultGenreId,
    }
  }

  if (raw.date) {
    const [yearStr, monthStr] = raw.date.split('-')
    const year = Number(yearStr)
    const month = monthStr ? Number(monthStr) : undefined
    if (!Number.isFinite(year)) return null
    return {
      id: raw.id ?? crypto.randomUUID(),
      year,
      month: month && month >= 1 && month <= 12 ? month : undefined,
      title: raw.title.trim(),
      author,
      description,
      genreId: defaultGenreId,
    }
  }

  return null
}

export function createDefaultChronology(
  name = '年表 1',
  yearStart = DEFAULT_YEAR_START,
  yearEnd = DEFAULT_YEAR_END,
): Chronology {
  return {
    id: crypto.randomUUID(),
    name,
    yearStart,
    yearEnd,
    events: [],
  }
}

export function getChronologyRange(c: Chronology): YearRange {
  return { yearStart: c.yearStart, yearEnd: c.yearEnd }
}
