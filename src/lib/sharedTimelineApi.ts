import {
  DEFAULT_GENRE,
  type Genre,
} from '../types'
import { generateShareCode } from './shareCode'
import {
  getSupabase,
  rowToState,
  stateToUpdatePayload,
  type SharedTimelineRow,
  type SharedTimelineState,
} from './supabase'

function createDefaultGenres(): Genre[] {
  return [
    {
      id: crypto.randomUUID(),
      name: DEFAULT_GENRE.name,
      color: DEFAULT_GENRE.color,
    },
  ]
}

export async function fetchSharedTimeline(
  shareCode: string,
): Promise<SharedTimelineState | null> {
  const supabase = getSupabase()
  if (!supabase) return null

  const { data, error } = await supabase
    .from('shared_timelines')
    .select('*')
    .eq('share_code', shareCode)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  return rowToState(data as SharedTimelineRow)
}

export async function createSharedTimeline(
  name: string,
  yearStart: number,
  yearEnd: number,
): Promise<SharedTimelineState> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase が未設定です')

  for (let attempt = 0; attempt < 5; attempt++) {
    const shareCode = generateShareCode()
    const { data, error } = await supabase
      .from('shared_timelines')
      .insert({
        share_code: shareCode,
        name: name.trim() || '共有年表',
        year_start: yearStart,
        year_end: yearEnd,
        genres: createDefaultGenres(),
        events: [],
      })
      .select('*')
      .single()

    if (!error && data) {
      return rowToState(data as SharedTimelineRow)
    }
    if (error?.code !== '23505') {
      throw error
    }
  }

  throw new Error('共有コードの生成に失敗しました')
}

export async function saveSharedTimeline(state: SharedTimelineState): Promise<string> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase が未設定です')

  const payload = stateToUpdatePayload(state)
  const { data, error } = await supabase
    .from('shared_timelines')
    .update(payload)
    .eq('share_code', state.shareCode)
    .select('updated_at')
    .single()

  if (error) throw error
  return (data as { updated_at: string }).updated_at
}
