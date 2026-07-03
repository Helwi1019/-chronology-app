import { useState, type FormEvent } from 'react'
import { type Genre } from '../types'

interface EventFormProps {
  genres: Genre[]
  defaultGenreId: string
  yearStart: number
  yearEnd: number
  onSubmit: (input: {
    year: number
    month?: number
    title: string
    author: string
    description: string
    genreId: string
  }) => void
}

const MONTHS = [
  { value: '', label: '指定なし' },
  ...Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1}月`,
  })),
]

export function EventForm({ genres, defaultGenreId, yearStart, yearEnd, onSubmit }: EventFormProps) {
  const [year, setYear] = useState('')
  const [month, setMonth] = useState('')
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [description, setDescription] = useState('')
  const [genreId, setGenreId] = useState(defaultGenreId)

  const yearNum = Number(year)
  const isYearValid =
    year !== '' && Number.isInteger(yearNum) && yearNum >= yearStart && yearNum <= yearEnd

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!isYearValid || !title.trim()) return
    onSubmit({
      year: yearNum,
      month: month ? Number(month) : undefined,
      title,
      author,
      description,
      genreId,
    })
    setTitle('')
    setAuthor('')
    setDescription('')
  }

  return (
    <form className="event-form" onSubmit={handleSubmit}>
      <h2>作品を追加</h2>
      <div className="form-row-inline">
        <div className="form-row">
          <label htmlFor="event-year">年</label>
          <input
            id="event-year"
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder={`${yearStart}〜${yearEnd}`}
            min={yearStart}
            max={yearEnd}
            required
          />
        </div>
        <div className="form-row">
          <label htmlFor="event-month">月（任意）</label>
          <select
            id="event-month"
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
        <label htmlFor="event-title">作品名</label>
        <input
          id="event-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="例：吾輩は猫である"
          maxLength={100}
          required
        />
      </div>
      <div className="form-row">
        <label htmlFor="event-author">作者名</label>
        <input
          id="event-author"
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="例：夏目漱石"
          maxLength={80}
        />
      </div>
      <div className="form-row">
        <label htmlFor="event-description">説明（任意）</label>
        <textarea
          id="event-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="例：代表作。近代文学の起点的な作品。"
          maxLength={500}
          rows={3}
        />
      </div>
      <div className="form-row">
        <label htmlFor="event-genre">ジャンル</label>
        <select
          id="event-genre"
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
      <button type="submit" disabled={!isYearValid || !title.trim()}>
        追加する
      </button>
    </form>
  )
}
