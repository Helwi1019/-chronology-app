import { type Genre, type TimelineEvent, formatEventDate } from '../types'

interface EventDetailModalProps {
  event: TimelineEvent
  genre: Genre
  onEdit: () => void
  onRemove: () => void
  onClose: () => void
}

export function EventDetailModal({
  event,
  genre,
  onEdit,
  onRemove,
  onClose,
}: EventDetailModalProps) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal event-detail-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{event.title}</h3>
        <dl className="event-detail-list">
          <div className="event-detail-row">
            <dt>日付</dt>
            <dd>{formatEventDate(event.year, event.month)}</dd>
          </div>
          <div className="event-detail-row">
            <dt>ジャンル</dt>
            <dd>
              <span className="genre-swatch" style={{ background: genre.color }} />
              {genre.name}
            </dd>
          </div>
          {event.author && (
            <div className="event-detail-row">
              <dt>作者</dt>
              <dd>{event.author}</dd>
            </div>
          )}
          {event.description && (
            <div className="event-detail-row">
              <dt>説明</dt>
              <dd>{event.description}</dd>
            </div>
          )}
        </dl>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            閉じる
          </button>
          <button type="button" className="danger-btn" onClick={onRemove}>
            削除
          </button>
          <button type="button" className="primary-btn" onClick={onEdit}>
            編集
          </button>
        </div>
      </div>
    </div>
  )
}
