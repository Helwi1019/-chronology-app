import { useState, type FormEvent } from 'react'
import { type Genre, type TimelineEvent } from '../types'

const MONTHS = [
  { value: '', label: '指定なし' },
  ...Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1}月`,
  })),
]

interface EventEditModalProps {
  event: TimelineEvent
  genres: Genre[]
  yearStart: number
  yearEnd: number
  onSave: (id: string, input: Omit<TimelineEvent, 'id'>) => void
  onClose: () => void
}

export function EventEditModal({
  event,
  genres,
  yearStart,
  yearEnd,
  onSave,
  onClose,
}: EventEditModalProps) {
  const [year, setYear] = useState(String(event.year))
  const [month, setMonth] = useState(event.month ? String(event.month) : '')
  const [title, setTitle] = useState(event.title)
  const [author, setAuthor] = useState(event.author)
  const [description, setDescription] = useState(event.description)
  const [genreId, setGenreId] = useState(event.genreId)

  const yearNum = Number(year)
  const isYearValid =
    year !== '' && Number.isInteger(yearNum) && yearNum >= yearStart && yearNum <= yearEnd

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!isYearValid || !title.trim()) return
    onSave(event.id, {
      year: yearNum,
      month: month ? Number(month) : undefined,
      title,
      author,
      description,
      genreId,
    })
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>作品を編集</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-row-inline">
            <div className="form-row">
              <label htmlFor="edit-year">年</label>
              <input
                id="edit-year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                min={yearStart}
                max={yearEnd}
                required
              />
            </div>
            <div className="form-row">
              <label htmlFor="edit-month">月（任意）</label>
              <select
                id="edit-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {MONTHS.map((m) => (
                  <option key={m.value || 'none'} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {year !== '' && !isYearValid && (
            <p className="form-error">
              年は {yearStart} 〜 {yearEnd} の範囲で入力してください
            </p>
          )}
          <div className="form-row">
            <label htmlFor="edit-title">作品名</label>
            <input
              id="edit-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
            />
          </div>
          <div className="form-row">
            <label htmlFor="edit-author">作者名</label>
            <input
              id="edit-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={80}
            />
          </div>
          <div className="form-row">
            <label htmlFor="edit-description">説明（任意）</label>
            <textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
            />
          </div>
          <div className="form-row">
            <label htmlFor="edit-genre">ジャンル</label>
            <select
              id="edit-genre"
              value={genreId}
              onChange={(e) => setGenreId(e.target.value)}
            >
              {genres.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              キャンセル
            </button>
            <button type="submit" disabled={!isYearValid || !title.trim()}>
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
