import { DoorOpen, LoaderCircle, Plus, RotateCcw, SearchX, WifiOff } from 'lucide-react'
import { useId } from 'react'
import './room-list-status.css'

export type RoomListStatusKind = 'loading' | 'empty' | 'filtered-empty' | 'connection-lost'

type RoomListStatusBaseProps = {
  className?: string
}

export type RoomListStatusProps =
  | (RoomListStatusBaseProps & { status: 'loading' })
  | (RoomListStatusBaseProps & { status: 'empty'; onCreateRoom: () => void })
  | (RoomListStatusBaseProps & { status: 'filtered-empty'; onClearFilters: () => void })
  | (RoomListStatusBaseProps & { status: 'connection-lost'; onRetry: () => void })

const statusContent = {
  loading: {
    title: 'Loading rooms',
    description: 'Please wait while the room list loads.',
  },
  empty: {
    title: 'No rooms yet',
    description: 'Create a room to get started.',
  },
  'filtered-empty': {
    title: 'No rooms match your filters',
    description: 'Clear your filters to see all available rooms.',
  },
  'connection-lost': {
    title: 'Connection lost',
    description: 'Rooms could not be loaded. Check your connection and try again.',
  },
} as const

export function RoomListStatus(props: RoomListStatusProps) {
  const titleId = useId()
  const { status, className = '' } = props
  const Icon = status === 'loading'
    ? LoaderCircle
    : status === 'empty'
      ? DoorOpen
      : status === 'filtered-empty'
        ? SearchX
        : WifiOff

  const action = status === 'empty'
    ? { label: 'Create Room', icon: Plus, onClick: props.onCreateRoom }
    : status === 'filtered-empty'
      ? { label: 'Clear filters', icon: RotateCcw, onClick: props.onClearFilters }
      : status === 'connection-lost'
        ? { label: 'Retry', icon: RotateCcw, onClick: props.onRetry }
        : null

  return (
    <section
      className={`room-list-status room-list-status--${status}${className ? ` ${className}` : ''}`}
      aria-labelledby={titleId}
      aria-live="polite"
      aria-busy={status === 'loading'}
    >
      <span className="room-list-status__icon" aria-hidden="true">
        <Icon size={34} strokeWidth={1.8} />
      </span>
      <h2 id={titleId} className="room-list-status__title">{statusContent[status].title}</h2>
      <p className="room-list-status__description">{statusContent[status].description}</p>
      {action && (
        <button className="room-list-status__action" type="button" onClick={action.onClick}>
          <action.icon size={16} aria-hidden="true" />
          {action.label}
        </button>
      )}
    </section>
  )
}
