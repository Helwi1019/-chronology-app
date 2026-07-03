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

  const getGenre = (id: string): Genre => {
    return genres.find((g) => g.id === id) ?? DEFAULT_GENRE
  }

  const defaultGenreId = genres[0]?.id ?? DEFAULT_GENRE.id

  return { genres, addGenre, removeGenre, getGenre, defaultGenreId }
}
