import { useState } from 'react'
import { useStore } from './store.jsx'
import { HOUR, daysBetween, formatDuration, getCycleEvents, getItemEvents, shiftDateKey, toDateKey } from './utils.js'

const RANGES = [7, 30, 90]
const DOW = ['일', '월', '화', '수', '목', '금', '토']

function goalStreak(byDate, goalMs, today) {
  const met = key => byDate[key] >= goalMs
  let key = met(today) ? today : shiftDateKey(today, -1)
  let streak = 0
  while (met(key)) {
    streak++
    key = shiftDateKey(key, -1)
  }
  return streak
}

export default function Stats({ onViewItem }) {
  const { data } = useStore()
  const [range, setRange] = useState(30)
  const today = toDateKey(Date.now())

  const goalHours = data.fasting.goalHours
  const goalMs = goalHours * HOUR
  const byDate = {}
  data.fasting.periods.forEach(p => {
    const key = toDateKey(p.end)
    byDate[key] = Math.max(byDate[key] || 0, p.duration)
  })

  const week = Array.from({ length: 7 }, (_, i) => {
    const key = shiftDateKey(today, i - 6)
    return { key, dow: DOW[new Date(key + 'T12:00:00').getDay()], ms: byDate[key] || 0 }
  })
  const scale = Math.max(goalMs * 1.2, ...week.map(d => d.ms))

  const inRange = ts => {
    const ago = daysBetween(ts)
    return ago >= 0 && ago < range
  }
  const fasts = Object.entries(byDate).filter(([key]) => inRange(key + 'T12:00:00')).map(([, ms]) => ms)
  const metCount = fasts.filter(ms => ms >= goalMs).length
  const average = fasts.length ? fasts.reduce((a, b) => a + b, 0) / fasts.length : 0

  const rows = data.items.map(item => {
    const cat = data.categories.find(c => c.id === item.categoryId)
    const events = getItemEvents(data.events, item.id)
    // Compare like with like: a replacement goal is measured against openings, not daily use.
    const byOpen = item.trackOpen && item.cycleDays > 0
    const paced = byOpen ? getCycleEvents(data.events, item) : events
    const span = paced.length > 1 ? daysBetween(paced[paced.length - 1].timestamp, paced[0].timestamp) : 0
    return {
      item,
      color: item.color || cat?.color || '#5B7FFF',
      count: events.filter(e => inRange(e.timestamp)).length,
      byOpen,
      interval: span > 0 ? Math.round(span / (paced.length - 1) * 10) / 10 : null,
    }
  }).sort((a, b) => b.count - a.count)
  const maxCount = Math.max(1, ...rows.map(r => r.count))

  return (
    <div>
      <header className="header"><h1 className="header-title">통계</h1></header>
      <main className="content">
        <div className="range-row">
          {RANGES.map(r => (
            <button key={r} className={`cycle-preset-btn ${range === r ? 'selected' : ''}`} onClick={() => setRange(r)}>
              최근 {r}일
            </button>
          ))}
        </div>

        <section className="stats-section">
          <h2 className="stats-title">단식</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{fasts.length ? `${metCount}/${fasts.length}` : '-'}</div>
              <div className="stat-label">목표 달성</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{average ? `${(average / HOUR).toFixed(1)}h` : '-'}</div>
              <div className="stat-label">평균 공복</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{goalStreak(byDate, goalMs, today)}일</div>
              <div className="stat-label">연속 달성</div>
            </div>
          </div>

          <div className="chart-caption">최근 7일 공복 시간 · 점선은 목표 {goalHours}시간</div>
          <div className="week-chart">
            <div className="week-goal" style={{ bottom: `${goalMs / scale * 100}%` }} />
            {week.map(d => (
              <div
                key={d.key}
                className="week-col"
                title={`${d.key} ${d.ms ? formatDuration(d.ms) : '기록 없음'}`}
              >
                {d.ms > 0 && (
                  <div className="week-bar" style={{ height: `${d.ms / scale * 100}%` }}>
                    <span className="week-val">{Math.floor(d.ms / HOUR)}h</span>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="week-labels">
            {week.map(d => <span key={d.key} className={d.key === today ? 'now' : ''}>{d.dow}</span>)}
          </div>
        </section>

        <section className="stats-section">
          <h2 className="stats-title">항목별 횟수</h2>
          {rows.length === 0 && <div className="cal-empty">아직 항목이 없어요</div>}
          {rows.map(r => (
            <button key={r.item.id} className="freq-row" onClick={() => onViewItem(r.item.id)}>
              <span className="freq-head">
                <span className="freq-name">{r.item.name}</span>
                <span className="freq-count">{r.count}회</span>
              </span>
              <span className="freq-track">
                <span className="freq-fill" style={{ width: `${r.count / maxCount * 100}%`, backgroundColor: r.color }} />
              </span>
              <span className="freq-sub">
                {r.interval
                  ? `평균 ${r.interval}일마다${r.byOpen ? ' 개봉' : ''}`
                  : `평균 간격은 ${r.byOpen ? '개봉 ' : ''}기록 2개부터`}
                {r.item.cycleDays > 0 && ` · 목표 ${r.item.cycleDays}일`}
              </span>
            </button>
          ))}
        </section>
      </main>
    </div>
  )
}
