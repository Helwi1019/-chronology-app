import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type TimelineEvent,
  isValidYearRange,
  sortEventsByDate,
} from '../types'
import { createSharedTimeline, fetchSharedTimeline, saveSharedTimeline } from '../lib/sharedTimelineApi'
import { getSupabase, rowToState, type SharedTimelineRow, type SharedTimelineState } from '../lib/supabase'

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error'

export function useSharedTimeline(shareCode: string | null) {
  const [state, setState] = useState<SharedTimelineState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')

  const hydratedRef = useRef(false)
  const applyingRemoteRef = useRef(false)
  const skipSaveRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async (code: string) => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchSharedTimeline(code)
      if (!data) {
        setError('共有年表が見つかりません。コードを確認してください。')
        setState(null)
        hydratedRef.current = false
        return
      }
      skipSaveRef.current = true
      setState(data)
      hydratedRef.current = true
    } catch {
      setError('共有年表の読み込みに失敗しました。')
      setState(null)
      hydratedRef.current = false
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!shareCode) {
      setState(null)
      setError(null)
      hydratedRef.current = false
      return
    }
    void load(shareCode)
  }, [shareCode, load])

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !shareCode) return

    const channel = supabase
      .channel(`shared-timeline:${shareCode}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shared_timelines',
          filter: `share_code=eq.${shareCode}`,
        },
        (payload) => {
          if (skipSaveRef.current) return
          const row = payload.new as SharedTimelineRow
          skipSaveRef.current = true
          applyingRemoteRef.current = true
          setState(rowToState(row))
          setSyncStatus('saved')
          queueMicrotask(() => {
            applyingRemoteRef.current = false
          })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [shareCode])

  useEffect(() => {
    if (!shareCode || !state || !hydratedRef.current) return
    if (applyingRemoteRef.current) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    setSyncStatus('idle')

    saveTimerRef.current = setTimeout(() => {
      void (async () => {
        setSyncStatus('saving')
        skipSaveRef.current = true
        try {
          const updatedAt = await saveSharedTimeline(state)
          skipSaveRef.current = true
          setState((prev) => (prev ? { ...prev, updatedAt } : prev))
          setSyncStatus('saved')
        } catch {
          skipSaveRef.current = false
          setSyncStatus('error')
        }
      })()
    }, 700)

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [shareCode, state])

  const updateState = useCallback(
    (updater: (prev: SharedTimelineState) => SharedTimelineState) => {
      setState((prev) => {
        if (!prev) return prev
        return updater(prev)
      })
    },
    [],
  )

  const rename = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    updateState((prev) => ({ ...prev, name: trimmed }))
  }

  const updateRange = (yearStart: number, yearEnd: number) => {
    if (!isValidYearRange(yearStart, yearEnd)) return false
    updateState((prev) => ({ ...prev, yearStart, yearEnd }))
    return true
  }

  const addGenre = (name: string, color: string) => {
    const id = crypto.randomUUID()
    updateState((prev) => ({
      ...prev,
      genres: [...prev.genres, { id, name: name.trim(), color }],
    }))
    return id
  }

  const removeGenre = (id: string) => {
    if (state && state.genres[0]?.id === id) return false
    updateState((prev) => ({
      ...prev,
      genres: prev.genres.filter((g) => g.id !== id),
    }))
    return true
  }

  const reorderGenres = (fromId: string, toId: string) => {
    updateState((prev) => {
      const fromIdx = prev.genres.findIndex((g) => g.id === fromId)
      const toIdx = prev.genres.findIndex((g) => g.id === toId)
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev
      const genres = [...prev.genres]
      const [item] = genres.splice(fromIdx, 1)
      genres.splice(toIdx, 0, item)
      return { ...prev, genres }
    })
  }

  const moveGenre = (id: string, direction: 'up' | 'down') => {
    updateState((prev) => {
      const idx = prev.genres.findIndex((g) => g.id === id)
      if (idx < 0) return prev
      const newIdx = direction === 'up' ? idx - 1 : idx + 1
      if (newIdx < 0 || newIdx >= prev.genres.length) return prev
      const genres = [...prev.genres]
      ;[genres[idx], genres[newIdx]] = [genres[newIdx], genres[idx]]
      return { ...prev, genres }
    })
  }

  const getGenre = (id: string) => {
    return state?.genres.find((g) => g.id === id) ?? state?.genres[0]!
  }

  const reassignGenre = (fromGenreId: string, toGenreId: string) => {
    updateState((prev) => ({
      ...prev,
      events: sortEventsByDate(
        prev.events.map((e) =>
          e.genreId === fromGenreId ? { ...e, genreId: toGenreId } : e,
        ),
      ),
    }))
  }

  const addEvent = (input: Omit<TimelineEvent, 'id'>) => {
    const event: TimelineEvent = {
      id: crypto.randomUUID(),
      ...input,
      title: input.title.trim(),
      author: input.author.trim(),
      description: input.description.trim(),
    }
    updateState((prev) => ({
      ...prev,
      events: sortEventsByDate([...prev.events, event]),
    }))
  }

  const removeEvent = (id: string) => {
    updateState((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }))
  }

  const updateEvent = (id: string, input: Omit<TimelineEvent, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      events: sortEventsByDate(
        prev.events.map((e) =>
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
      ),
    }))
  }

  const countByGenre = (genreId: string) =>
    (state?.events ?? []).filter((e) => e.genreId === genreId).length

  return {
    state,
    loading,
    error,
    syncStatus,
    reload: () => shareCode && load(shareCode),
    rename,
    updateRange,
    genres: state?.genres ?? [],
    defaultGenreId: state?.genres[0]?.id ?? '',
    getGenre,
    addGenre,
    removeGenre,
    reorderGenres,
    moveGenre,
    reassignGenre,
    addEvent,
    removeEvent,
    updateEvent,
    countByGenre,
  }
}

export async function createAndJoinSharedTimeline(
  name: string,
  yearStart: number,
  yearEnd: number,
): Promise<string> {
  const created = await createSharedTimeline(name, yearStart, yearEnd)
  return created.shareCode
}
