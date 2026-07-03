import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Genre, TimelineEvent } from '../types'

export interface SharedTimelineRow {
  id: string
  share_code: string
  name: string
  year_start: number
  year_end: number
  genres: Genre[]
  events: TimelineEvent[]
  updated_at: string
}

export interface SharedTimelineState {
  shareCode: string
  name: string
  yearStart: number
  yearEnd: number
  genres: Genre[]
  events: TimelineEvent[]
  updatedAt: string
}

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

let client: SupabaseClient | null = null

export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey)
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (!client) {
    client = createClient(url!, anonKey!)
  }
  return client
}

export function rowToState(row: SharedTimelineRow): SharedTimelineState {
  return {
    shareCode: row.share_code,
    name: row.name,
    yearStart: row.year_start,
    yearEnd: row.year_end,
    genres: Array.isArray(row.genres) && row.genres.length > 0 ? row.genres : [],
    events: Array.isArray(row.events) ? row.events : [],
    updatedAt: row.updated_at,
  }
}

export function stateToUpdatePayload(state: SharedTimelineState) {
  return {
    name: state.name,
    year_start: state.yearStart,
    year_end: state.yearEnd,
    genres: state.genres,
    events: state.events,
    updated_at: new Date().toISOString(),
  }
}
