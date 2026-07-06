import { useEffect, useState } from 'react'
import {
  type Genre,
  DEFAULT_GENRE,
  GENRES_STORAGE_KEY,
} from '../types'

function loadGenres(): Genre[] {
  try {
    const raw = localStorage.getItem(GENRES_STORAGE_KEY)
    if (!raw) return [DEFAULT_GENRE]
    const parsed = JSON.parse(raw) as Genre[]
    return parsed.length > 0 ? parsed : [DEFAULT_GENRE]
  } catch {
    return [DEFAULT_GENRE]
  }
}

export function useGenres() {
  const [genres, setGenres] = useState<Genre[]>(loadGenres)

  useEffect(() => {
    localStorage.setItem(GENRES_STORAGE_KEY, JSON.stringify(genres))
  }, [genres])

  const addGenre = (name: string, color: string) => {
    const genre: Genre = {
      id: crypto.randomUUID(),
      name: name.trim(),
      color,
    }
    setGenres((prev) => [...prev, genre])
    return genre.id
  }

  const removeGenre = (id: string) => {
    if (id === DEFAULT_GENRE.id) return false
    setGenres((prev) => prev.filter((g) => g.id !== id))
    return true
  }

  const reorderGenres = (fromId: string, toId: string) => {
    setGenres((prev) => {
      const fromIdx = prev.findIndex((g) => g.id === fromId)
      const toIdx = prev.findIndex((g) => g.id === toId)
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev
      const next = [...prev]
      const [item] = next.splice(fromIdx, 1)
      next.splice(toIdx, 0, item)
      return next
    })
  }

  const moveGenre = (id: string, direction: 'up' | 'down') => {
    setGenres((prev) => {
      const idx = prev.findIndex((g) => g.id === id)
      if (idx < 0) return prev
      const newIdx = direction === 'up' ? idx - 1 : idx + 1
      if (newIdx < 0 || newIdx >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[newIdx]] = [next[newIdx], next[idx]]
      return next
    })
  }

  const getGenre = (id: string): Genre => {
    return genres.find((g) => g.id === id) ?? DEFAULT_GENRE
  }

  const defaultGenreId = genres[0]?.id ?? DEFAULT_GENRE.id

  return { genres, addGenre, removeGenre, reorderGenres, moveGenre, getGenre, defaultGenreId }
}
