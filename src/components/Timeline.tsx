import { useCallback, useEffect, useMemo, useState, type CSSProperties, type WheelEvent } from 'react'
import { EventDetailModal } from './EventDetailModal'
import { EventEditModal } from './EventEditModal'
import {
  type TimelineEvent,
  type Genre,
  type YearRange,
  TIMELINE_AXIS_GUTTER,
  GENRE_HEADER_HEIGHT,
  TIMELINE_PADDING,
  EVENT_CHIP_WIDTH,
  EVENT_CHIP_GAP,
  ZOOM_MIN,
  ZOOM_MAX,
  ZOOM_STEP,
  ZOOM_DEFAULT,
  eventToTimeValue,
  timeValueToPx,
  computeSubLanesByGenre,
  computeGenreColumnWidths,
  genreRowLeftFromWidths,
  getCanvasSizeFromGenreWidths,
  getTimelineTicks,
} from '../types'

interface TimelineProps {
  chronologyName: string
  yearStart: number
  yearEnd: number
  events: TimelineEvent[]
  genres: Genre[]
  getGenre: (id: string) => Genre
  onRemove: (id: string) => void
  onUpdate: (id: string, input: Omit<TimelineEvent, 'id'>) => void
  onReorderGenres: (fromId: string, toId: string) => void
}

function clampZoom(value: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value))
}

