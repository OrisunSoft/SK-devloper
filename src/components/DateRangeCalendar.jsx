import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function toIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function DateRangeCalendar({ startDate, endDate, onSelectRange, onReset, onClose }) {
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? new Date(`${startDate}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(baseDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth());
  const [draftStart, setDraftStart] = useState(startDate || toIso(new Date()));
  const [draftEnd, setDraftEnd] = useState(endDate || '');

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayIso = toIso(new Date());

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(iso);
      setDraftEnd('');
    } else if (iso < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(iso);
    } else {
      setDraftEnd(iso);
    }
  };

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toIso(new Date(viewYear, viewMonth, d)));
  }

  return (
    <div className="space-y-3 text-xs select-none">
      {/* Month / Year Header */}
      <div className="flex items-center justify-between">
        <button type="button" onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Previous Month">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="font-bold text-sm text-slate-800 dark:text-white">{monthLabel}</span>
        <button type="button" onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Next Month">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-slate-400">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
          <div key={w} className="py-1">{w}</div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((iso, idx) => {
          if (!iso) return <div key={`empty-${idx}`} />;
          const dayNum = Number(iso.split('-')[2]);
          const isStart = iso === draftStart;
          const isEnd = iso === draftEnd;
          const inRange = draftStart && draftEnd && iso > draftStart && iso < draftEnd;
          const isToday = iso === todayIso;

          let cls = 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200';
          if (isStart || isEnd) {
            cls = 'bg-blue-600 text-white font-bold shadow-xs';
          } else if (inRange) {
            cls = 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold';
          } else if (isToday) {
            cls = 'border border-blue-400 text-blue-600 font-bold';
          }

          return (
            <button
              key={iso}
              type="button"
              onClick={() => handleDayClick(iso)}
              className={`h-8 rounded-lg flex items-center justify-center transition-colors ${cls}`}
            >
              {dayNum}
            </button>
          );
        })}
      </div>

      {/* Selected Range Readout & Footer */}
      <div className="pt-2 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onReset();
            onClose();
          }}
          className="text-[11px] font-semibold text-blue-600 hover:underline"
        >
          Reset to Today
        </button>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-400">
            {draftStart}{draftEnd ? ` → ${draftEnd}` : ''}
          </span>
          <button
            type="button"
            onClick={() => {
              onSelectRange(draftStart, draftEnd);
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
