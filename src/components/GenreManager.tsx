import { useState, type FormEvent } from 'react'
import { type Genre } from '../types'

interface GenreManagerProps {
  genres: Genre[]
  onAdd: (name: string, color: string) => void
  onRemove: (id: string) => void
  onMove: (id: string, direction: 'up' | 'down') => void
  eventCountByGenre: (id: string) => number
  onReassignEvents: (fromGenreId: string, toGenreId: string) => void
  defaultGenreId: string
}

const PRESET_COLORS = [
  '#4f9cf9',
  '#f87171',
  '#34d399',
  '#fbbf24',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#f472b6',
]

export function GenreManager({
  genres,
  onAdd,
  onRemove,
  onMove,
  eventCountByGenre,
  onReassignEvents,
  defaultGenreId,
}: GenreManagerProps) {
  const [name, setName] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onAdd(name, color)
    setName('')
  }

  const handleRemove = (genre: Genre) => {
    if (genre.id === defaultGenreId) return
    const count = eventCountByGenre(genre.id)
    if (count > 0) {
      onReassignEvents(genre.id, defaultGenreId)
    }
    onRemove(genre.id)
  }

  return (
    <section className="genre-manager">
      <h2>ジャンル</h2>
      <form className="genre-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label htmlFor="genre-name">名前</label>
          <input
            id="genre-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：政治"
            maxLength={30}
          />
        </div>
        <div className="form-row">
          <label htmlFor="genre-color">色</label>
          <div className="color-input-row">
            <input
              id="genre-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            <div className="color-presets">
              {PRESET_COLORS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`color-preset${color === preset ? ' active' : ''}`}
                  style={{ background: preset }}
                  onClick={() => setColor(preset)}
                  aria-label={`色 ${preset}`}
                />
              ))}
            </div>
          </div>
        </div>
        <button type="submit" className="secondary-btn" disabled={!name.trim()}>
          ジャンルを追加
        </button>
      </form>
      <p className="genre-order-hint">↑↓ で年表の左→右の並び順を変更</p>
      <ul className="genre-list">
        {genres.map((genre, index) => (
          <li key={genre.id} className="genre-item">
            <div className="genre-move-btns">
              <button
                type="button"
                className="genre-move-btn"
                onClick={() => onMove(genre.id, 'up')}
                disabled={index === 0}
                aria-label={`「${genre.name}」を上へ`}
              >
                ↑
              </button>
              <button
                type="button"
                className="genre-move-btn"
                onClick={() => onMove(genre.id, 'down')}
                disabled={index === genres.length - 1}
                aria-label={`「${genre.name}」を下へ`}
              >
                ↓
              </button>
            </div>
            <span className="genre-swatch" style={{ background: genre.color }} />
            <span className="genre-name">{genre.name}</span>
            {genre.id !== defaultGenreId && (
              <button
                type="button"
                className="genre-remove"
                onClick={() => handleRemove(genre)}
                aria-label={`「${genre.name}」を削除`}
              >
                削除
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
