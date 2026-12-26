import { useState } from 'react'
import { PlannerBar } from './PlannerBar'
import { PlanDetailHead } from './PlanDetailHead'
import { PlanMonths } from './PlanMonths'
import { SidePanel } from '../SidePanel'
import { PanelCollapsed } from '../PanelCollapsed'
import { MoreOptions } from './MoreOptions'
import { PlannerResults } from './PlannerResults'

/**
 * The page the desktop app opens on: the leave planner. The top bar holds step 1
 * (the leave period dropdown) and step 2 (the leave card) above the breaks
 * table, which updates straight away. On the right, the same Details / Summary panel as
 * the calendar: Details shows the plan on a calendar, Summary is your breaks.
 *
 * Props:
 *   planner                    – usePlanner() result
 *   isSaved                    – (break) => bool
 *   onAdd, onView              – (breaks) => void
 *   onUseRest                  – open the Calendar with the leave that's left
 *   province, onProvinceChange – school province
 *   savedCount, summary        – the Summary tab's count and panel (shared with the calendar)
 *   savedBreaks                – for the collapsed strip's Summary totals
 *   collapsed, onCollapsedChange – the panel collapsed to a strip (shared with the calendar)
 */
export function OverviewPage({ planner, isSaved, onAdd, onView, onUseRest, province, onProvinceChange, savedCount, summary, savedBreaks, collapsed, onCollapsedChange }) {
  const [tab, setTab] = useState('details')
  const [moreOpen, setMoreOpen] = useState(false)
  // Details panel folded: the two columns fit side by side even on narrow windows.
  const fits = collapsed
  // The break whose table row is hovered, highlighted in the calendar column.
  const [hovered, setHovered] = useState(null)
  const { period } = planner

  return (
    <>

      {/* Same layout as the calendar: on wide screens one screen tall, each column scrolling on its own. */}
      <div className={`flex gap-5 ${fits ? 'flex-nowrap items-stretch h-full' : 'flex-wrap items-start lg:flex-nowrap lg:items-stretch lg:h-full'}`}>
        <div className={`${fits ? 'flex-1 h-full' : 'flex-[999_1_480px] lg:h-full'} min-w-0 flex flex-col gap-2`}>
          <PlannerBar planner={planner} moreOpen={moreOpen} onMoreToggle={() => setMoreOpen(o => !o)} />
          <article data-tour="results" aria-label={`Plan: ${period.title}`} className="flex-1 min-h-0 rounded-[20px] shadow-sm bg-white flex flex-col overflow-hidden">
            {moreOpen && <MoreOptions planner={planner} province={province} onProvinceChange={onProvinceChange} />}
            <div className="px-4 py-4 flex-1 min-h-0 flex flex-col">
              <PlannerResults planner={planner} isSaved={isSaved} onAdd={list => { planner.markAdded(list); onAdd(list); setTab('summary') }} onView={onView} onUseRest={onUseRest} onHover={setHovered} />
            </div>
          </article>
        </div>
        {collapsed ? (
          <PanelCollapsed
            tab={tab}
            onTabChange={setTab}
            onExpand={onTab => {
              onCollapsedChange(false)
              if (onTab) setTab(onTab)
            }}
            planBreaks={planner.breaks.filter(b => planner.ticked.has(b.startDate))}
            savedBreaks={savedBreaks}
          />
        ) : (
          // Same as the calendar: the » to collapse sits on the left of the tabs.
          <div data-tour="panel" className="w-[300px] xl:w-[340px] shrink-0 h-full flex flex-col gap-2">
            <SidePanel
              onCollapse={() => onCollapsedChange(true)}
              width="w-full flex-1 min-h-0"
              tab={tab}
              onTabChange={setTab}
              savedCount={savedCount}
              head={tab === 'details' && (
                <PlanDetailHead period={period} breaks={planner.breaks.filter(b => planner.ticked.has(b.startDate))} onView={onView} />
              )}
              details={planner.calendarBreaks.breaks.length > 0
                ? <PlanMonths bare period={period} {...planner.calendarBreaks} highlight={hovered} />
                : <p className="m-0 text-sm text-slate-600">No breaks to show for these settings.</p>}
              summary={summary}
            />
          </div>
        )}
      </div>
    </>
  )
}
