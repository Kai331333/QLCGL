import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDeadline(iso: string) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso === '—' || !iso ? '—' : iso
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

/** Prototype "today" for consistent deadline math. */
export const PROTOTYPE_TODAY = new Date('2026-11-09T00:00:00')

export function daysUntil(iso: string, today = PROTOTYPE_TODAY) {
  const target = new Date(`${iso}T00:00:00`)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}
