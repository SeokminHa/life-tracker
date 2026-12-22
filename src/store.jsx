import { createContext, useContext, useState, useMemo, useEffect, useRef } from 'react'
import { DAY, noonOf, toDateKey } from './utils.js'

const StoreContext = createContext(null)
const STORAGE_KEY = 'life-tracker-data'
const SNAPSHOT_KEY = 'life-tracker-snapshot'
const CORRUPT_KEY = 'life-tracker-corrupt'
const LAST_OPEN_KEY = 'life-tracker-last-open'
const LAST_BACKUP_KEY = 'life-tracker-last-backup'

const DEFAULT_DATA = {
  categories: [
    { id: 'cat-food', name: '음식', icon: '🍽️', color: '#FF6B6B' },
    { id: 'cat-beauty', name: '뷰티', icon: '🧖', color: '#E991C5' },
    { id: 'cat-daily', name: '일상', icon: '📋', color: '#4ECDC4' },
  ],
  items: [],
  events: [],
  fasting: { state: null, stateTime: null, goalHours: 16, periods: [] },
}

function genId() {
  return crypto.randomUUID()
}

const isTime = t => typeof t === 'string' && !Number.isNaN(Date.parse(t))
const isRecord = r => !!r && typeof r === 'object' && typeof r.id === 'string'
const isPeriod = p => !!p && isTime(p.start) && isTime(p.end)

// An event belongs to a calendar day, so it must not move when the phone changes time zone.
function anchorToDay(e) {
  const date = e.date || toDateKey(e.timestamp)
  return { ...e, date, timestamp: toDateKey(e.timestamp) === date ? e.timestamp : noonOf(date) }
}

// One malformed record would crash every screen, so drop it here and report that we did.
function normalize(raw) {
  if (!raw || ![raw.categories, raw.items, raw.events].every(Array.isArray)) return null
  const { lastMealTime, ...rest } = raw.fasting || {}
  const fasting = { ...DEFAULT_DATA.fasting, ...rest }
  if (lastMealTime && !fasting.state) {
    fasting.state = 'fasting'
    fasting.stateTime = lastMealTime
  }
  if (!fasting.state || !isTime(fasting.stateTime)) {
    fasting.state = null
    fasting.stateTime = null
  }
  if (!(fasting.goalHours > 0)) fasting.goalHours = DEFAULT_DATA.fasting.goalHours

  const periods = Array.isArray(fasting.periods) ? fasting.periods : []
  fasting.periods = periods.filter(isPeriod).map(p => ({
    ...p,
    id: p.id || genId(),
    date: p.date || toDateKey(p.end),
    duration: new Date(p.end) - new Date(p.start),
  }))
  const data = {
    ...raw,
    categories: raw.categories.filter(isRecord),
    items: raw.items.filter(isRecord),
    events: raw.events.filter(e => isRecord(e) && isTime(e.timestamp)).map(anchorToDay),
    fasting,
  }
  const count = d => d.categories.length + d.items.length + d.events.length
  return { data, intact: count(data) === count(raw) && fasting.periods.length === periods.length }
}