export function Timeline({
  chronologyName,
  yearStart,
  yearEnd,
  events,
  genres,
  getGenre,
  onRemove,
  onUpdate,
  onReorderGenres,
}: TimelineProps) {
  const range: YearRange = { yearStart, yearEnd }
  const [zoomY, setZoomY] = useState(ZOOM_DEFAULT)
  const [zoomX, setZoomX] = useState(ZOOM_DEFAULT)
  const [disabledGenreIds, setDisabledGenreIds] = useState<Set<string>>(() => new Set())
  const [dragGenreId, setDragGenreId] = useState<string | null>(null)
  const [detailEvent, setDetailEvent] = useState<TimelineEvent | null>(null)
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null)

  const usedGenreIdSet = useMemo(
    () => new Set(events.map((e) => e.genreId)),
    [events],
  )

  const usedGenres = useMemo(
    () => genres.filter((g) => usedGenreIdSet.has(g.id)),
    [genres, usedGenreIdSet],
  )

  useEffect(() => {
    setDisabledGenreIds((prev) => {
      const next = new Set([...prev].filter((id) => usedGenreIdSet.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [usedGenreIdSet])

  const allGenresEnabled =
    usedGenres.length > 0 && usedGenres.every((g) => !disabledGenreIds.has(g.id))

  const visibleGenres = useMemo(
    () => usedGenres.filter((g) => !disabledGenreIds.has(g.id)),
    [usedGenres, disabledGenreIds],
  )

  const genreRowMap = useMemo(
    () => new Map(visibleGenres.map((g, i) => [g.id, i])),
    [visibleGenres],
  )

  const filteredEvents = useMemo(() => {
    if (visibleGenres.length === 0) return []
    if (allGenresEnabled) return events
    return events.filter((e) => !disabledGenreIds.has(e.genreId))
  }, [events, disabledGenreIds, allGenresEnabled, visibleGenres.length])

  const visibleGenreIds = useMemo(() => visibleGenres.map((g) => g.id), [visibleGenres])

  const subLanes = useMemo(
    () => computeSubLanesByGenre(filteredEvents, visibleGenreIds, range),
    [filteredEvents, visibleGenreIds, range],
  )

  const genreColumnWidths = useMemo(
    () => computeGenreColumnWidths(filteredEvents, visibleGenreIds, subLanes, zoomX),
    [filteredEvents, visibleGenreIds, subLanes, zoomX],
  )

  const { width: canvasWidth, height: canvasHeight } = getCanvasSizeFromGenreWidths(
    genreColumnWidths,
    zoomY,
  )
  const timelineTicks = getTimelineTicks(range, zoomY)

  const selectAllGenres = () => {
    setDisabledGenreIds(new Set())
  }

  const toggleGenre = (genreId: string) => {
    setDisabledGenreIds((prev) => {
      const next = new Set(prev)
      if (next.has(genreId)) next.delete(genreId)
      else next.add(genreId)
      return next
    })
  }

  const handleGenreDragStart = (genreId: string) => {
    setDragGenreId(genreId)
  }

  const handleGenreDrop = (targetGenreId: string) => {
    if (dragGenreId && dragGenreId !== targetGenreId) {
      onReorderGenres(dragGenreId, targetGenreId)
    }
    setDragGenreId(null)
  }

  const zoomReset = () => {
    setZoomY(ZOOM_DEFAULT)
    setZoomX(ZOOM_DEFAULT)
  }

  const handleWheel = useCallback((e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP
    if (e.shiftKey) setZoomX((z) => clampZoom(z + delta))
    else setZoomY((z) => clampZoom(z + delta))
  }, [])

  const handleRemove = (id: string) => {
    onRemove(id)
    setDetailEvent(null)
    setEditingEvent(null)
  }

  const axisTop = GENRE_HEADER_HEIGHT + TIMELINE_PADDING

  return (
    <div className="timeline">
      <div className="timeline-toolbar">
        <div className="timeline-toolbar-row">
          <h2>{chronologyName}</h2>
          <span className="timeline-range">
            {yearStart} — {yearEnd}
          </span>
          <div className="zoom-controls">
            <span className="zoom-group-label">縦</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoomY((z) => clampZoom(z - ZOOM_STEP))}
              disabled={zoomY <= ZOOM_MIN}
              aria-label="縦方向を縮小"
            >
              −
            </button>
            <span className="zoom-label">{Math.round(zoomY * 100)}%</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoomY((z) => clampZoom(z + ZOOM_STEP))}
              disabled={zoomY >= ZOOM_MAX}
              aria-label="縦方向を拡大"
            >
              +
            </button>
            <span className="zoom-group-label">横</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoomX((z) => clampZoom(z - ZOOM_STEP))}
              disabled={zoomX <= ZOOM_MIN}
              aria-label="横方向を縮小"
            >
              −
            </button>
            <span className="zoom-label">{Math.round(zoomX * 100)}%</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoomX((z) => clampZoom(z + ZOOM_STEP))}
              disabled={zoomX >= ZOOM_MAX}
              aria-label="横方向を拡大"
            >
              +
            </button>
            <button type="button" className="zoom-reset-btn" onClick={zoomReset}>
              リセット
            </button>
          </div>
        </div>
        {usedGenres.length > 0 && (
          <div className="genre-filter">
            <span className="genre-filter-label">ジャンル:</span>
            <button
              type="button"
              className={`genre-filter-btn${allGenresEnabled ? ' active' : ''}`}
              onClick={selectAllGenres}
            >
              すべて
            </button>
            {usedGenres.map((genre) => {
              const count = events.filter((e) => e.genreId === genre.id).length
              const isOn = !disabledGenreIds.has(genre.id)
              return (
                <button
                  key={genre.id}
                  type="button"
                  className={`genre-filter-btn${isOn ? ' active' : ''}`}
                  onClick={() => toggleGenre(genre.id)}
                  aria-pressed={isOn}
                >
                  <span className="genre-swatch" style={{ background: genre.color }} />
                  {genre.name}
                  <span className="genre-filter-count">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {events.length === 0 ? (
        <div className="timeline-empty">
          <p>まだ作品がありません</p>
          <p className="timeline-empty-hint">左のフォームから作品を追加してください</p>
        </div>
      ) : visibleGenres.length === 0 ? (
        <div className="timeline-empty">
          <p>表示するジャンルを選択してください</p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="timeline-empty">
          <p>選択したジャンルに該当する作品がありません</p>
        </div>
      ) : (
        <div className="timeline-scroll" onWheel={handleWheel}>
          <div className="timeline-viewport" style={{ width: canvasWidth, height: canvasHeight }}>
            <div className="timeline-canvas" style={{ width: canvasWidth, height: canvasHeight }}>
              {visibleGenres.map((genre, rowIndex) => {
                const left = genreRowLeftFromWidths(genreColumnWidths, rowIndex)
                const colWidth = genreColumnWidths[rowIndex]
                return (
                  <div key={genre.id}>
                    <div
                      className={`genre-column-header${dragGenreId === genre.id ? ' dragging' : ''}`}
                      style={{
                        left: `${left}px`,
                        width: `${colWidth}px`,
                        '--genre-color': genre.color,
                      } as CSSProperties}
                      draggable
                      onDragStart={() => handleGenreDragStart(genre.id)}
                      onDragEnd={() => setDragGenreId(null)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleGenreDrop(genre.id)}
                      title="ドラッグで並び替え"
                    >
                      <span className="genre-drag-handle" aria-hidden>⋮⋮</span>
                      <span className="genre-swatch" style={{ background: genre.color }} />
                      <span className="genre-column-name">{genre.name}</span>
                    </div>
                    <div
                      className="genre-column-bg"
                      style={{
                        left: `${left}px`,
                        width: `${colWidth}px`,
                        top: `${GENRE_HEADER_HEIGHT}px`,
                        height: `${canvasHeight - GENRE_HEADER_HEIGHT}px`,
                        '--genre-color': genre.color,
                      } as CSSProperties}
                    />
                  </div>
                )
              })}

              <div
                className="timeline-axis"
                style={{
                  top: axisTop,
                  bottom: TIMELINE_PADDING,
                  left: TIMELINE_AXIS_GUTTER,
                }}
              >
                <div className="timeline-axis-line" />
                {timelineTicks.map((tick) => {
                  const topPx = timeValueToPx(tick.timeValue, range, zoomY) - axisTop
                  return (
                    <div
                      key={tick.id}
                      className={`timeline-tick ${tick.kind}${tick.major ? ' major' : ' minor'}`}
                      style={{ top: `${topPx}px` }}
                    >
                      {tick.label && (
                        <span className="timeline-tick-label">{tick.label}</span>
                      )}
                      <span className="timeline-tick-mark" />
                    </div>
                  )
                })}
              </div>

              {filteredEvents.map((event) => {
                const genre = getGenre(event.genreId)
                const rowIndex = genreRowMap.get(event.genreId) ?? 0
                const subLane = subLanes.get(event.id) ?? 0
                const colLeft = genreRowLeftFromWidths(genreColumnWidths, rowIndex)
                const leftPx = colLeft + 3 + subLane * (EVENT_CHIP_WIDTH + EVENT_CHIP_GAP)
                const topPx = timeValueToPx(
                  eventToTimeValue(event.year, event.month),
                  range,
                  zoomY,
                )

                return (
                  <button
                    key={event.id}
                    type="button"
                    className="timeline-event-chip"
                    style={{
                      top: `${topPx}px`,
                      left: `${leftPx}px`,
                      width: EVENT_CHIP_WIDTH,
                      '--event-color': genre.color,
                    } as CSSProperties}
                    onClick={() => setDetailEvent(event)}
                    title={event.title}
                  >
                    <span className="timeline-event-chip-title">{event.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <p className="timeline-zoom-hint">
        作品をクリックで詳細表示 / Ctrl+スクロール: 縦ズーム / Ctrl+Shift+スクロール: 横ズーム
      </p>

      {detailEvent && !editingEvent && (
        <EventDetailModal
          event={detailEvent}
          genre={getGenre(detailEvent.genreId)}
          onEdit={() => {
            setEditingEvent(detailEvent)
            setDetailEvent(null)
          }}
          onRemove={() => handleRemove(detailEvent.id)}
          onClose={() => setDetailEvent(null)}
        />
      )}

      {editingEvent && (
        <EventEditModal
          event={editingEvent}
          genres={genres}
          yearStart={yearStart}
          yearEnd={yearEnd}
          onSave={onUpdate}
          onClose={() => setEditingEvent(null)}
        />
      )}
    </div>
  )
}
