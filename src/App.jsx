import { useState, useRef, useEffect } from 'react'
import { useStore } from './store.jsx'
import Home from './Home.jsx'
import ItemDetail from './ItemDetail.jsx'
import Calendar from './Calendar.jsx'
import Stats from './Stats.jsx'
import Toast from './Toast.jsx'
import { HOUR, formatDate, formatDuration, noonOf, toDateKey, toLocalInput } from './utils.js'

const ICON_OPTIONS = ['🍽️', '🥗', '💊', '🧴', '🧖', '💅', '✂️', '🏠', '📋', '🧹', '🏋️', '🚗', '📚', '🎵', '💰', '❤️', '🌱', '🐾', '👕', '🦷', '🧼', '🩺', '☕', '🍷']
const COLOR_OPTIONS = [
  '#FF6B6B', '#EF4444', '#F97316', '#FF8E53',
  '#FFD93D', '#EAB308', '#84CC16', '#6BCB77',
  '#10B981', '#4ECDC4', '#14B8A6', '#06B6D4',
  '#0EA5E9', '#5B7FFF', '#3B82F6', '#6366F1',
  '#A78BFA', '#8B5CF6', '#E991C5', '#F472B6',
  '#EC4899', '#D946EF', '#94A3B8', '#78716C',
]

