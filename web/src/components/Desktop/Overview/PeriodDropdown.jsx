import { useEffect, useRef, useState } from 'react'
import { PlanIcon } from './PlanIcon'
import { PeriodMonths } from './PeriodMonths'
import { monthLabel } from '../../../utils/planner'

// One period in the pop-out: icon, title, then its holidays and dates on one line.
function PeriodOption({ p, selected, onPick }) {
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      onClick={() => onPick(p.id)}
      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left ${selected ? 'bg-sky-50' : 'hover:bg-slate-50'}`}
    >
      <PlanIcon kind={p.kind} size={28} />
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="text-[13.5px] font-extrabold leading-[18px]">{p.title}</span>
        <span className="truncate text-[11.5px] text-slate-600">{p.holidayLine} · {p.dates}</span>
      </span>
      {selected && <span aria-hidden="true" className="text-sky-700 font-extrabold">✓</span>}
    </button>
  )
}

/**
 * Step 1 of the Overview as a dropdown in the top bar, beside the leave card:
 * the picked period (icon, title, its holidays line), and a pop-out with every
 * period, one line each. Custom dates sits on top with its From / To months
 * right in the pop-out (changing them picks Custom and keeps it open).
 * Closes on a pick, a click outside, or Escape.
 *
 * Props:
 *   periods        – planPeriods() result
 *   period         – the period being planned (title; from / to for Custom)
 *   months         – the months Custom can use ('YYYY-MM')
 *   onChangeMonths – ({ fromMonth, toMonth }) => void; makes the plan Custom
 *   selectedId     – 'custom' or a period id
 *   onSelect       – (id) => void
 */
export function PeriodDropdown({ periods, period, months, onChangeMonths, selectedId, onSelect }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = e => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    const esc = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  const custom = selectedId === 'custom'
  const picked = custom ? null : periods.find(p => p.id === selectedId)
  const from = monthLabel(period.from.slice(0, 7), true)
  const to = monthLabel(period.to.slice(0, 7), true)
  const subtitle = custom ? (from === to ? from : `${from} – ${to}`) : picked?.holidayLine
  const pick = id => { onSelect(id); setOpen(false) }

  return (
    <div ref={wrapRef} data-tour="period" className="relative shrink-0 w-[260px] xl:w-[300px] bg-white rounded-2xl shadow-sm px-3 py-3 flex flex-col gap-2">
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="shrink-0 w-5 h-5 rounded-full bg-slate-900 text-white text-[11px] font-extrabold flex items-center justify-center">1</span>
        <span className="text-[13px] font-bold">Leave period</span>
      </span>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Leave period: ${custom ? 'Custom dates' : picked?.title ?? period.title}. Change`}
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border-[1.5px] text-left bg-white ${open ? 'border-sky-700' : 'border-slate-300 hover:border-slate-500'}`}
      >
        <PlanIcon kind={custom ? 'custom' : picked?.kind} size={30} />
        <span className="flex-1 min-w-0 flex flex-col">
          <span className="text-[14px] font-extrabold leading-[18px] truncate">{custom ? 'Custom dates' : picked?.title ?? period.title}</span>
          <span className="truncate text-[11.5px] text-slate-600">{subtitle}</span>
        </span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true" className={`shrink-0 text-slate-500 ${open ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      {/* The old card's third line: how many weekday holidays, and the dates. */}
      {picked && (
        <span className="flex items-center gap-1.5 min-w-0 px-1 leading-4">
          {picked.holidays > 0 && <span className="shrink-0 h-4 px-1.5 rounded-md bg-orange-100 text-orange-800 text-[10.5px] font-extrabold leading-4">{picked.holidays} holiday{picked.holidays === 1 ? '' : 's'}</span>}
          <span className="truncate text-[11.5px] text-slate-500">{picked.dates}</span>
        </span>
      )}
      {open && (
        <div className="absolute z-40 left-0 top-full mt-2 w-[340px] max-h-[70vh] overflow-y-auto p-2 bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col gap-1">
          <nav aria-label="Leave periods" className="flex flex-col gap-1">
            <div className={`flex flex-col gap-2 px-2.5 py-2 rounded-xl ${custom ? 'bg-sky-50' : ''}`}>
              <button type="button" aria-current={custom ? 'true' : undefined} onClick={() => pick('custom')} className="flex items-center gap-2.5 text-left">
                <PlanIcon kind="custom" size={28} />
                <span className="flex-1 text-[13.5px] font-extrabold">Custom dates</span>
                {custom && <span aria-hidden="true" className="text-sky-700 font-extrabold">✓</span>}
              </button>
              <PeriodMonths period={period} choices={months} onChange={onChangeMonths} active={custom} />
            </div>
            {periods.map(p => <PeriodOption key={p.id} p={p} selected={p.id === selectedId} onPick={pick} />)}
          </nav>
        </div>
      )}
    </div>
  )
}
