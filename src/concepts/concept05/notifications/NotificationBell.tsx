import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { getConcept05Project } from '@/concepts/concept05/roleJourney/projectStore'
import { cn } from '@/lib/utils'
import { groupNotifications } from './grouping'
import { notificationHref, NOTIFICATION_TYPE_LABEL } from './navigation'
import { useConcept05Notifications } from './notificationStore'
import type { Concept05Notification, Concept05NotificationFilter } from './types'

function timeLabel(iso: string) {
  const d = new Date(iso)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

function NotificationRow({
  item,
  onOpen,
  onMarkRead,
}: {
  item: Concept05Notification
  onOpen: (n: Concept05Notification) => void
  onMarkRead: (id: string) => void
}) {
  const project = getConcept05Project(item.projectId)
  const unread = !item.readAt

  return (
    <div
      className={cn(
        'group flex w-full items-start gap-2 border-b border-[#EEEFF1] px-3 py-2.5 text-left last:border-b-0',
        unread ? 'bg-[#FAFAFA]' : 'bg-white',
      )}
    >
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={() => onOpen(item)}
      >
        <div className="flex items-center gap-1.5">
          {unread ? (
            <span className="mt-px size-1.5 shrink-0 rounded-full bg-[#303741]" aria-hidden />
          ) : (
            <span className="mt-px size-1.5 shrink-0" aria-hidden />
          )}
          <span className="truncate text-[12px] font-medium text-[#303741]">{item.title}</span>
        </div>
        <div className="mt-0.5 pl-3 text-[11px] text-[#6B7280]">
          {project?.name ?? item.projectId}
          <span className="mx-1 text-[#D1D5DB]">·</span>
          {NOTIFICATION_TYPE_LABEL[item.type]}
          <span className="mx-1 text-[#D1D5DB]">·</span>
          {timeLabel(item.createdAt)}
        </div>
        <p className="mt-1 line-clamp-2 pl-3 text-[12px] leading-[18px] text-[#4B5563]">
          {item.description}
        </p>
      </button>
      {unread ? (
        <button
          type="button"
          className="shrink-0 rounded px-1.5 py-1 text-[11px] text-[#6B7280] opacity-0 hover:bg-[#F3F4F6] hover:text-[#303741] group-hover:opacity-100 focus-visible:opacity-100"
          onClick={(e) => {
            e.stopPropagation()
            onMarkRead(item.id)
          }}
        >
          标为已读
        </button>
      ) : null}
    </div>
  )
}

/** Compact notification entry for Concept 05 header only. */
export function NotificationBell() {
  const navigate = useNavigate()
  const { notifications, unreadCount, markRead, markAllRead } = useConcept05Notifications()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Concept05NotificationFilter>('all')
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.readAt) : notifications
  const groups = groupNotifications(visible)

  const openNotification = (n: Concept05Notification) => {
    markRead(n.id)
    setOpen(false)
    navigate(notificationHref(n))
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={unreadCount > 0 ? `通知，${unreadCount} 条未读` : '通知'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative inline-flex size-9 items-center justify-center rounded-lg text-[#6B7280] transition-colors',
          'hover:bg-[#F3F4F6] hover:text-[#303741]',
          open && 'bg-[#F3F4F6] text-[#303741]',
        )}
      >
        <Bell className="size-4" />
        {unreadCount > 0 ? (
          <span className="absolute right-1.5 top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#303741] px-0.5 text-[9px] font-medium leading-none text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="通知"
          className="absolute right-0 top-[calc(100%+6px)] z-50 w-[380px] overflow-hidden rounded-lg border border-[#E3E7EA] bg-white shadow-[0_8px_24px_rgba(16,24,40,0.12)]"
        >
          <div className="flex items-center justify-between border-b border-[#E3E7EA] px-3 py-2.5">
            <h2 className="text-[13px] font-semibold text-[#303741]">通知</h2>
            <button
              type="button"
              className="text-[11px] text-[#6B7280] hover:text-[#303741] disabled:opacity-40"
              disabled={unreadCount === 0}
              onClick={() => markAllRead()}
            >
              全部标为已读
            </button>
          </div>

          <div className="flex gap-1 border-b border-[#E3E7EA] px-3 py-2">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'unread', label: '未读' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'rounded px-2 py-1 text-[12px] transition-colors',
                  filter === tab.id
                    ? 'bg-[#303741] text-white'
                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#303741]',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            {groups.length === 0 ? (
              <p className="px-3 py-8 text-center text-[12px] text-[#8A95A0]">暂无通知</p>
            ) : (
              groups.map((group) => (
                <section key={group.key}>
                  <div className="sticky top-0 bg-[#F7F7F8] px-3 py-1.5 text-[11px] font-medium text-[#8A95A0]">
                    {group.label}
                  </div>
                  {group.items.map((item) => (
                    <NotificationRow
                      key={item.id}
                      item={item}
                      onOpen={openNotification}
                      onMarkRead={markRead}
                    />
                  ))}
                </section>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