function parse(json) {
  try {
    return normalize(JSON.parse(json))
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function resetIfAbandoned(data) {
  const { state, stateTime } = data.fasting
  if (!state) return data
  const lastOpen = Number(localStorage.getItem(LAST_OPEN_KEY)) || new Date(stateTime).getTime()
  if (Date.now() - lastOpen <= DAY) return data
  return { ...data, fasting: { ...data.fasting, state: null, stateTime: null } }
}

function load() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return { data: structuredClone(DEFAULT_DATA), notice: null }

  let snapshot = null
  try { snapshot = JSON.parse(localStorage.getItem(SNAPSHOT_KEY)) } catch {}

  const parsed = parse(raw)
  if (parsed) {
    const today = toDateKey(Date.now())
    if (!parsed.intact) write(CORRUPT_KEY, raw)
    else if (snapshot?.date !== today) write(SNAPSHOT_KEY, JSON.stringify({ date: today, json: raw }))
    return { data: parsed.data, notice: null }
  }

  const recovered = parse(snapshot?.json)
  if (!write(CORRUPT_KEY, raw) && !recovered) {
    localStorage.removeItem(SNAPSHOT_KEY)
    write(CORRUPT_KEY, raw)
  }
  return {
    data: recovered ? recovered.data : structuredClone(DEFAULT_DATA),
    notice: recovered
      ? '저장된 데이터가 손상되어 최근 자동 백업으로 복구했어요'
      : '저장된 데이터를 읽지 못했어요. 설정에서 백업 파일을 불러와 주세요',
  }
}

function makePeriod(start, end) {
  return { id: genId(), start, end, duration: new Date(end) - new Date(start), date: toDateKey(end) }
}

function keepLongestPerDay(periods, period) {
  const idx = periods.findIndex(p => p.date === period.date)
  if (idx < 0) return [...periods, period]
  if (periods[idx].duration >= period.duration) return periods
  return periods.map((p, i) => i === idx ? period : p)
}

export function StoreProvider({ children }) {
  const [initial] = useState(load)
  const [data, setData] = useState(initial.data)
  const [toast, setToast] = useState(initial.notice ? { id: genId(), text: initial.notice } : null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [lastBackup, setLastBackup] = useState(() => Number(localStorage.getItem(LAST_BACKUP_KEY)) || null)
  const dataRef = useRef(initial.data)

  const actions = useMemo(() => {
    const commit = (next) => {
      dataRef.current = next
      setData(next)
      const json = JSON.stringify(next)
      let saved = write(STORAGE_KEY, json)
      if (!saved) {
        localStorage.removeItem(SNAPSHOT_KEY)
        saved = write(STORAGE_KEY, json)
      }
      setSaveFailed(!saved)
      return saved
    }

    // Undo restores the whole previous state, so any later change has to retire it.
    const persist = (updater, undoText = null) => {
      const prev = dataRef.current
      const saved = commit(updater(prev))
      setToast(saved && undoText ? { id: genId(), text: undoText, prev } : null)
    }

    const setFasting = (updater, undoText) =>
      persist(d => ({ ...d, fasting: { ...d.fasting, ...updater(d.fasting) } }), undoText)

    return {
      notify(text) {
        setToast({ id: genId(), text })
      },

      dismissToast(id) {
        setToast(t => t?.id === id ? null : t)
      },

      undo(prev) {
        commit(prev)
        setToast(null)
      },

      addCategory(name, icon, color) {
        persist(d => ({ ...d, categories: [...d.categories, { id: genId(), name, icon, color }] }))
      },

      updateCategory(id, updates) {
        persist(d => ({ ...d, categories: d.categories.map(c => c.id === id ? { ...c, ...updates } : c) }))
      },

      deleteCategory(id) {
        persist(d => {
          const itemIds = new Set(d.items.filter(i => i.categoryId === id).map(i => i.id))
          return {
            ...d,
            categories: d.categories.filter(c => c.id !== id),
            items: d.items.filter(i => i.categoryId !== id),
            events: d.events.filter(e => !itemIds.has(e.itemId)),
          }
        }, '카테고리를 삭제했어요')
      },

      addItem(categoryId, name, currentProduct = '', color = '', trackOpen = false, cycleDays = 0) {
        persist(d => ({
          ...d,
          items: [...d.items, { id: genId(), categoryId, name, currentProduct, color, trackOpen, cycleDays, createdAt: new Date().toISOString() }],
        }))
      },

      updateItem(id, updates) {
        persist(d => ({ ...d, items: d.items.map(i => i.id === id ? { ...i, ...updates } : i) }))
      },

      deleteItem(id) {
        persist(d => ({
          ...d,
          items: d.items.filter(i => i.id !== id),
          events: d.events.filter(e => e.itemId !== id),
        }), '항목을 삭제했어요')
      },

      reorderItem(itemId, newCatPosition) {
        persist(d => {
          const items = [...d.items]
          const fromIdx = items.findIndex(i => i.id === itemId)
          if (fromIdx === -1) return d
          const [item] = items.splice(fromIdx, 1)
          const sameCat = items.filter(i => i.categoryId === item.categoryId)
          if (newCatPosition >= sameCat.length) {
            const lastIdx = sameCat.length > 0 ? items.indexOf(sameCat[sameCat.length - 1]) + 1 : items.length
            items.splice(lastIdx, 0, item)
          } else {
            items.splice(items.indexOf(sameCat[newCatPosition]), 0, item)
          }
          return { ...d, items }
        })
      },

      logEvent(itemId, dateKey, memo = '', type = 'use') {
        const name = dataRef.current.items.find(i => i.id === itemId)?.name
        const day = dateKey === toDateKey(Date.now()) ? '오늘' : `${Number(dateKey.slice(5, 7))}월 ${Number(dateKey.slice(8))}일`
        persist(d => ({
          ...d,
          events: [...d.events, { id: genId(), itemId, date: dateKey, timestamp: noonOf(dateKey), memo, type }],
        }), `${name} · ${day} 기록했어요`)
      },

      updateEvent(id, updates) {
        persist(d => ({ ...d, events: d.events.map(e => e.id === id ? { ...e, ...updates } : e) }))
      },

      deleteEvent(id) {
        persist(d => ({ ...d, events: d.events.filter(e => e.id !== id) }), '기록을 삭제했어요')
      },

      endMeal() {
        setFasting(() => ({ state: 'fasting', stateTime: new Date().toISOString() }), '공복 시작')
      },

      updateFastingStart(start) {
        if (dataRef.current.fasting.state !== 'fasting') return
        setFasting(() => ({ stateTime: start }), '공복 시작 시간을 바꿨어요')
      },

      startEating() {
        const now = new Date().toISOString()
        setFasting(f => ({
          state: 'eating',
          stateTime: now,
          periods: f.state === 'fasting' ? keepLongestPerDay(f.periods, makePeriod(f.stateTime, now)) : f.periods,
        }), '공복 종료')
      },

      addFastingPeriod(start, end) {
        const { periods } = dataRef.current.fasting
        const next = keepLongestPerDay(periods, makePeriod(start, end))
        if (next === periods) {
          setToast({ id: genId(), text: '그날 더 긴 기록이 있어서 추가하지 않았어요' })
          return
        }
        setFasting(() => ({ periods: next }), '단식 기록을 추가했어요')
      },

      updateFastingPeriod(id, start, end) {
        setFasting(f => ({ periods: f.periods.map(p => p.id === id ? { ...makePeriod(start, end), id } : p) }))
      },

      deleteFastingPeriod(id) {
        setFasting(f => ({ periods: f.periods.filter(p => p.id !== id) }), '단식 기록을 삭제했어요')
      },

      updateFastingGoal(hours) {
        setFasting(() => ({ goalHours: hours }))
      },

      exportData() {
        return JSON.stringify(dataRef.current, null, 2)
      },

      markBackedUp() {
        const now = Date.now()
        write(LAST_BACKUP_KEY, String(now))
        setLastBackup(now)
      },

      importData(json) {
        const imported = parse(json)
        if (!imported) return false
        persist(() => imported.data, '백업을 불러왔어요')
        return true
      },

      heartbeat() {
        const prev = dataRef.current
        const next = resetIfAbandoned(prev)
        if (next !== prev) {
          commit(next)
          setToast({ id: genId(), text: '24시간 넘게 열지 않아 공복 타이머를 리셋했어요', prev })
        }
        write(LAST_OPEN_KEY, String(Date.now()))
      },

      syncFromOtherTab(json) {
        const parsed = parse(json)
        if (!parsed) return
        dataRef.current = parsed.data
        setData(parsed.data)
        setToast(null)
      },
    }
  }, [])

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {})
    const beat = () => { if (document.visibilityState === 'visible') actions.heartbeat() }
    const onStorage = e => { if (e.key === STORAGE_KEY && e.newValue) actions.syncFromOtherTab(e.newValue) }
    beat()
    const id = setInterval(beat, 60000)
    document.addEventListener('visibilitychange', beat)
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', beat)
      window.removeEventListener('storage', onStorage)
    }
  }, [actions])

  const value = useMemo(
    () => ({ data, toast, saveFailed, lastBackup, ...actions }),
    [data, toast, saveFailed, lastBackup, actions],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be inside StoreProvider')
  return ctx
}
