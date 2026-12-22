export const DAY = 86400000
export const HOUR = 3600000

const pad = n => String(n).padStart(2, '0')

export function toDateKey(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function noonOf(dateKey) {
  return new Date(dateKey + 'T12:00:00').toISOString()
}

export function shiftDateKey(dateKey, days) {
  const d = new Date(dateKey + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return toDateKey(d)
}

// Calendar days, not elapsed 24h blocks: an event logged at noon is "1 day ago" the next morning.
export function daysBetween(from, to = Date.now()) {
  const a = new Date(toDateKey(from) + 'T12:00:00')
  const b = new Date(toDateKey(to) + 'T12:00:00')
  return Math.round((b - a) / DAY)
}

export function toLocalInput(ts) {
  const d = new Date(ts)
  return `${toDateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function getItemEvents(allEvents, itemId) {
  return allEvents
    .filter(e => e.itemId === itemId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
}

// A cycle on an open-tracked item is its replacement date, so using the product must not restart it.
export function getCycleEvents(allEvents, item) {
  const events = getItemEvents(allEvents, item.id)
  return item.trackOpen ? events.filter(e => e.type === 'new') : events
}

export function getLastEvent(allEvents, itemId) {
  return getItemEvents(allEvents, itemId)[0] || null
}

export function formatDaysAgo(ts) {
  const days = daysBetween(ts)
  if (days < 0) return `${-days}일 후`
  if (days === 0) return '오늘'
  if (days === 1) return '어제'
  return `${days}일 전`
}

export function formatDuration(ms) {
  const mins = Math.floor(ms / 60000)
  const hrs = Math.floor(ms / HOUR)
  if (mins < 60) return `${mins}분`
  const remMin = mins % 60
  return remMin ? `${hrs}시간 ${remMin}분` : `${hrs}시간`
}

export function formatClock(ms) {
  return `${pad(Math.floor(ms / HOUR))}:${pad(Math.floor((ms % HOUR) / 60000))}:${pad(Math.floor((ms % 60000) / 1000))}`
}

export function formatDate(ts) {
  const d = new Date(ts)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleDateString('ko-KR', {
    ...(sameYear ? {} : { year: 'numeric' }),
    month: 'long', day: 'numeric', weekday: 'short',
  })
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}
