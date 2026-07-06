import { useCallback, useEffect, useState } from 'react'
import { ChronologyManager } from './components/ChronologyManager'
import { EventForm } from './components/EventForm'
import { GenreManager } from './components/GenreManager'
import { ShareManager } from './components/ShareManager'
import { Timeline } from './components/Timeline'
import { useChronologies } from './hooks/useChronologies'
import { createAndJoinSharedTimeline, useSharedTimeline } from './hooks/useSharedTimeline'
import { useGenres } from './hooks/useGenres'
import { fetchSharedTimeline } from './lib/sharedTimelineApi'
import { getShareCodeFromUrl, extractShareCodeFromInput } from './lib/shareCode'
import { isSupabaseConfigured } from './lib/supabase'
import './App.css'

function App() {
  const [shareCode, setShareCode] = useState<string | null>(() => getShareCodeFromUrl())
  const [shareBusy, setShareBusy] = useState(false)
  const [shareActionError, setShareActionError] = useState<string | null>(null)

  const isShared = Boolean(shareCode && isSupabaseConfigured())

  const { genres: localGenres, addGenre: localAddGenre, removeGenre: localRemoveGenre, reorderGenres: localReorderGenres, moveGenre: localMoveGenre, getGenre: localGetGenre, defaultGenreId: localDefaultGenreId } = useGenres()
  const local = useChronologies(localDefaultGenreId)
  const shared = useSharedTimeline(isShared ? shareCode : null)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (shareCode) {
      url.searchParams.set('s', shareCode)
    } else {
      url.searchParams.delete('s')
      url.searchParams.delete('share')
    }
    window.history.replaceState({}, '', url.toString())
  }, [shareCode])

  const leaveShared = useCallback(() => {
    setShareCode(null)
    setShareActionError(null)
  }, [])

  const joinShared = useCallback(async (rawCode: string) => {
    setShareBusy(true)
    setShareActionError(null)
    try {
      const code = extractShareCodeFromInput(rawCode)
      const data = await fetchSharedTimeline(code)
      if (!data) {
        setShareActionError('共有年表が見つかりません')
        return
      }
      setShareCode(code)
    } finally {
      setShareBusy(false)
    }
  }, [])

  const createShared = useCallback(async (name: string, yearStart: number, yearEnd: number) => {
    setShareBusy(true)
    setShareActionError(null)
    try {
      const code = await createAndJoinSharedTimeline(name, yearStart, yearEnd)
      setShareCode(code)
    } catch {
      setShareActionError('共有年表の作成に失敗しました')
      throw new Error('create failed')
    } finally {
      setShareBusy(false)
    }
  }, [])

  if (isShared && shared.loading) {
    return (
      <div className="app app-loading">
        <p>共有年表を読み込み中…</p>
      </div>
    )
  }

  if (isShared && shared.error && !shared.state) {
    return (
      <div className="app app-loading">
        <p className="form-error">{shared.error}</p>
        <button type="button" className="secondary-btn" onClick={leaveShared}>
          ローカルに戻る
        </button>
      </div>
    )
  }

  const chronologyName = isShared ? shared.state?.name ?? '共有年表' : local.active?.name ?? '年表'
  const yearStart = isShared ? shared.state?.yearStart ?? 1900 : local.active?.yearStart ?? 1900
  const yearEnd = isShared ? shared.state?.yearEnd ?? 2026 : local.active?.yearEnd ?? 2026
  const events = isShared ? shared.state?.events ?? [] : local.active?.events ?? []
  const genres = isShared ? shared.genres : localGenres
  const defaultGenreId = isShared ? shared.defaultGenreId : localDefaultGenreId
  const getGenre = isShared ? shared.getGenre : localGetGenre

  return (
    <div className="app">
      <header className="app-header">
        <h1>年表アプリ</h1>
        <p>
          {isShared
            ? '共有年表 — リンクを知っている人全員が同じデータを編集できます'
            : '年表ごとに表示する年の範囲を設定し、作品を正しい位置に配置します'}
        </p>
      </header>
      <main className="app-main">
        <aside className="sidebar">
          <ShareManager
            mode={isShared ? 'shared' : 'local'}
            shareCode={shareCode}
            shareName={shared.state?.name}
            syncStatus={shared.syncStatus}
            onCreateShared={createShared}
            onJoinShared={joinShared}
            onLeaveShared={leaveShared}
            busy={shareBusy}
            error={shareActionError}
          />

          {isShared ? (
            <section className="chronology-manager">
              <h2>年表</h2>
              <div className="share-chronology-summary">
                <span className="chronology-name">{chronologyName}</span>
                <span className="chronology-years">
                  {yearStart} — {yearEnd}
                </span>
                <span className="chronology-count">{events.length} 作品</span>
              </div>
              <ChronologySharedSettings
                name={chronologyName}
                yearStart={yearStart}
                yearEnd={yearEnd}
                onRename={shared.rename}
                onUpdateRange={shared.updateRange}
              />
            </section>
          ) : (
            <ChronologyManager
              chronologies={local.chronologies}
              activeId={local.activeId}
              onSelect={local.setActiveId}
              onCreate={local.createChronology}
              onRename={local.renameChronology}
              onUpdateRange={local.updateChronologyRange}
              onDelete={local.deleteChronology}
            />
          )}

          <GenreManager
            genres={genres}
            onAdd={isShared ? shared.addGenre : localAddGenre}
            onRemove={isShared ? shared.removeGenre : localRemoveGenre}
            onMove={isShared ? shared.moveGenre : localMoveGenre}
            eventCountByGenre={isShared ? shared.countByGenre : local.countByGenre}
            onReassignEvents={isShared ? shared.reassignGenre : local.reassignGenre}
            defaultGenreId={defaultGenreId}
          />
          <EventForm
            genres={genres}
            defaultGenreId={defaultGenreId}
            yearStart={yearStart}
            yearEnd={yearEnd}
            onSubmit={isShared ? shared.addEvent : local.addEvent}
          />
        </aside>
        <section className="timeline-section">
          <Timeline
            chronologyName={chronologyName}
            yearStart={yearStart}
            yearEnd={yearEnd}
            events={events}
            genres={genres}
            getGenre={getGenre}
            onRemove={isShared ? shared.removeEvent : local.removeEvent}
            onUpdate={isShared ? shared.updateEvent : local.updateEvent}
            onReorderGenres={isShared ? shared.reorderGenres : localReorderGenres}
          />
        </section>
      </main>
    </div>
  )
}

