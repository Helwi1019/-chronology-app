import { useState, type FormEvent } from 'react'
import {
  type Chronology,
  DEFAULT_YEAR_START,
  DEFAULT_YEAR_END,
  MIN_YEAR,
  MAX_YEAR,
  isValidYearRange,
} from '../types'

interface ChronologyManagerProps {
  chronologies: Chronology[]
  activeId: string
  onSelect: (id: string) => void
  onCreate: (name: string, yearStart: number, yearEnd: number) => void
  onRename: (id: string, name: string) => void
  onUpdateRange: (id: string, yearStart: number, yearEnd: number) => boolean
  onDelete: (id: string) => void
}

export function ChronologyManager({
  chronologies,
  activeId,
  onSelect,
  onCreate,
  onRename,
  onUpdateRange,
  onDelete,
}: ChronologyManagerProps) {
  const [newName, setNewName] = useState('')
  const [newYearStart, setNewYearStart] = useState(String(DEFAULT_YEAR_START))
  const [newYearEnd, setNewYearEnd] = useState(String(DEFAULT_YEAR_END))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [rangeEditId, setRangeEditId] = useState<string | null>(null)
  const [editYearStart, setEditYearStart] = useState('')
  const [editYearEnd, setEditYearEnd] = useState('')

  const newStartNum = Number(newYearStart)
  const newEndNum = Number(newYearEnd)
  const isNewRangeValid = isValidYearRange(newStartNum, newEndNum)

  const editStartNum = Number(editYearStart)
  const editEndNum = Number(editYearEnd)
  const isEditRangeValid = isValidYearRange(editStartNum, editEndNum)

  const handleCreate = (e: FormEvent) => {
    e.preventDefault()
    if (!isNewRangeValid) return
    onCreate(newName, newStartNum, newEndNum)
    setNewName('')
  }

  const startEdit = (c: Chronology) => {
    setEditingId(c.id)
    setEditName(c.name)
  }

  const commitEdit = (id: string) => {
    onRename(id, editName)
    setEditingId(null)
    setEditName('')
  }

  const startRangeEdit = (c: Chronology) => {
    setRangeEditId(c.id)
    setEditYearStart(String(c.yearStart))
    setEditYearEnd(String(c.yearEnd))
  }

  const commitRangeEdit = (id: string) => {
    if (!isEditRangeValid) return
    if (onUpdateRange(id, editStartNum, editEndNum)) {
      setRangeEditId(null)
    }
  }

  return (
    <section className="chronology-manager">
      <h2>年表</h2>
      <ul className="chronology-list">
        {chronologies.map((c) => (
          <li key={c.id} className={`chronology-item${c.id === activeId ? ' active' : ''}`}>
            {editingId === c.id ? (
              <input
                className="chronology-edit-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onBlur={() => commitEdit(c.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit(c.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                autoFocus
              />
            ) : rangeEditId === c.id ? (
              <div className="chronology-range-edit">
                <div className="form-row-inline">
                  <div className="form-row">
                    <label>開始年</label>
                    <input
                      type="number"
                      value={editYearStart}
                      onChange={(e) => setEditYearStart(e.target.value)}
                      min={MIN_YEAR}
                      max={MAX_YEAR}
                    />
                  </div>
                  <div className="form-row">
                    <label>終了年</label>
                    <input
                      type="number"
                      value={editYearEnd}
                      onChange={(e) => setEditYearEnd(e.target.value)}
                      min={MIN_YEAR}
                      max={MAX_YEAR}
                    />
                  </div>
                </div>
                {!isEditRangeValid && editYearStart !== '' && editYearEnd !== '' && (
                  <p className="form-error">開始年 &lt; 終了年 で入力してください</p>
                )}
                <div className="chronology-range-edit-actions">
                  <button
                    type="button"
                    className="chronology-action-btn"
                    onClick={() => commitRangeEdit(c.id)}
                    disabled={!isEditRangeValid}
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    className="chronology-action-btn"
                    onClick={() => setRangeEditId(null)}
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="chronology-select"
                onClick={() => onSelect(c.id)}
                onDoubleClick={() => startEdit(c)}
              >
                <span className="chronology-select-main">
                  <span className="chronology-name">{c.name}</span>
                  <span className="chronology-years">
                    {c.yearStart} — {c.yearEnd}
                  </span>
                </span>
                <span className="chronology-count">{c.events.length}</span>
              </button>
            )}
            {editingId !== c.id && rangeEditId !== c.id && (
              <div className="chronology-actions">
                <button
                  type="button"
                  className="chronology-action-btn"
                  onClick={() => startEdit(c)}
                  aria-label={`「${c.name}」の名前を変更`}
                >
                  編集
                </button>
                <button
                  type="button"
                  className="chronology-action-btn"
                  onClick={() => startRangeEdit(c)}
                  aria-label={`「${c.name}」の年範囲を変更`}
                >
                  範囲
                </button>
                {chronologies.length > 1 && (
                  <button
                    type="button"
                    className="chronology-action-btn danger"
                    onClick={() => onDelete(c.id)}
                    aria-label={`「${c.name}」を削除`}
                  >
                    削除
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <form className="chronology-create-form" onSubmit={handleCreate}>
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="新しい年表の名前"
          maxLength={50}
        />
        <div className="form-row-inline">
          <div className="form-row">
            <label htmlFor="new-year-start">開始年</label>
            <input
              id="new-year-start"
              type="number"
              value={newYearStart}
              onChange={(e) => setNewYearStart(e.target.value)}
              min={MIN_YEAR}
              max={MAX_YEAR}
              required
            />
          </div>
          <div className="form-row">
            <label htmlFor="new-year-end">終了年</label>
            <input
              id="new-year-end"
              type="number"
              value={newYearEnd}
              onChange={(e) => setNewYearEnd(e.target.value)}
              min={MIN_YEAR}
              max={MAX_YEAR}
              required
            />
          </div>
        </div>
        {newYearStart !== '' && newYearEnd !== '' && !isNewRangeValid && (
          <p className="form-error">開始年 &lt; 終了年 で入力してください</p>
        )}
        <button type="submit" className="secondary-btn" disabled={!isNewRangeValid}>
          年表を追加
        </button>
      </form>
    </section>
  )
}
