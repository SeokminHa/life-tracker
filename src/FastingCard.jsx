import { useState, useEffect } from 'react'
import { useStore } from './store.jsx'
import { HOUR, formatClock, formatDate, formatDuration, formatTime } from './utils.js'

const RADIUS = 52
const CIRC = 2 * Math.PI * RADIUS

export default function FastingCard({ onGoalSettings, onEditFasting, onEditFastingStart, onAddFasting }) {
  const { data, endMeal, startEating } = useStore()
  const { state, stateTime, goalHours, periods } = data.fasting
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const isFasting = state === 'fasting'
  const goalMs = goalHours * HOUR
  const elapsed = isFasting ? Math.max(0, now - new Date(stateTime).getTime()) : 0
  const progress = isFasting ? Math.min(elapsed / goalMs, 1) : 0
  const goalReached = isFasting && progress >= 1
  const accent = goalReached ? '#10B981' : isFasting ? '#5B7FFF' : '#94A3B8'

  const recentPeriods = [...periods].sort((a, b) => new Date(b.end) - new Date(a.end)).slice(0, 5)

  return (
    <div className="fasting-card">
      <div className="fasting-header">
        <span className="fasting-title">&#9201;&#65039; 공복 타이머</span>
        <button className="fasting-goal-btn" onClick={onGoalSettings}>
          목표 {goalHours}h &#9662;
        </button>
      </div>

      <div className="fasting-body">
        <div className="fasting-ring-wrap">
          <svg viewBox="0 0 120 120" className="fasting-ring">
            <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="8" />
            {isFasting && (
              <circle
                cx="60" cy="60" r={RADIUS}
                fill="none"
                stroke={accent}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - progress)}
                transform="rotate(-90 60 60)"
                style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
              />
            )}
          </svg>
          <div className="fasting-ring-inner">
            <div className="fasting-pct" style={{ color: accent }}>
              {isFasting ? `${Math.floor(progress * 100)}%` : '—'}
            </div>
          </div>
        </div>

        <div className="fasting-info">
          <div className="fasting-time" style={{ color: accent }}>
            {isFasting ? formatClock(elapsed) : '--:--:--'}
          </div>
          <div className="fasting-status">
            {!state
              ? '식사 종료를 누르면 공복이 시작돼요'
              : state === 'eating'
                ? '식사 중'
                : goalReached
                  ? `목표 달성! (+${formatDuration(elapsed - goalMs)})`
                  : '공복 진행 중'}
          </div>
          {stateTime && (
            <div className="fasting-last">
              {isFasting ? '마지막 식사 종료' : '식사 시작'}: {formatTime(stateTime)}
              {isFasting && <button className="fasting-start-edit" onClick={onEditFastingStart}>수정</button>}
            </div>
          )}
        </div>
      </div>

      {isFasting ? (
        <button className="fasting-meal-btn" onClick={() => startEating()}>
          &#127860; 음식 섭취
        </button>
      ) : (
        <button className="fasting-meal-btn" onClick={() => endMeal()}>
          &#9201;&#65039; 식사 종료
        </button>
      )}

      <div className="fasting-history">
        <div className="fasting-hist-head">
          <span className="fasting-hist-title">일별 최장 공복</span>
          <button className="fasting-goal-btn" onClick={onAddFasting}>+ 지난 기록</button>
        </div>
        {recentPeriods.map(p => {
          const met = p.duration >= goalMs
          return (
            <div key={p.id} className="fasting-hist-row clickable" onClick={() => onEditFasting(p.id)}>
              <span className="fasting-hist-date">{formatDate(p.end)}</span>
              <span className="fasting-hist-time">{formatTime(p.start)} → {formatTime(p.end)}</span>
              <span className={`fasting-hist-dur ${met ? 'met' : ''}`}>
                {formatDuration(p.duration)}
                {met && ' ✓'}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