function ModalOverlay({ children, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

function LogEventModal({ itemId, presetDate, presetType = 'use', onClose }) {
  const { data, logEvent } = useStore()
  const item = data.items.find(i => i.id === itemId)
  const [memo, setMemo] = useState('')
  const [type, setType] = useState(presetType)
  const [date, setDate] = useState(presetDate || toDateKey(Date.now()))

  const handleSubmit = e => {
    e.preventDefault()
    logEvent(itemId, date, memo.trim(), type)
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">기록</h2>
        <p className="modal-subtitle">{item?.name}</p>

        {item?.trackOpen && (
          <div className="type-toggle">
            <button type="button" className={`type-btn ${type === 'use' ? 'active' : ''}`} onClick={() => setType('use')}>
              사용
            </button>
            <button type="button" className={`type-btn ${type === 'new' ? 'active' : ''}`} onClick={() => setType('new')}>
              개봉
            </button>
          </div>
        )}

        <label className="field-label">날짜</label>
        <input type="date" className="field-input" value={date} onChange={e => setDate(e.target.value)} required />

        <label className="field-label">메모 (선택)</label>
        <input
          type="text"
          className="field-input"
          placeholder={type === 'new' ? '예: 브랜드, 제품명...' : '예: 메모...'}
          value={memo}
          onChange={e => setMemo(e.target.value)}
          autoFocus
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">기록</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function AddItemModal({ categoryId, onClose }) {
  const { data, addItem } = useStore()
  const cat = data.categories.find(c => c.id === categoryId)
  const [name, setName] = useState('')
  const [product, setProduct] = useState('')
  const [color, setColor] = useState(cat?.color || '#5B7FFF')
  const [trackOpen, setTrackOpen] = useState(false)
  const [useCycle, setUseCycle] = useState(false)
  const [cycleDays, setCycleDays] = useState(0)

  const handleSubmit = e => {
    e.preventDefault()
    if (!name.trim()) return
    addItem(categoryId, name.trim(), product.trim(), color, trackOpen, useCycle ? (Number(cycleDays) || 0) : 0)
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">항목 추가</h2>

        <label className="field-label">이름 *</label>
        <input
          type="text"
          className="field-input"
          placeholder="예: EVOO, Vitamin C, 머리 자르기..."
          value={name}
          onChange={e => setName(e.target.value)}
          autoFocus
          required
        />

        <label className="field-label">현재 제품 (선택)</label>
        <input
          type="text"
          className="field-input"
          placeholder="예: 브랜드, 크기..."
          value={product}
          onChange={e => setProduct(e.target.value)}
        />

        <label className="field-label">색상</label>
        <div className="picker-grid">
          {COLOR_OPTIONS.map(c => (
            <button
              key={c}
              type="button"
              className={`picker-color ${color === c ? 'selected' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>

        <label className="toggle-row" onClick={() => setTrackOpen(v => !v)}>
          <span className="toggle-label">개봉 추적</span>
          <span className={`toggle-switch ${trackOpen ? 'on' : ''}`} />
        </label>

        <label className="toggle-row" onClick={() => setUseCycle(v => !v)}>
          <span className="toggle-label">주기 알림</span>
          <span className={`toggle-switch ${useCycle ? 'on' : ''}`} />
        </label>
        {useCycle && (
          <>
            {trackOpen && <p className="settings-note">개봉한 날부터 세요. 사용 기록은 주기에 영향을 주지 않아요.</p>}
            <div className="cycle-presets">
              {[{ l: '1주', d: 7 }, { l: '2주', d: 14 }, { l: '1개월', d: 30 }, { l: '3개월', d: 90 }].map(p => (
                <button
                  key={p.d}
                  type="button"
                  className={`cycle-preset-btn ${Number(cycleDays) === p.d ? 'selected' : ''}`}
                  onClick={() => setCycleDays(p.d)}
                >{p.l}</button>
              ))}
            </div>
            <input
              type="number"
              className="field-input"
              min="1"
              placeholder="일 수 입력"
              value={cycleDays || ''}
              onChange={e => setCycleDays(e.target.value)}
            />
          </>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">추가</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function AddCategoryModal({ onClose }) {
  const { addCategory } = useStore()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('📋')

  const handleSubmit = e => {
    e.preventDefault()
    if (!name.trim()) return
    addCategory(name.trim(), icon, '#5B7FFF')
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">카테고리 추가</h2>

        <label className="field-label">이름 *</label>
        <input
          type="text"
          className="field-input"
          placeholder="예: Health, Supplements..."
          value={name}
          onChange={e => setName(e.target.value)}
          autoFocus
          required
        />

        <label className="field-label">아이콘</label>
        <div className="picker-grid">
          {ICON_OPTIONS.map(ic => (
            <button
              key={ic}
              type="button"
              className={`picker-item ${icon === ic ? 'selected' : ''}`}
              onClick={() => setIcon(ic)}
            >{ic}</button>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">추가</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function EditItemModal({ itemId, onClose, onDeleted }) {
  const { data, updateItem, deleteItem } = useStore()
  const item = data.items.find(i => i.id === itemId)
  const cat = item ? data.categories.find(c => c.id === item.categoryId) : null
  const [name, setName] = useState(item?.name || '')
  const [product, setProduct] = useState(item?.currentProduct || '')
  const [color, setColor] = useState(item?.color || cat?.color || '#5B7FFF')
  const [trackOpen, setTrackOpen] = useState(item?.trackOpen || false)
  const [useCycle, setUseCycle] = useState((item?.cycleDays || 0) > 0)
  const [cycleDays, setCycleDays] = useState(item?.cycleDays || 0)

  if (!item) return null

  const handleSubmit = e => {
    e.preventDefault()
    if (!name.trim()) return
    updateItem(itemId, { name: name.trim(), currentProduct: product.trim(), color, trackOpen, cycleDays: useCycle ? (Number(cycleDays) || 0) : 0 })
    onClose()
  }

  const handleDelete = () => {
    if (confirm(`"${item.name}" 항목과 모든 기록을 삭제할까요?`)) {
      deleteItem(itemId)
      onDeleted?.()
      onClose()
    }
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">항목 수정</h2>

        <label className="field-label">이름</label>
        <input type="text" className="field-input" value={name} onChange={e => setName(e.target.value)} required />

        <label className="field-label">현재 제품</label>
        <input
          type="text"
          className="field-input"
          placeholder="브랜드, 종류, 크기..."
          value={product}
          onChange={e => setProduct(e.target.value)}
        />

        <label className="field-label">색상</label>
        <div className="picker-grid">
          {COLOR_OPTIONS.map(c => (
            <button
              key={c}
              type="button"
              className={`picker-color ${color === c ? 'selected' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>

        <label className="toggle-row" onClick={() => setTrackOpen(v => !v)}>
          <span className="toggle-label">개봉 추적</span>
          <span className={`toggle-switch ${trackOpen ? 'on' : ''}`} />
        </label>

        <label className="toggle-row" onClick={() => setUseCycle(v => !v)}>
          <span className="toggle-label">주기 알림</span>
          <span className={`toggle-switch ${useCycle ? 'on' : ''}`} />
        </label>
        {useCycle && (
          <>
            {trackOpen && <p className="settings-note">개봉한 날부터 세요. 사용 기록은 주기에 영향을 주지 않아요.</p>}
            <div className="cycle-presets">
              {[{ l: '1주', d: 7 }, { l: '2주', d: 14 }, { l: '1개월', d: 30 }, { l: '3개월', d: 90 }].map(p => (
                <button
                  key={p.d}
                  type="button"
                  className={`cycle-preset-btn ${Number(cycleDays) === p.d ? 'selected' : ''}`}
                  onClick={() => setCycleDays(p.d)}
                >{p.l}</button>
              ))}
            </div>
            <input
              type="number"
              className="field-input"
              min="1"
              placeholder="일 수 입력"
              value={cycleDays || ''}
              onChange={e => setCycleDays(e.target.value)}
            />
          </>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-danger" onClick={handleDelete}>삭제</button>
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">저장</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function EditCategoryModal({ categoryId, onClose }) {
  const { data, updateCategory, deleteCategory } = useStore()
  const cat = data.categories.find(c => c.id === categoryId)
  const [name, setName] = useState(cat?.name || '')
  const [icon, setIcon] = useState(cat?.icon || '📋')

  if (!cat) return null

  const itemCount = data.items.filter(i => i.categoryId === categoryId).length

  const handleSubmit = e => {
    e.preventDefault()
    if (!name.trim()) return
    updateCategory(categoryId, { name: name.trim(), icon })
    onClose()
  }

  const handleDelete = () => {
    const msg = itemCount > 0
      ? `"${cat.name}" 카테고리와 ${itemCount}개 항목을 모두 삭제할까요?`
      : `"${cat.name}" 카테고리를 삭제할까요?`
    if (confirm(msg)) {
      deleteCategory(categoryId)
      onClose()
    }
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">카테고리 수정</h2>

        <label className="field-label">이름</label>
        <input type="text" className="field-input" value={name} onChange={e => setName(e.target.value)} required />

        <label className="field-label">아이콘</label>
        <div className="picker-grid">
          {ICON_OPTIONS.map(ic => (
            <button
              key={ic}
              type="button"
              className={`picker-item ${icon === ic ? 'selected' : ''}`}
              onClick={() => setIcon(ic)}
            >{ic}</button>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-danger" onClick={handleDelete}>삭제</button>
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">저장</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

const FASTING_PRESETS = [
  { label: '12:12', hours: 12 },
  { label: '16:8', hours: 16 },
  { label: '18:6', hours: 18 },
  { label: '20:4', hours: 20 },
  { label: 'OMAD', hours: 23 },
]

function FastingGoalModal({ onClose }) {
  const { data, updateFastingGoal } = useStore()
  const [hours, setHours] = useState(data.fasting?.goalHours || 16)

  const handleSubmit = e => {
    e.preventDefault()
    updateFastingGoal(Number(hours))
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">단식 목표 설정</h2>

        <div className="preset-grid">
          {FASTING_PRESETS.map(p => (
            <button
              key={p.hours}
              type="button"
              className={`preset-btn ${Number(hours) === p.hours ? 'selected' : ''}`}
              onClick={() => setHours(p.hours)}
            >
              <div className="preset-label">{p.label}</div>
              <div className="preset-hours">{p.hours}h</div>
            </button>
          ))}
        </div>

        <label className="field-label">목표 시간</label>
        <input
          type="number"
          className="field-input"
          min="1"
          max="48"
          required
          value={hours}
          onChange={e => setHours(e.target.value)}
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">저장</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function SettingsModal({ onClose }) {
  const { lastBackup, exportData, importData, markBackedUp, notify } = useStore()
  const fileRef = useRef(null)
  const stamp = toDateKey(Date.now())

  // Chrome refuses to share .json, so the shared copy goes out as .txt; import accepts both.
  const shareFile = () => new File([exportData()], `life-tracker-${stamp}.txt`, { type: 'text/plain' })
  const canShare = !!navigator.canShare?.({ files: [new File([''], 'a.txt', { type: 'text/plain' })] })

  const handleShare = async () => {
    try {
      await navigator.share({ files: [shareFile()], title: 'Life Tracker 백업' })
      markBackedUp()
    } catch (e) {
      if (e.name !== 'AbortError') notify('공유하지 못했어요. 파일로 저장해 주세요')
    }
  }

  const handleExport = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `life-tracker-${stamp}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    markBackedUp()
  }

  const handleImport = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const text = await file.text()
    if (!confirm('지금 데이터를 백업 파일 내용으로 바꿀까요?')) return
    if (importData(text)) onClose()
    else notify('올바른 백업 파일이 아니에요')
  }

  return (
    <ModalOverlay onClose={onClose}>
      <h2 className="modal-title">설정</h2>

      <div className="settings-section">
        <h3 className="settings-heading">백업</h3>
        <p className="settings-note">
          기록은 이 기기에만 저장돼요. 폰을 바꾸거나 브라우저 데이터를 지우면 사라지니 가끔 백업해 두세요.
          <br />마지막 백업: {lastBackup ? formatDate(lastBackup) : '없음'}
        </p>
        {canShare && (
          <button className="btn btn-primary full-width" onClick={handleShare}>드라이브·카톡으로 보내기</button>
        )}
        <button className="btn btn-outline full-width" onClick={handleExport}>파일로 저장</button>
        <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" onChange={handleImport} hidden />
        <button className="btn btn-outline full-width" onClick={() => fileRef.current?.click()}>백업 불러오기</button>
      </div>

      <div className="modal-actions">
        <div className="spacer" />
        <button className="btn btn-ghost" onClick={onClose}>닫기</button>
      </div>
    </ModalOverlay>
  )
}

function EditEventModal({ eventId, onClose }) {
  const { data, updateEvent, deleteEvent } = useStore()
  const evt = data.events.find(e => e.id === eventId)
  const item = evt ? data.items.find(i => i.id === evt.itemId) : null

  const [memo, setMemo] = useState(evt?.memo || '')
  const [type, setType] = useState(evt?.type || 'use')
  const [date, setDate] = useState(evt ? toDateKey(evt.timestamp) : '')

  if (!evt) return null

  const handleSubmit = e => {
    e.preventDefault()
    updateEvent(eventId, {
      memo: memo.trim(),
      type,
      date,
      timestamp: noonOf(date),
    })
    onClose()
  }

  const handleDelete = () => {
    deleteEvent(eventId)
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">기록 수정</h2>
        <p className="modal-subtitle">{item?.name}</p>

        {item?.trackOpen && (
          <div className="type-toggle">
            <button type="button" className={`type-btn ${type === 'use' ? 'active' : ''}`} onClick={() => setType('use')}>
              사용
            </button>
            <button type="button" className={`type-btn ${type === 'new' ? 'active' : ''}`} onClick={() => setType('new')}>
              개봉
            </button>
          </div>
        )}

        <label className="field-label">날짜</label>
        <input type="date" className="field-input" value={date} onChange={e => setDate(e.target.value)} required />

        <label className="field-label">메모 (선택)</label>
        <input
          type="text"
          className="field-input"
          placeholder="메모..."
          value={memo}
          onChange={e => setMemo(e.target.value)}
        />

        <div className="modal-actions">
          <button type="button" className="btn btn-danger" onClick={handleDelete}>삭제</button>
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">저장</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function FastingPeriodModal({ periodId, onClose }) {
  const { data, addFastingPeriod, updateFastingPeriod, deleteFastingPeriod } = useStore()
  const period = data.fasting.periods.find(p => p.id === periodId)
  const [start, setStart] = useState(() => toLocalInput(period?.start || Date.now() - data.fasting.goalHours * HOUR))
  const [end, setEnd] = useState(() => toLocalInput(period?.end || Date.now()))

  if (periodId && !period) return null

  const dur = new Date(end) - new Date(start)
  const error = !start || !end ? '시작과 종료 시간을 입력해 주세요'
    : dur <= 0 ? '종료가 시작보다 늦어야 해요'
    : new Date(end) > new Date() ? '종료 시간이 미래예요'
    : null

  const handleSubmit = e => {
    e.preventDefault()
    if (error) return
    // Untouched fields keep their original instant: local input text is ambiguous when DST ends.
    const toIso = (value, original) =>
      original && value === toLocalInput(original) ? original : new Date(value).toISOString()
    const range = [toIso(start, period?.start), toIso(end, period?.end)]
    if (period) updateFastingPeriod(periodId, ...range)
    else addFastingPeriod(...range)
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">{period ? '단식 기록 수정' : '지난 단식 추가'}</h2>

        <label className="field-label">공복 시작 (식사 종료)</label>
        <input type="datetime-local" className="field-input" value={start} onChange={e => setStart(e.target.value)} />

        <label className="field-label">공복 종료 (음식 섭취)</label>
        <input type="datetime-local" className="field-input" value={end} onChange={e => setEnd(e.target.value)} />

        <div className={`fasting-edit-dur ${error ? 'error' : ''}`}>
          {error || `공복 시간: ${formatDuration(dur)}`}
        </div>

        <div className="modal-actions">
          {period && (
            <button type="button" className="btn btn-danger" onClick={() => { deleteFastingPeriod(periodId); onClose() }}>삭제</button>
          )}
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary" disabled={!!error}>{period ? '저장' : '추가'}</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function FastingStartModal({ onClose }) {
  const { data, updateFastingStart } = useStore()
  const { state, stateTime } = data.fasting
  const [start, setStart] = useState(() => stateTime ? toLocalInput(stateTime) : '')

  if (state !== 'fasting') return null

  const elapsed = Date.now() - new Date(start)
  const error = !start ? '시작 시간을 입력해 주세요'
    : elapsed < 0 ? '시작 시간이 미래예요'
    : null

  const handleSubmit = e => {
    e.preventDefault()
    if (error) return
    if (start !== toLocalInput(stateTime)) updateFastingStart(new Date(start).toISOString())
    onClose()
  }

  return (
    <ModalOverlay onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 className="modal-title">공복 시작 시간 수정</h2>

        <label className="field-label">공복 시작 (식사 종료)</label>
        <input type="datetime-local" className="field-input" value={start} onChange={e => setStart(e.target.value)} />

        <div className={`fasting-edit-dur ${error ? 'error' : ''}`}>
          {error || `지금까지 공복: ${formatDuration(elapsed)}`}
        </div>

        <div className="modal-actions">
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary" disabled={!!error}>저장</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

function ItemPickerModal({ date, onSelect, onClose }) {
  const { data } = useStore()

  return (
    <ModalOverlay onClose={onClose}>
      <h2 className="modal-title">기록 추가</h2>
      <p className="modal-subtitle">{formatDate(date + 'T12:00:00')} · 누르면 바로 기록돼요</p>

      <div className="item-picker-list">
        {data.categories.map(cat => {
          const items = data.items.filter(i => i.categoryId === cat.id)
          if (items.length === 0) return null
          return (
            <div key={cat.id} className="item-picker-group">
              <div className="item-picker-cat" style={{ borderLeftColor: cat.color }}>
                <span>{cat.icon}</span> {cat.name}
              </div>
              {items.map(item => (
                <button
                  key={item.id}
                  className="item-picker-row"
                  onClick={() => onSelect(item.id)}
                >
                  <span className="item-picker-dot" style={{ backgroundColor: item.color || cat.color }} />
                  {item.name}
                </button>
              ))}
            </div>
          )
        })}
        {data.items.length === 0 && (
          <div className="cal-empty">아직 항목이 없어요. 아래 항목 탭에서 추가해 주세요.</div>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
      </div>
    </ModalOverlay>
  )
}

const TABS = [
  { type: 'calendar', icon: '📅', label: '달력' },
  { type: 'items', icon: '📋', label: '항목' },
  { type: 'stats', icon: '📊', label: '통계' },
]

const viewDepth = view => view.type === 'calendar' ? 0 : view.type === 'detail' ? 2 : 1

// Mirrors open screens into browser history so Android's back button closes one layer instead of the app.
function useBackButton(view, setView, modal, setModal) {
  const ref = useRef(null)
  ref.current = { view, modal }
  const depth = viewDepth(view) + (modal ? 1 : 0)

  useEffect(() => {
    const current = history.state?.depth || 0
    for (let d = current + 1; d <= depth; d++) history.pushState({ depth: d }, '')
    if (current > depth) history.go(depth - current)
  }, [depth])

  useEffect(() => {
    const onPop = e => {
      const target = e.state?.depth || 0
      let { view, modal } = ref.current
      if (viewDepth(view) + (modal ? 1 : 0) <= target) return
      if (modal) modal = null
      while (viewDepth(view) + (modal ? 1 : 0) > target) {
        view = view.type === 'detail' ? { type: view.from } : { type: 'calendar' }
      }
      setModal(modal)
      setView(view)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [setView, setModal])
}

export default function App() {
  const { data, saveFailed, logEvent } = useStore()
  const [view, setView] = useState({ type: 'calendar' })
  const [modal, setModal] = useState(null)
  useBackButton(view, setView, modal, setModal)

  const closeModal = () => setModal(null)
  const activeTab = view.type === 'detail' ? view.from : view.type
  const viewItem = from => itemId => setView({ type: 'detail', itemId, from })

  const quickLog = (itemId, dateKey, type) => {
    if (data.items.find(i => i.id === itemId)?.trackOpen) {
      setModal({ type: 'logEvent', itemId, presetDate: dateKey, presetType: type })
    } else {
      logEvent(itemId, dateKey)
      closeModal()
    }
  }

  const openEditEvent = eventId => setModal({ type: 'editEvent', eventId })
  const openEditFasting = periodId => setModal({ type: 'fastingPeriod', periodId })
  const openFastingStart = () => setModal({ type: 'fastingStart' })
  const openGoal = () => setModal({ type: 'fastingGoal' })

  return (
    <div className="app">
      {saveFailed && (
        <button className="notice-row danger" onClick={() => setModal({ type: 'settings' })}>
          저장 공간이 부족해 저장하지 못했어요. 지금 백업하세요 ›
        </button>
      )}

      {view.type === 'calendar' && (
        <Calendar
          onItems={() => setView({ type: 'items' })}
          onLogEvent={quickLog}
          onAddEvent={date => setModal({ type: 'pickItem', date })}
          onEditEvent={openEditEvent}
          onEditFasting={openEditFasting}
          onEditFastingStart={openFastingStart}
          onSettings={() => setModal({ type: 'settings' })}
          onFastingGoal={openGoal}
        />
      )}

      {view.type === 'items' && (
        <Home
          onViewItem={viewItem('items')}
          onLogEvent={quickLog}
          onAddItem={catId => setModal({ type: 'addItem', categoryId: catId })}
          onAddCategory={() => setModal({ type: 'addCategory' })}
          onEditCategory={id => setModal({ type: 'editCategory', categoryId: id })}
          onFastingGoal={openGoal}
          onEditFasting={openEditFasting}
          onEditFastingStart={openFastingStart}
          onAddFasting={() => openEditFasting(null)}
        />
      )}

      {view.type === 'stats' && <Stats onViewItem={viewItem('stats')} />}

      {view.type === 'detail' && (
        <ItemDetail
          itemId={view.itemId}
          onBack={() => setView({ type: view.from })}
          onLogEvent={() => setModal({ type: 'logEvent', itemId: view.itemId })}
          onEdit={() => setModal({ type: 'editItem', itemId: view.itemId })}
          onEditEvent={openEditEvent}
        />
      )}

      <nav className="tab-bar">
        {TABS.map(t => (
          <button
            key={t.type}
            className={`tab ${activeTab === t.type ? 'active' : ''}`}
            aria-current={activeTab === t.type ? 'page' : undefined}
            onClick={() => { setView({ type: t.type }); window.scrollTo(0, 0) }}
          >
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      {modal?.type === 'pickItem' && (
        <ItemPickerModal date={modal.date} onSelect={itemId => quickLog(itemId, modal.date)} onClose={closeModal} />
      )}
      {modal?.type === 'editEvent' && <EditEventModal eventId={modal.eventId} onClose={closeModal} />}
      {modal?.type === 'fastingPeriod' && <FastingPeriodModal periodId={modal.periodId} onClose={closeModal} />}
      {modal?.type === 'fastingStart' && <FastingStartModal onClose={closeModal} />}
      {modal?.type === 'logEvent' && <LogEventModal itemId={modal.itemId} presetDate={modal.presetDate} presetType={modal.presetType} onClose={closeModal} />}
      {modal?.type === 'addItem' && <AddItemModal categoryId={modal.categoryId} onClose={closeModal} />}
      {modal?.type === 'addCategory' && <AddCategoryModal onClose={closeModal} />}
      {modal?.type === 'editItem' && <EditItemModal itemId={modal.itemId} onClose={closeModal} onDeleted={() => setView({ type: view.from })} />}
      {modal?.type === 'editCategory' && <EditCategoryModal categoryId={modal.categoryId} onClose={closeModal} />}
      {modal?.type === 'settings' && <SettingsModal onClose={closeModal} />}
      {modal?.type === 'fastingGoal' && <FastingGoalModal onClose={closeModal} />}

      <Toast />
    </div>
  )
}
