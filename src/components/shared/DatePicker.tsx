import { component, view, useState } from '@/vue/render'

import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue'
import { Popover } from '@/vue/primitives'
import { Button } from '@/components/ui/button'

const weekdayLabels = ['일', '월', '화', '수', '목', '금', '토']
const dateKey = (date: Date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-')
const calendarMonth = (value: string) => new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1)
type CalendarView = 'days' | 'months' | 'years'

export const DatePicker = component(function DatePicker({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
  const [value, setValue] = useState(defaultValue)
  const [month, setMonth] = useState(() => calendarMonth(today))
  const [open, setOpen] = useState(false)
  const [calendarMode, setCalendarMode] = useState<CalendarView>('days')
  const year = month.getFullYear()
  const decade = Math.floor(year / 10) * 10
  const monthIndex = month.getMonth()
  const numberOfDays = new Date(year, monthIndex + 1, 0).getDate()
  const navigationUnit = { days: '달', months: '해', years: '10년' }[calendarMode]

  function navigate(offset: number) {
    if (calendarMode === 'days') setMonth(new Date(year, monthIndex + offset, 1))
    else setMonth(new Date(year + offset * (calendarMode === 'years' ? 10 : 1), monthIndex, 1))
  }

  function selectDate(date: string) {
    setValue(date)
    setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={(next) => {
      if (next) {
        setMonth(calendarMonth(value || today))
        setCalendarMode('days')
      }
      setOpen(next)
    }}>
      <input type="hidden" name={name} value={value} />
      <Popover.Trigger type="button" className="notice-date-trigger" aria-label={value ? `${label} ${value}` : `${label} 선택`} data-empty={!value}>
        <CalendarDays size={16} aria-hidden="true" />
        {value && <span>{value.replaceAll('-', '.')}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="notice-calendar" aria-label={`${label} 달력`} sideOffset={6} align="start" collisionPadding={12}>
          <div className="notice-calendar-heading">
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`이전 ${navigationUnit}`} onClick={() => navigate(-1)}><ChevronLeft /></Button>
            <div className="notice-calendar-switches" aria-live="polite">
              <button type="button" aria-pressed={calendarMode === 'years'} onClick={() => setCalendarMode(calendarMode === 'years' ? 'days' : 'years')}>
                {calendarMode === 'years' ? `${decade}–${decade + 9}년` : `${year}년`}
              </button>
              {calendarMode !== 'years' && <button type="button" aria-pressed={calendarMode === 'months'} onClick={() => setCalendarMode(calendarMode === 'months' ? 'days' : 'months')}>{monthIndex + 1}월</button>}
            </div>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`다음 ${navigationUnit}`} onClick={() => navigate(1)}><ChevronRight /></Button>
          </div>
          {calendarMode === 'years' && <div className="notice-calendar-grid notice-calendar-options" role="group" aria-label="연도 선택">
            {Array.from({ length: 10 }, (_, index) => decade + index).map((option) => (
              <button key={option} type="button" aria-pressed={option === year} onClick={() => {
                setMonth(new Date(option, monthIndex, 1))
                setCalendarMode('months')
              }}>{option}년</button>
            ))}
          </div>}
          {calendarMode === 'months' && <div className="notice-calendar-grid notice-calendar-options" role="group" aria-label="월 선택">
            {Array.from({ length: 12 }, (_, index) => (
              <button key={index} type="button" aria-pressed={index === monthIndex} onClick={() => {
                setMonth(new Date(year, index, 1))
                setCalendarMode('days')
              }}>{index + 1}월</button>
            ))}
          </div>}
          {calendarMode === 'days' && <div className="notice-calendar-grid">
            {weekdayLabels.map((label) => <span key={label} className="notice-calendar-weekday">{label}</span>)}
            {Array.from({ length: numberOfDays }, (_, index) => {
              const day = index + 1
              const key = dateKey(new Date(year, monthIndex, day))
              return (
                <button
                  key={key}
                  type="button"
                  style={day === 1 ? { gridColumnStart: month.getDay() + 1 } : undefined}
                  aria-label={`${year}년 ${monthIndex + 1}월 ${day}일`}
                  aria-current={key === today ? 'date' : undefined}
                  aria-pressed={key === value}
                  onClick={() => selectDate(key)}
                >{day}</button>
              )
            })}
          </div>}
          <div className="notice-calendar-actions">
            <Button type="button" variant="ghost" size="sm" onClick={() => selectDate('')} disabled={!value}>지우기</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => selectDate(today)}>오늘</Button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
})
