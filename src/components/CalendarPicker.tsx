"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarPickerProps {
  value: string; // YYYY-MM-DD
  minDate: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toDateStr(year: number, monthIndex: number, day: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

export function CalendarPicker({
  value,
  minDate,
  onChange,
}: CalendarPickerProps) {
  const initialDate = useMemo(() => {
    const [y, m] = value.split("-").map(Number);
    return new Date(y || new Date().getFullYear(), (m || 1) - 1, 1);
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const [minYear, minMonth] = useMemo(() => {
    const [y, m] = minDate.split("-").map(Number);
    return [y || new Date().getFullYear(), (m || 1) - 1];
  }, [minDate]);

  const canGoPrev =
    viewYear > minYear || (viewYear === minYear && viewMonth > minMonth);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-3">
      {/* Month / Year Header */}
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={handlePrevMonth}
          aria-label="Previous month"
          className="rounded-lg p-1 text-[#222522] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="font-serif text-sm font-semibold text-[#222522]">
          {monthLabel}
        </span>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Next month"
          className="rounded-lg p-1 text-[#222522] transition hover:bg-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-0.5 text-[10px] font-semibold tracking-wider text-[#777777] uppercase"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-7" />;
          }

          const cellStr = toDateStr(viewYear, viewMonth, day);
          const isPast = cellStr < minDate;
          const isSelected = cellStr === value;
          const isToday = cellStr === minDate;

          return (
            <button
              key={cellStr}
              type="button"
              disabled={isPast}
              onClick={() => onChange(cellStr)}
              className={`flex h-7 w-full items-center justify-center rounded-lg text-xs font-medium tabular-nums transition ${
                isSelected
                  ? "bg-[#174D3A] font-semibold text-white shadow-xs"
                  : isPast
                    ? "cursor-not-allowed text-[#777777]/35"
                    : isToday
                      ? "border border-[#C6A46C] bg-white font-semibold text-[#174D3A] hover:bg-[#174D3A]/10"
                      : "text-[#222522] hover:bg-white"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
