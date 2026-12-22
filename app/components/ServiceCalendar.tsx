"use client";

import { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Home as HomeIcon,
  Shield,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  HOLIDAYS,
  Holiday,
  LEAVE_DURATION,
  Leave,
  SERVICE_END_STR,
  SERVICE_START_STR,
  dateFrom,
  dayDiff,
  formatDate,
  formatWeekday,
  getDateLeaveStatus,
  startOfDay,
} from "../data/militaryData";

type ServiceCalendarProps = {
  leaves: Leave[];
  today: Date | null;
};

const WEEKDAYS_AR = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatMonthShort(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

export function ServiceCalendar({ leaves, today }: ServiceCalendarProps) {
  const serviceStart = useMemo(() => dateFrom(SERVICE_START_STR), []);
  const serviceEnd = useMemo(() => dateFrom(SERVICE_END_STR), []);

  // Build list of months from Nov 2026 to Nov 2027
  const serviceMonths = useMemo(() => {
    const months: Date[] = [];
    let cursor = new Date(serviceStart.getFullYear(), serviceStart.getMonth(), 1);
    const last = new Date(serviceEnd.getFullYear(), serviceEnd.getMonth(), 1);
    while (cursor <= last) {
      months.push(cursor);
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }
    return months;
  }, [serviceStart, serviceEnd]);

  // Initial month: today's month if within service range, otherwise serviceStart month
  const initialMonth = useMemo(() => {
    const ref = today ?? serviceStart;
    const clamped =
      ref < serviceStart ? serviceStart : ref > serviceEnd ? serviceEnd : ref;
    return new Date(clamped.getFullYear(), clamped.getMonth(), 1);
  }, [today, serviceStart, serviceEnd]);

  const [viewMonth, setViewMonth] = useState<Date>(initialMonth);
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const ref = today ?? serviceStart;
    return ref < serviceStart ? serviceStart : ref > serviceEnd ? serviceEnd : ref;
  });

  // Map holidays by YYYY-MM-DD for O(1) lookup
  const holidayMap = useMemo(() => {
    const map = new Map<string, Holiday[]>();
    for (const h of HOLIDAYS) {
      const existing = map.get(h.date);
      if (existing) {
        existing.push(h);
      } else {
        map.set(h.date, [h]);
      }
    }
    return map;
  }, []);

  // Build 42-cell (or 35-cell) calendar grid starting on Saturday
  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0);

    // JS getDay(): 0 = Sunday ... 6 = Saturday.
    // We want Saturday = 0, Sunday = 1, ..., Friday = 6.
    const startOffset = (firstOfMonth.getDay() + 1) % 7;
    const daysInMonth = lastOfMonth.getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: Date[] = [];
    for (let i = 0; i < totalCells; i++) {
      cells.push(new Date(year, month, 1 - startOffset + i));
    }
    return cells;
  }, [viewMonth]);

  // Month summary statistics (only days inside [serviceStart, serviceEnd])
  const monthStats = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let serviceDays = 0;
    let leaveDays = 0;
    let returnDays = 0;
    const monthHolidays: { date: Date; holiday: Holiday; isLeave: boolean }[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      if (d < serviceStart || d > serviceEnd) continue;

      const status = getDateLeaveStatus(d, leaves);
      if (status.kind === "on_leave") {
        leaveDays += 1;
      } else if (status.kind === "return_day") {
        leaveDays += 1;
        returnDays += 1;
      } else {
        serviceDays += 1;
      }

      const dayHolidays = holidayMap.get(toDateKey(d));
      if (dayHolidays) {
        for (const h of dayHolidays) {
          monthHolidays.push({
            date: d,
            holiday: h,
            isLeave: status.kind === "on_leave" || status.kind === "return_day",
          });
        }
      }
    }

    return { serviceDays, leaveDays, returnDays, monthHolidays };
  }, [viewMonth, serviceStart, serviceEnd, leaves, holidayMap]);

  const canGoPrev =
    viewMonth.getFullYear() > serviceStart.getFullYear() ||
    (viewMonth.getFullYear() === serviceStart.getFullYear() &&
      viewMonth.getMonth() > serviceStart.getMonth());

  const canGoNext =
    viewMonth.getFullYear() < serviceEnd.getFullYear() ||
    (viewMonth.getFullYear() === serviceEnd.getFullYear() &&
      viewMonth.getMonth() < serviceEnd.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
  };

  const handleJumpToday = () => {
    const target = today ?? serviceStart;
    const clamped =
      target < serviceStart
        ? serviceStart
        : target > serviceEnd
          ? serviceEnd
          : target;
    setViewMonth(new Date(clamped.getFullYear(), clamped.getMonth(), 1));
    setSelectedDate(clamped);
  };

  // Selected day details
  const selectedDetails = useMemo(() => {
    const d = startOfDay(selectedDate);
    const inRange = d >= serviceStart && d <= serviceEnd;
    const isStart = d.getTime() === serviceStart.getTime();
    const isEnd = d.getTime() === serviceEnd.getTime();
    const isToday = !!today && d.getTime() === today.getTime();
    const status = inRange ? getDateLeaveStatus(d, leaves) : null;
    const holidays = holidayMap.get(toDateKey(d)) ?? [];
    const totalServiceDays = dayDiff(serviceStart, serviceEnd);
    const dayNumber = inRange ? dayDiff(serviceStart, d) + 1 : null;
    const remainingToEnd = inRange ? Math.max(0, dayDiff(d, serviceEnd)) : null;

    let leaveDayOfTotal: number | null = null;
    if (status && (status.kind === "on_leave" || status.kind === "return_day")) {
      leaveDayOfTotal = dayDiff(status.leave.start, d) + 1;
    }

    return {
      date: d,
      inRange,
      isStart,
      isEnd,
      isToday,
      status,
      holidays,
      totalServiceDays,
      dayNumber,
      remainingToEnd,
      leaveDayOfTotal,
    };
  }, [selectedDate, serviceStart, serviceEnd, today, leaves, holidayMap]);

  return (
    <section className="panel calendar-panel" aria-label="تقويم الخدمة والإجازات والمناسبات">
      <div className="calendar-top-header">
        <div>
          <span className="section-kicker">SERVICE & LEAVE CALENDAR</span>
          <h2>تقويم الخدمة والإجازات والمناسبات</h2>
        </div>

        <div className="calendar-nav-controls">
          <button
            type="button"
            className="cal-today-btn"
            onClick={handleJumpToday}
          >
            <CalendarIcon size={13} />
            اليوم
          </button>

          <div className="cal-month-switcher">
            <button
              type="button"
              className="icon-btn"
              onClick={handlePrevMonth}
              disabled={!canGoPrev}
              aria-label="الشهر السابق"
              title="الشهر السابق"
            >
              <ChevronRight size={15} />
            </button>
            <span className="cal-current-month">{formatMonthYear(viewMonth)}</span>
            <button
              type="button"
              className="icon-btn"
              onClick={handleNextMonth}
              disabled={!canGoNext}
              aria-label="الشهر التالي"
              title="الشهر التالي"
            >
              <ChevronLeft size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Month Selector Strip */}
      <div className="cal-months-strip" role="tablist" aria-label="اختر الشهر">
        {serviceMonths.map((m) => {
          const isSelectedMonth =
            m.getFullYear() === viewMonth.getFullYear() &&
            m.getMonth() === viewMonth.getMonth();
          const isCurrentMonth =
            !!today &&
            m.getFullYear() === today.getFullYear() &&
            m.getMonth() === today.getMonth();

          return (
            <button
              key={`${m.getFullYear()}-${m.getMonth()}`}
              type="button"
              role="tab"
              aria-selected={isSelectedMonth}
              className={`cal-month-pill ${isSelectedMonth ? "active" : ""} ${
                isCurrentMonth ? "current" : ""
              }`}
              onClick={() => setViewMonth(m)}
            >
              {formatMonthShort(m)}
            </button>
          );
        })}
      </div>

      {/* Month Summary & Legend */}
      <div className="cal-meta-bar">
        <div className="cal-legend">
          <span className="legend-item">
            <i className="legend-dot service" /> في الخدمة
          </span>
          <span className="legend-item">
            <i className="legend-dot leave" /> إجازة
          </span>
          <span className="legend-item">
            <i className="legend-dot return" /> يوم العودة (8 م)
          </span>
          <span className="legend-item">
            <i className="legend-dot holiday" /> مناسبة / عيد
          </span>
          <span className="legend-item">
            <i className="legend-dot milestone" /> بداية / تسريح
          </span>
        </div>

        <div className="cal-month-summary">
          <span className="summary-chip service">
            <Shield size={12} /> {monthStats.serviceDays.toLocaleString("ar-EG")} يوم خدمة
          </span>
          <span className="summary-chip leave">
            <Sun size={12} /> {monthStats.leaveDays.toLocaleString("ar-EG")} يوم إجازة
          </span>
          <span className="summary-chip holiday">
            <Sparkles size={12} /> {monthStats.monthHolidays.length.toLocaleString("ar-EG")} مناسبة
          </span>
        </div>
      </div>

      {/* Main Split: Calendar Grid + Day Inspector */}
      <div className="cal-body-grid">
        <div className="cal-grid-wrap">
          <div className="cal-weekdays">
            {WEEKDAYS_AR.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
          </div>

          <div className="cal-days-grid">
            {calendarDays.map((cellDate) => {
              const key = toDateKey(cellDate);
              const isCurrentMonth = cellDate.getMonth() === viewMonth.getMonth();
              const inServiceRange =
                cellDate >= serviceStart && cellDate <= serviceEnd;
              const isToday = !!today && cellDate.getTime() === today.getTime();
              const isSelected =
                cellDate.getTime() === startOfDay(selectedDate).getTime();
              const isPast = !!today && cellDate < today;
              const isStart = cellDate.getTime() === serviceStart.getTime();
              const isEnd = cellDate.getTime() === serviceEnd.getTime();

              const status = inServiceRange
                ? getDateLeaveStatus(cellDate, leaves)
                : null;
              const dayHolidays = holidayMap.get(key) ?? [];
              const hasHoliday = dayHolidays.length > 0;

              let stateClass = "out-of-range";
              if (inServiceRange) {
                if (status?.kind === "on_leave") stateClass = "is-leave";
                else if (status?.kind === "return_day") stateClass = "is-return";
                else stateClass = "is-service";
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cellDate);
                    if (!isCurrentMonth) {
                      const targetMonth = new Date(
                        cellDate.getFullYear(),
                        cellDate.getMonth(),
                        1
                      );
                      const minMonth = new Date(
                        serviceStart.getFullYear(),
                        serviceStart.getMonth(),
                        1
                      );
                      const maxMonth = new Date(
                        serviceEnd.getFullYear(),
                        serviceEnd.getMonth(),
                        1
                      );
                      if (targetMonth >= minMonth && targetMonth <= maxMonth) {
                        setViewMonth(targetMonth);
                      }
                    }
                  }}
                  className={`cal-day-cell ${stateClass} ${
                    isCurrentMonth ? "" : "outside-month"
                  } ${isToday ? "is-today" : ""} ${
                    isSelected ? "is-selected" : ""
                  } ${isPast && inServiceRange ? "is-past" : ""} ${
                    isStart || isEnd ? "is-milestone" : ""
                  } ${hasHoliday ? "has-holiday" : ""}`}
                  aria-label={`${formatDate(cellDate)}${
                    hasHoliday ? ` - ${dayHolidays.map((h) => h.name).join("، ")}` : ""
                  }`}
                >
                  <div className="cal-day-top">
                    <span className="cal-day-num">
                      {cellDate.getDate().toLocaleString("ar-EG")}
                    </span>
                    <div className="cal-day-markers">
                      {isToday && <span className="cal-today-tag">اليوم</span>}
                      {isStart && <span className="cal-milestone-tag">البداية</span>}
                      {isEnd && <span className="cal-milestone-tag end">التسريح</span>}
                      {status?.kind === "return_day" && !isEnd && (
                        <span className="cal-return-tag">8 م</span>
                      )}
                    </div>
                  </div>

                  <div className="cal-day-bottom">
                    {hasHoliday && (
                      <span
                        className="cal-holiday-chip"
                        title={dayHolidays.map((h) => h.name).join(" • ")}
                      >
                        ✦ {dayHolidays[0].name}
                      </span>
                    )}
                    {!hasHoliday && inServiceRange && (
                      <span className="cal-day-sublabel">
                        {status?.kind === "on_leave"
                          ? `إجازة ${status.leave.index.toLocaleString("ar-EG")}`
                          : status?.kind === "return_day"
                            ? "عودة"
                            : "خدمة"}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side Inspector: Selected Day + Month Occasions */}
        <aside className="cal-inspector">
          <div className="inspector-card">
            <div className="inspector-date-head">
              <span className="section-kicker">DAY DETAILS</span>
              <h3>{formatWeekday(selectedDetails.date)}</h3>
              <p>{formatDate(selectedDetails.date)}</p>
            </div>

            {selectedDetails.inRange && selectedDetails.status ? (
              <>
                <div
                  className={`inspector-status-box ${
                    selectedDetails.isEnd
                      ? "milestone"
                      : selectedDetails.status.kind === "on_leave"
                        ? "leave"
                        : selectedDetails.status.kind === "return_day"
                          ? "return"
                          : "service"
                  }`}
                >
                  <div className="inspector-status-title">
                    {selectedDetails.isEnd ? (
                      <>
                        <Flag size={16} />
                        <b>يوم التسريح ونهاية الخدمة 🏁</b>
                      </>
                    ) : selectedDetails.isStart ? (
                      <>
                        <Flag size={16} />
                        <b>بداية رحلة الخدمة</b>
                      </>
                    ) : selectedDetails.status.kind === "on_leave" ? (
                      <>
                        <HomeIcon size={16} />
                        <b>
                          في إجازة (رقم{" "}
                          {selectedDetails.status.leave.index.toLocaleString("ar-EG")})
                        </b>
                      </>
                    ) : selectedDetails.status.kind === "return_day" ? (
                      <>
                        <Clock size={16} />
                        <b>
                          يوم العودة للخدمة (إجازة{" "}
                          {selectedDetails.status.leave.index.toLocaleString("ar-EG")})
                        </b>
                      </>
                    ) : (
                      <>
                        <Shield size={16} />
                        <b>في الخدمة العسكرية</b>
                      </>
                    )}
                  </div>

                  <p className="inspector-status-desc">
                    {selectedDetails.status.kind === "on_leave" &&
                    selectedDetails.leaveDayOfTotal
                      ? `اليوم ${selectedDetails.leaveDayOfTotal.toLocaleString(
                          "ar-EG"
                        )} من ${LEAVE_DURATION.toLocaleString("ar-EG")} أيام إجازة.`
                      : selectedDetails.status.kind === "return_day"
                        ? "آخر يوم في الإجازة — موعد العودة بحد أقصى الساعة 8:00 مساءً."
                        : "يوم خدمة مجدول ضمن دورة الـ 20 يوم."}
                  </p>
                </div>

                {selectedDetails.dayNumber !== null &&
                  selectedDetails.remainingToEnd !== null && (
                    <div className="inspector-metrics">
                      <div>
                        <span>ترتيب اليوم</span>
                        <b>
                          {selectedDetails.dayNumber.toLocaleString("ar-EG")} /{" "}
                          {(selectedDetails.totalServiceDays + 1).toLocaleString(
                            "ar-EG"
                          )}
                        </b>
                      </div>
                      <div>
                        <span>المتبقي للتسريح</span>
                        <b>
                          {selectedDetails.remainingToEnd.toLocaleString("ar-EG")} يوم
                        </b>
                      </div>
                    </div>
                  )}
              </>
            ) : (
              <div className="inspector-status-box neutral">
                <div className="inspector-status-title">
                  <CalendarIcon size={16} />
                  <b>خارج فترة الخدمة</b>
                </div>
                <p className="inspector-status-desc">
                  فترة الخدمة من {formatDate(serviceStart)} إلى{" "}
                  {formatDate(serviceEnd)}.
                </p>
              </div>
            )}

            {selectedDetails.holidays.length > 0 && (
              <div className="inspector-holidays">
                <span className="inspector-subhead">مناسبات هذا اليوم</span>
                {selectedDetails.holidays.map((h) => (
                  <div className="inspector-holiday-card" key={h.name}>
                    <Sparkles size={14} />
                    <div>
                      <b>{h.name}</b>
                      <span>
                        {h.type}
                        {h.estimated ? " • تاريخ تقديري" : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="inspector-card month-occasions-card">
            <span className="section-kicker">THIS MONTH OCCASIONS</span>
            <h4>مناسبات {formatMonthYear(viewMonth)}</h4>

            {monthStats.monthHolidays.length > 0 ? (
              <div className="month-occasions-list">
                {monthStats.monthHolidays.map(({ date, holiday, isLeave }) => (
                  <button
                    key={holiday.date + holiday.name}
                    type="button"
                    className={`month-occasion-row ${
                      toDateKey(date) === toDateKey(selectedDetails.date)
                        ? "active"
                        : ""
                    }`}
                    onClick={() => setSelectedDate(date)}
                  >
                    <span className="occasion-day-num">
                      {date.getDate().toLocaleString("ar-EG")}
                    </span>
                    <div className="occasion-text">
                      <b>{holiday.name}</b>
                      <span>{holiday.type}</span>
                    </div>
                    <span
                      className={`occasion-badge ${
                        isLeave ? "leave" : "service"
                      }`}
                    >
                      {isLeave ? "إجازة" : "خدمة"}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="month-occasions-empty">
                لا توجد مناسبات أو أعياد مسجلة في هذا الشهر.
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