interface ChronologySharedSettingsProps {
  name: string
  yearStart: number
  yearEnd: number
  onRename: (name: string) => void
  onUpdateRange: (yearStart: number, yearEnd: number) => boolean
}

function ChronologySharedSettings({
  name,
  yearStart,
  yearEnd,
  onRename,
  onUpdateRange,
}: ChronologySharedSettingsProps) {
  const [editName, setEditName] = useState(name)
  const [editYearStart, setEditYearStart] = useState(String(yearStart))
  const [editYearEnd, setEditYearEnd] = useState(String(yearEnd))

  useEffect(() => {
    setEditName(name)
    setEditYearStart(String(yearStart))
    setEditYearEnd(String(yearEnd))
  }, [name, yearStart, yearEnd])

  const startNum = Number(editYearStart)
  const endNum = Number(editYearEnd)

  return (
    <div className="share-chronology-edit">
      <div className="form-row">
        <label htmlFor="shared-chronology-name">名前</label>
        <input
          id="shared-chronology-name"
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onBlur={() => onRename(editName)}
          maxLength={50}
        />
      </div>
      <div className="form-row-inline">
        <div className="form-row">
          <label htmlFor="shared-year-start">開始年</label>
          <input
            id="shared-year-start"
            type="number"
            value={editYearStart}
            onChange={(e) => setEditYearStart(e.target.value)}
            onBlur={() => onUpdateRange(startNum, endNum)}
          />
        </div>
        <div className="form-row">
          <label htmlFor="shared-year-end">終了年</label>
          <input
            id="shared-year-end"
            type="number"
            value={editYearEnd}
            onChange={(e) => setEditYearEnd(e.target.value)}
            onBlur={() => onUpdateRange(startNum, endNum)}
          />
        </div>
      </div>
    </div>
  )
}

export default App
