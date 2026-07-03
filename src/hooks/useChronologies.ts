import { useCallback, useEffect, useState } from 'react'
import {
  type Chronology,
  type TimelineEvent,
  CHRONOLOGIES_STORAGE_KEY,
  ACTIVE_CHRONOLOGY_KEY,
  EVENTS_STORAGE_KEY,
  sortEventsByDate,
  migrateEvent,
  createDefaultChronology,
  normalizeChronology,
  isValidYearRange,
} from '../types'

function loadChronologies(defaultGenreId: string): { chronologies: Chronology[]; activeId: string } {
  try {
    const raw = localStorage.getItem(CHRONOLOGIES_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Chronology[]
      if (parsed.length > 0) {
        const activeRaw = localStorage.getItem(ACTIVE_CHRONOLOGY_KEY)
        const chronologies = parsed.map(normalizeChronology)
        const activeId = chronologies.some((c) => c.id === activeRaw)
          ? activeRaw!
          : chronologies[0].id
        return { chronologies, activeId }
      }
    }

    const legacyRaw = localStorage.getItem(EVENTS_STORAGE_KEY)
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as unknown[]
      const events = parsed
        .map((item) => migrateEvent(item as Parameters<typeof migrateEvent>[0], defaultGenreId))
        .filter((e): e is TimelineEvent => e !== null)
      const first = createDefaultChronology('年表 1')
      first.events = sortEventsByDate(events)
      return { chronologies: [first], activeId: first.id }
    }
  } catch {
    /* fall through */
  }

  const first = createDefaultChronology('年表 1')
  return { chronologies: [first], activeId: first.id }
}

export function useChronologies(defaultGenreId: string) {
  const [state, setState] = useState(() => loadChronologies(defaultGenreId))

  useEffect(() => {
    localStorage.setItem(CHRONOLOGIES_STORAGE_KEY, JSON.stringify(state.chronologies))
    localStorage.setItem(ACTIVE_CHRONOLOGY_KEY, state.activeId)
  }, [state])

  const active = state.chronologies.find((c) => c.id === state.activeId) ?? state.chronologies[0]

  const updateChronologies = useCallback(
    (updater: (prev: Chronology[]) => Chronology[]) => {
      setState((prev) => ({
        ...prev,
        chronologies: updater(prev.chronologies),
      }))
    },
    [],
  )

  const setActiveId = (id: string) => {
    setState((prev) => ({ ...prev, activeId: id }))
  }

  const createChronology = (name: string, yearStart: number, yearEnd: number) => {
    if (!isValidYearRange(yearStart, yearEnd)) return null
    const chronology = createDefaultChronology(
      name.trim() || `年表 ${state.chronologies.length + 1}`,
      yearStart,
      yearEnd,
    )
    setState((prev) => ({
      chronologies: [...prev.chronologies, chronology],
      activeId: chronology.id,
    }))
    return chronology.id
  }

  const renameChronology = (id: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    updateChronologies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
    )
  }

  const updateChronologyRange = (id: string, yearStart: number, yearEnd: number) => {
    if (!isValidYearRange(yearStart, yearEnd)) return false
    updateChronologies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, yearStart, yearEnd } : c)),
    )
    return true
  }

  const deleteChronology = (id: string) => {
    if (state.chronologies.length <= 1) return false
    setState((prev) => {
      const next = prev.chronologies.filter((c) => c.id !== id)
      const activeId =
        prev.activeId === id ? next[0]?.id ?? prev.activeId : prev.activeId
      return { chronologies: next, activeId }
    })
    return true
  }

  const updateActiveEvents = (updater: (events: TimelineEvent[]) => TimelineEvent[]) => {
    if (!active) return
    updateChronologies((prev) =>
      prev.map((c) =>
        c.id === active.id
          ? { ...c, events: sortEventsByDate(updater(c.events)) }
          : c,
      ),
    )
  }

  const addEvent = (input: Omit<TimelineEvent, 'id'>) => {
    const event: TimelineEvent = {
      id: crypto.randomUUID(),
      ...input,
      title: input.title.trim(),
      author: input.author.trim(),
      description: input.description.trim(),
    }
    updateActiveEvents((events) => [...events, event])
  }

  const removeEvent = (id: string) => {
    updateActiveEvents((events) => events.filter((e) => e.id !== id))
  }

  const updateEvent = (id: string, input: Omit<TimelineEvent, 'id'>) => {
    updateActiveEvents((events) =>
      events.map((e) =>
        e.id === id
          ? {
              ...e,
              ...input,
              title: input.title.trim(),
              author: input.author.trim(),
              description: input.description.trim(),
            }
          : e,
      ),
    )
  }

  const reassignGenre = (fromGenreId: string, toGenreId: string) => {
    updateChronologies((prev) =>
      prev.map((c) => ({
        ...c,
        events: sortEventsByDate(
          c.events.map((e) =>
            e.genreId === fromGenreId ? { ...e, genreId: toGenreId } : e,
          ),
        ),
      })),
    )
  }

  const countByGenre = (genreId: string) =>
    (active?.events ?? []).filter((e) => e.genreId === genreId).length

  return {
    chronologies: state.chronologies,
    activeId: state.activeId,
    active,
    setActiveId,
    createChronology,
    renameChronology,
    updateChronologyRange,
    deleteChronology,
    addEvent,
    removeEvent,
    updateEvent,
    reassignGenre,
    countByGenre,
  }
}
