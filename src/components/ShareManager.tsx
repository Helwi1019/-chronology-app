import { useState, type FormEvent } from 'react'
import {
  DEFAULT_YEAR_END,
  DEFAULT_YEAR_START,
  MIN_YEAR,
  MAX_YEAR,
  isValidYearRange,
} from '../types'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  copyShareUrl,
  extractShareCodeFromInput,
  getShareUrl,
  isValidShareCode,
} from '../lib/shareCode'
import type { SyncStatus } from '../hooks/useSharedTimeline'

interface ShareManagerProps {
  mode: 'local' | 'shared'
  shareCode: string | null
  shareName?: string
  syncStatus?: SyncStatus
  onCreateShared: (name: string, yearStart: number, yearEnd: number) => Promise<void>
  onJoinShared: (shareCode: string) => Promise<void>
  onLeaveShared: () => void
  busy?: boolean
  error?: string | null
}

export function ShareManager({
  mode,
  shareCode,
  shareName,
  syncStatus,
  onCreateShared,
  onJoinShared,
  onLeaveShared,
  busy = false,
  error,
}: ShareManagerProps) {
  const [createName, setCreateName] = useState('')
  const [createYearStart, setCreateYearStart] = useState(String(DEFAULT_YEAR_START))
  const [createYearEnd, setCreateYearEnd] = useState(String(DEFAULT_YEAR_END))
  const [joinCode, setJoinCode] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const configured = isSupabaseConfigured()
  const createStart = Number(createYearStart)
  const createEnd = Number(createYearEnd)
  const createRangeValid = isValidYearRange(createStart, createEnd)
  const joinNormalized = extractShareCodeFromInput(joinCode)

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!createRangeValid || busy) return
    setLocalError(null)
    try {
      await onCreateShared(createName, createStart, createEnd)
      setCreateName('')
    } catch {
      setLocalError('共有年表の作成に失敗しました')
    }
  }

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault()
    if (!isValidShareCode(joinNormalized) || busy) return
    setLocalError(null)
    try {
      await onJoinShared(joinNormalized)
      setJoinCode('')
    } catch {
      setLocalError('参加できませんでした。コードを確認してください')
    }
  }

  const handleCopy = async () => {
    if (!shareCode) return
    const ok = await copyShareUrl(shareCode)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const syncLabel =
    syncStatus === 'saving'
      ? '保存中…'
      : syncStatus === 'saved'
        ? '同期済み'
        : syncStatus === 'error'
          ? '同期エラー'
          : ''

  return (
    <section className="share-manager">
      <h2>共有</h2>

      {!configured && (
        <p className="share-notice">
          共有機能を使うには Supabase の設定が必要です（README を参照）。
        </p>
      )}

      {configured && mode === 'shared' && shareCode && (
        <div className="share-active">
          <p className="share-active-label">共有中</p>
          <p className="share-active-name">{shareName ?? '共有年表'}</p>
          <div className="share-code-row">
            <code className="share-code">{shareCode}</code>
            {syncLabel && (
              <span className={`share-sync share-sync-${syncStatus}`}>{syncLabel}</span>
            )}
          </div>
          <p className="share-url-hint">このリンクを共有すると、同じ年表を編集できます。</p>
          <input
            className="share-url-input"
            readOnly
            value={getShareUrl(shareCode)}
            onFocus={(e) => e.target.select()}
          />
          <div className="share-active-actions">
            <button type="button" className="secondary-btn" onClick={() => void handleCopy()}>
              {copied ? 'コピーしました' : 'リンクをコピー'}
            </button>
            <button type="button" className="chronology-action-btn" onClick={onLeaveShared}>
              ローカルに戻る
            </button>
          </div>
        </div>
      )}

      {configured && mode === 'local' && (
        <>
          <form className="share-create-form" onSubmit={(e) => void handleCreate(e)}>
            <p className="share-form-desc">新しい共有年表を作成し、リンクを配ります。</p>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="共有年表の名前"
              maxLength={50}
            />
            <div className="form-row-inline">
              <div className="form-row">
                <label htmlFor="share-year-start">開始年</label>
                <input
                  id="share-year-start"
                  type="number"
                  value={createYearStart}
                  onChange={(e) => setCreateYearStart(e.target.value)}
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                />
              </div>
              <div className="form-row">
                <label htmlFor="share-year-end">終了年</label>
                <input
                  id="share-year-end"
                  type="number"
                  value={createYearEnd}
                  onChange={(e) => setCreateYearEnd(e.target.value)}
                  min={MIN_YEAR}
                  max={MAX_YEAR}
                />
              </div>
            </div>
            <button type="submit" className="secondary-btn" disabled={!createRangeValid || busy}>
              共有年表を作成
            </button>
          </form>

          <form className="share-join-form" onSubmit={(e) => void handleJoin(e)}>
            <p className="share-form-desc">共有コードまたはリンクから参加します。</p>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="例: abc12xyz または URL"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="secondary-btn"
              disabled={!isValidShareCode(joinNormalized) || busy}
            >
              参加
            </button>
          </form>
        </>
      )}

      {(error || localError) && <p className="form-error">{error ?? localError}</p>}
    </section>
  )
}
