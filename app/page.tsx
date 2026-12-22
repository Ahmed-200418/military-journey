"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  Flame,
  Home as HomeIcon,
  Hourglass,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
  Timer,
} from "lucide-react";
import { AnimatedCounter } from "./components/AnimatedCounter";
import { LiveClock, LiveCountdown } from "./components/LiveTicker";
import { Reveal } from "./components/Reveal";
import { ServiceCalendar } from "./components/ServiceCalendar";
import {
  HOLIDAYS,
  LEAVE_DURATION,
  QUOTES,
  SERVICE_CYCLE,
  SERVICE_END_STR,
  SERVICE_START_STR,
  dateFrom,
  dayDiff,
  formatDate,
  formatShort,
  formatWeekday,
  generateLeaves,
  getDateLeaveStatus,
  getMonthsAndDays,
  getReturnDeadline,
  plural,
  startOfDay,
} from "./data/militaryData";

type HolidayFilter = "all" | "leave" | "service";

export default function Home() {
  const [now, setNow] = useState<Date | null>(null);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [autoRotateQuotes, setAutoRotateQuotes] = useState(true);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [showAllLeaves, setShowAllLeaves] = useState(false);
  const [showAllHolidays, setShowAllHolidays] = useState(false);
  const [holidayFilter, setHolidayFilter] = useState<HolidayFilter>("all");

  // Update main page state once per minute (seconds are isolated in LiveClock/LiveCountdown)
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-rotate motivational quotes every 10 seconds
  useEffect(() => {
    if (!autoRotateQuotes) return;
    const timer = window.setInterval(() => {
      setQuoteIndex((i) => (i + 1) % QUOTES.length);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [autoRotateQuotes]);

  const start = useMemo(() => dateFrom(SERVICE_START_STR), []);
  const end = useMemo(() => dateFrom(SERVICE_END_STR), []);
  const leaves = useMemo(() => generateLeaves(), []);

  const today = now ? startOfDay(now) : null;
  const totalDays = dayDiff(start, end); // 365 days

  // Elapsed & Remaining in days + exact calendar months & days
  const clampedToday = today
    ? today < start
      ? start
      : today > end
        ? end
        : today
    : start;

  const elapsedDays = today ? Math.min(totalDays, Math.max(0, dayDiff(start, today))) : 0;
  const remainingDays = Math.max(0, totalDays - elapsedDays);

  const elapsedParts = useMemo(
    () => getMonthsAndDays(start, clampedToday),
    [start, clampedToday]
  );
  const remainingParts = useMemo(
    () => getMonthsAndDays(clampedToday, end),
    [clampedToday, end]
  );

  // Live continuous progress percentage (smoothly accounts for time of day)
  const progress = useMemo(() => {
    if (!now) return 0;
    const totalMs = end.getTime() - start.getTime();
    const elapsedMs = Math.min(totalMs, Math.max(0, now.getTime() - start.getTime()));
    return (elapsedMs / totalMs) * 100;
  }, [now, start, end]);

  // Active leave checks up to 8:00 PM on the return day (leave.end)
  const activeLeave = useMemo(() => {
    if (!now) return undefined;
    return leaves.find(
      (l) => now >= l.start && now <= getReturnDeadline(l)
    );
  }, [now, leaves]);

  const isReturnDayToday = useMemo(() => {
    if (!today || !activeLeave) return false;
    return today.getTime() === activeLeave.end.getTime();
  }, [today, activeLeave]);

  const nextLeave = useMemo(() => {
    if (!now || !today) return leaves[0];
    return leaves.find((l) => {
      if (activeLeave && l.index === activeLeave.index) return false;
      return l.start > today || (l.start.getTime() === today.getTime() && now < l.start);
    });
  }, [now, today, leaves, activeLeave]);

  const completedLeaves = useMemo(() => {
    if (!now) return [];
    return leaves.filter((l) => now > getReturnDeadline(l));
  }, [now, leaves]);

  // Live countdown target:
  // - If currently on leave: count down to 8:00 PM on leave.end
  // - Else if there is a next leave: count down to nextLeave.start (00:00)
  // - Else: count down to service end
  const liveTarget = useMemo(() => {
    if (activeLeave) {
      return {
        label: isReturnDayToday
          ? "متبقي على موعد العودة (8:00 مساءً)"
          : `متبقي في الإجازة ${activeLeave.index.toLocaleString("ar-EG")} (حتى 8:00 مساءً)`,
        targetDate: getReturnDeadline(activeLeave),
        mode: "leave" as const,
      };
    }
    if (nextLeave) {
      return {
        label: `متبقي على الإجازة رقم ${nextLeave.index.toLocaleString("ar-EG")}`,
        targetDate: nextLeave.start,
        mode: "service" as const,
      };
    }
    return {
      label: "متبقي على يوم التسريح",
      targetDate: end,
      mode: "finish" as const,
    };
  }, [activeLeave, isReturnDayToday, nextLeave, end]);

  const leaveCountdownDays = activeLeave
    ? today
      ? Math.max(0, dayDiff(today, activeLeave.end))
      : 0
    : nextLeave && today
      ? Math.max(0, dayDiff(today, nextLeave.start))
      : 0;

  // Enrich holidays with leave status (في إجازة vs يوم العودة vs في الخدمة)
  const enrichedHolidays = useMemo(() => {
    return HOLIDAYS.map((holiday) => {
      const date = dateFrom(holiday.date);
      const status = getDateLeaveStatus(date, leaves);
      const daysUntil = today ? dayDiff(today, date) : 0;
      const isLeave = status.kind === "on_leave" || status.kind === "return_day";
      return {
        ...holiday,
        dateObj: date,
        status,
        isLeave,
        daysUntil,
      };
    });
  }, [leaves, today]);

  const leaveHolidaysCount = useMemo(
    () => enrichedHolidays.filter((h) => h.isLeave).length,
    [enrichedHolidays]
  );
  const serviceHolidaysCount = enrichedHolidays.length - leaveHolidaysCount;

  const filteredHolidays = useMemo(() => {
    return enrichedHolidays.filter((h) => {
      if (holidayFilter === "leave") return h.isLeave;
      if (holidayFilter === "service") return !h.isLeave;
      return true;
    });
  }, [enrichedHolidays, holidayFilter]);

  const displayedHolidays = showAllHolidays
    ? filteredHolidays
    : filteredHolidays.slice(0, 6);

  const displayedLeaves = showAllLeaves ? leaves : leaves.slice(0, 5);

  const progressCircumference = 2 * Math.PI * 76;
  const ringOffset = progressCircumference * (1 - progress / 100);
  const currentQuote = QUOTES[quoteIndex];

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(currentQuote.text);
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <main className="page-shell">
      {/* Animated Ambient Background */}
      <div className="ambient-grid" aria-hidden="true" />
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="ambient ambient-three" aria-hidden="true" />

      {/* Top Navigation Bar */}
      <header className="topbar hero-anim-1">
        <a className="brand" href="#">
          <span className="brand-mark">
            <Shield size={19} strokeWidth={2.4} />
          </span>
          <span>
            <b>Military Journey</b>
            <small>رفيقك في رحلة الخدمة العسكرية</small>
          </span>
        </a>

        <div className="top-meta">
          <span
            className={`top-status-badge ${
              activeLeave ? (isReturnDayToday ? "warn" : "leave") : "service"
            }`}
          >
            <span className="live-dot" />
            {activeLeave
              ? isReturnDayToday
                ? "يوم العودة (حتى 8 مساءً)"
                : `في إجازة حالياً (إجازة ${activeLeave.index.toLocaleString("ar-EG")})`
              : "في الخدمة حالياً"}
          </span>
          <span className="top-date">
            {today ? formatDate(today) : "..."}
            <LiveClock />
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-anim-1">
            <span className="eyebrow-line" />
            سنة واحدة وهتعدّي.. خليك ثابت ومكمل
          </div>

          <h1 className="hero-anim-2">
            كل يوم بيقرّبك
            <br />
            <span>من لحظة التسريح.</span>
          </h1>

          <p className="hero-anim-3">
            تابع رحلتك العسكرية لحظة بلحظة: نسبة الإنجاز المئوية، الشهور والأيام
            المنقضية والمتبقية، جدول إجازاتك بالكامل مع موعد العودة الساعة{" "}
            <strong>8:00 مساءً</strong>، وهل الأعياد والمناسبات الجاية هتكون
            فيها في الإجازة ولا في الخدمة.
          </p>

          <div className="hero-chips hero-anim-4">
            <span>
              <Calendar size={13} /> بداية الخدمة: 25 نوفمبر 2026
            </span>
            <span>
              <Flag size={13} /> التسريح: 25 نوفمبر 2027
            </span>
            <span>
              <Timer size={13} /> النظام: {SERVICE_CYCLE} يوم خدمة /{" "}
              {LEAVE_DURATION} أيام إجازة
            </span>
          </div>

          {/* Live Milestone Ticker Banner */}
          <div className="live-ticker-card hero-anim-5">
            <div className="live-ticker-head">
              <span className="live-ticker-title">
                <Clock size={14} /> {liveTarget.label}
              </span>
              {activeLeave && (
                <span className="return-rule-pill">
                  العودة {formatDate(activeLeave.end)} بحد أقصى 8:00 م
                </span>
              )}
            </div>
            <LiveCountdown targetMs={liveTarget.targetDate.getTime()} />
          </div>
        </div>

        {/* Hero Visual: Seamless Portrait Cutout + Progress Ring Card */}
        <div className="hero-visual hero-anim-3">
          <div className="portrait-stage">
            <div className="portrait-halo" aria-hidden="true" />
            <img
              src="/portrait.png"
              alt="صورة شخصية بالزي الرسمي للشرطة المصرية"
              className="portrait-img"
              width={340}
              height={340}
            />
          </div>

          <div className="progress-card">
            <div className="card-topline">
              <span>نسبة اكتمال الخدمة</span>
              <span className={`status-pill ${activeLeave ? "on-leave" : ""}`}>
                <i />
                {activeLeave ? "في إجازة" : "مستمرين"}
              </span>
            </div>

            <div className="ring-wrap">
              <div className="ring-glow" aria-hidden="true" />
              <svg
                className="progress-ring"
                viewBox="0 0 180 180"
                aria-label={`نسبة الإنجاز ${progress.toFixed(2)}%`}
              >
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#c69934" />
                    <stop offset="100%" stopColor="#f6dc8d" />
                  </linearGradient>
                </defs>
                <circle className="ring-track" cx="90" cy="90" r="76" />
                <circle
                  className="ring-value"
                  cx="90"
                  cy="90"
                  r="76"
                  stroke="url(#ringGrad)"
                  strokeDasharray={progressCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="ring-label">
                <strong>
                  {progress.toFixed(2)}
                  <small>%</small>
                </strong>
                <span>من إجمالي {totalDays.toLocaleString("ar-EG")} يوم</span>
              </div>
            </div>

            <div className="ring-mini-stats">
              <div>
                <small>عدّى</small>
                <b>
                  {elapsedParts.months} {plural(elapsedParts.months, "شهر", "شهرين", "شهور", "شهر")} و{" "}
                  {elapsedParts.days} {plural(elapsedParts.days, "يوم", "يومين", "أيام", "يوم")}
                </b>
              </div>
              <div>
                <small>فاضل</small>
                <b>
                  {remainingParts.months} {plural(remainingParts.months, "شهر", "شهرين", "شهور", "شهر")} و{" "}
                  {remainingParts.days} {plural(remainingParts.days, "يوم", "يومين", "أيام", "يوم")}
                </b>
              </div>
            </div>

            <div className="progress-foot">
              <span>25 نوفمبر 2026</span>
              <span>25 نوفمبر 2027</span>
            </div>
            <div className="progress-bar">
              <span style={{ width: `${Math.max(1.5, progress)}%` }} />
            </div>
          </div>
        </div>
      </section>

      {/* Countdown & Stats Grid */}
      <Reveal>
        <section className="section-heading">
          <div>
            <span className="section-kicker">SERVICE METRICS</span>
            <h2>ملخص الخدمة والعد التنازلي</h2>
          </div>
          <span className="section-note">تحديث لحظي بالشهور والأيام</span>
        </section>
      </Reveal>

      <section className="stats-grid">
        <Reveal delay={40}>
          <article className="stat-card main-stat">
            <div className="stat-icon">
              <Hourglass size={18} />
            </div>
            <span className="stat-label">فاضل على التسريح</span>
            <strong className="big-number">
              <AnimatedCounter value={remainingDays} /> <small>يوم</small>
            </strong>
            <div className="stat-sub">
              {remainingParts.months}{" "}
              {plural(remainingParts.months, "شهر", "شهرين", "شهور", "شهر")} و{" "}
              {remainingParts.days}{" "}
              {plural(remainingParts.days, "يوم", "يومين", "أيام", "يوم")}
            </div>
            <div className="stat-bottom">
              <span>نهاية الخدمة: 25 نوفمبر 2027</span>
              <span className="arrow">←</span>
            </div>
          </article>
        </Reveal>

        <Reveal delay={110}>
          <article className="stat-card">
            <div className="stat-icon purple">
              <Flame size={18} />
            </div>
            <span className="stat-label">عدّى من الخدمة</span>
            <strong className="number">
              <AnimatedCounter value={elapsedDays} /> <small>يوم</small>
            </strong>
            <div className="stat-sub">
              {elapsedParts.months}{" "}
              {plural(elapsedParts.months, "شهر", "شهرين", "شهور", "شهر")} و{" "}
              {elapsedParts.days}{" "}
              {plural(elapsedParts.days, "يوم", "يومين", "أيام", "يوم")} (من أصل{" "}
              {totalDays.toLocaleString("ar-EG")} يوم)
            </div>
            <div className="mini-track">
              <span style={{ width: `${Math.max(2, progress)}%` }} />
            </div>
          </article>
        </Reveal>

        <Reveal delay={180}>
          <article className={`stat-card ${activeLeave ? "leave-highlight" : ""}`}>
            <div className="stat-icon green">
              <HomeIcon size={18} />
            </div>
            <span className="stat-label">
              {activeLeave ? "أنت في إجازة حالياً 🎉" : "الإجازة القادمة"}
            </span>
            {activeLeave ? (
              <>
                <strong className="number">
                  {isReturnDayToday ? (
                    <>اليوم العودة</>
                  ) : (
                    <>
                      <AnimatedCounter value={leaveCountdownDays} />{" "}
                      <small>{plural(leaveCountdownDays, "يوم", "يومين", "أيام", "يوم")} للعودة</small>
                    </>
                  )}
                </strong>
                <div className="stat-sub">
                  العودة يوم {formatDate(activeLeave.end)} بحد أقصى 8:00 مساءً
                </div>
              </>
            ) : (
              <>
                <strong className="number">
                  <AnimatedCounter value={leaveCountdownDays} /> <small>يوم</small>
                </strong>
                <div className="stat-sub">
                  {nextLeave
                    ? `تبدأ ${formatDate(nextLeave.start)} (${formatWeekday(nextLeave.start)})`
                    : "لا توجد إجازات متبقية"}
                </div>
              </>
            )}
            <div className="stat-bottom">
              <span>
                {activeLeave
                  ? `الإجازة رقم ${activeLeave.index.toLocaleString("ar-EG")}`
                  : "كل 20 يوم خدمة ← 10 أيام إجازة"}
              </span>
              <span className="arrow">↗</span>
            </div>
          </article>
        </Reveal>

        <Reveal delay={250}>
          <article className="stat-card">
            <div className="stat-icon orange">
              <Sparkles size={18} />
            </div>
            <span className="stat-label">رصيد الإجازات</span>
            <strong className="number">
              <AnimatedCounter value={completedLeaves.length} />{" "}
              <small>من {leaves.length.toLocaleString("ar-EG")} إجازة</small>
            </strong>
            <div className="stat-sub">
              متبقي {(leaves.length - completedLeaves.length).toLocaleString("ar-EG")} إجازات بإجمالي{" "}
              {((leaves.length - completedLeaves.length) * LEAVE_DURATION).toLocaleString("ar-EG")} يوم
            </div>
            <div className="stat-bottom">
              <span>10 أيام لكل إجازة</span>
              <span className="arrow">✦</span>
            </div>
          </article>
        </Reveal>
      </section>

      {/* Main Content Grid: Leave Schedule + Motivation */}
      <section className="content-grid">
        <Reveal delay={80}>
          <div className="panel leave-panel">
            <div className="panel-heading">
              <div>
                <span className="section-kicker">LEAVE SCHEDULE</span>
                <h2>جدول الإجازات بالكامل</h2>
              </div>
              <span className="count-badge">{leaves.length.toLocaleString("ar-EG")} إجازة</span>
            </div>

            <div className="leave-summary">
              <div>
                <span>مدة الإجازة</span>
                <b>10 أيام شاملة العودة</b>
              </div>
              <div>
                <span>فترة الخدمة بين الإجازات</span>
                <b>20 يوم متواصل</b>
              </div>
              <div>
                <span>موعد العودة</span>
                <b>آخر يوم بحد أقصى 8:00 م</b>
              </div>
            </div>

            <div className="leave-list">
              {displayedLeaves.map((leave) => {
                const deadline = getReturnDeadline(leave);
                const isActive = !!now && now >= leave.start && now <= deadline;
                const isReturnToday =
                  isActive && !!today && today.getTime() === leave.end.getTime();
                const isPast = !!now && now > deadline;
                const isNext = !isActive && nextLeave?.index === leave.index;

                return (
                  <div
                    className={`leave-row ${isActive ? "active" : ""} ${
                      isPast ? "past" : ""
                    } ${isNext ? "upcoming" : ""}`}
                    key={leave.index}
                  >
                    <div className="leave-number">
                      {String(leave.index).padStart(2, "0")}
                    </div>
                    <div className="leave-info">
                      <b>
                        الإجازة {leave.index.toLocaleString("ar-EG")}
                        {isActive && <span className="inline-pulse" />}
                      </b>
                      <span>
                        من {formatDate(leave.start)} إلى {formatDate(leave.end)}{" "}
                        <em className="return-note">(العودة {formatShort(leave.end)} حتى 8 م)</em>
                      </span>
                    </div>
                    <div className="leave-duration">10 أيام</div>
                    <span
                      className={`leave-status ${
                        isReturnToday
                          ? "return"
                          : isActive
                            ? "on"
                            : isPast
                              ? "done"
                              : isNext
                                ? "next"
                                : ""
                      }`}
                    >
                      {isReturnToday
                        ? "يوم العودة 8 م"
                        : isActive
                          ? "إجازة حالية"
                          : isPast
                            ? "انتهت ✓"
                            : isNext
                              ? "القادمة"
                              : "مجدولة"}
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              className="text-button"
              onClick={() => setShowAllLeaves((v) => !v)}
            >
              {showAllLeaves
                ? "عرض أقل"
                : `عرض كل الإجازات (${leaves.length.toLocaleString("ar-EG")})`}
              <span>{showAllLeaves ? "↑" : "↓"}</span>
            </button>
          </div>
        </Reveal>

        {/* Side Column: Rich Motivational Quotes + Finish Line */}
        <div className="side-column">
          <Reveal delay={140}>
            <div className="panel quote-panel">
              <div className="quote-mark" aria-hidden="true">
                “
              </div>
              <div className="quote-top">
                <div>
                  <span className="section-kicker">DAILY MOTIVATION</span>
                  <h2>دفعة معنوية ليك</h2>
                </div>
                <span className="quote-tag">{currentQuote.tag}</span>
              </div>

              <div className="quote-body" key={quoteIndex}>
                <p>{currentQuote.text}</p>
              </div>

              {autoRotateQuotes && (
                <div className="quote-progress-track" aria-hidden="true">
                  <span key={`bar-${quoteIndex}`} />
                </div>
              )}

              <div className="quote-controls">
                <div className="quote-nav">
                  <button
                    className="icon-btn"
                    title="السابق"
                    aria-label="العبارة السابقة"
                    onClick={() =>
                      setQuoteIndex(
                        (i) => (i - 1 + QUOTES.length) % QUOTES.length
                      )
                    }
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    className="quote-button"
                    onClick={() =>
                      setQuoteIndex((i) => (i + 1) % QUOTES.length)
                    }
                  >
                    <RefreshCw size={12} /> رسالة تانية
                  </button>
                  <button
                    className="icon-btn"
                    title="التالي"
                    aria-label="العبارة التالية"
                    onClick={() =>
                      setQuoteIndex((i) => (i + 1) % QUOTES.length)
                    }
                  >
                    <ChevronLeft size={15} />
                  </button>
                </div>

                <div className="quote-actions">
                  <button
                    className="icon-btn"
                    title={autoRotateQuotes ? "إيقاف التبديل التلقائي" : "تشغيل التبديل التلقائي"}
                    aria-label="تبديل تلقائي"
                    onClick={() => setAutoRotateQuotes((v) => !v)}
                  >
                    {autoRotateQuotes ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <button
                    className="icon-btn"
                    title="نسخ العبارة"
                    aria-label="نسخ العبارة"
                    onClick={handleCopyQuote}
                  >
                    {copiedQuote ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                  <span className="quote-counter">
                    {(quoteIndex + 1).toLocaleString("ar-EG")} /{" "}
                    {QUOTES.length.toLocaleString("ar-EG")}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <div className="panel finish-panel">
              <span className="finish-icon">🏁</span>
              <div className="finish-info">
                <span className="section-kicker">THE FINISH LINE</span>
                <b>الخميس 25 نوفمبر 2027</b>
                <small>يوم التسريح.. بداية حكاية جديدة بطموح أكبر</small>
              </div>
            </div>
          </Reveal>

          <Reveal delay={240}>
            <div className="panel rhythm-panel">
              <span className="section-kicker">SERVICE RHYTHM</span>
              <div className="rhythm-bar">
                <div className="rhythm-service">
                  <b>20 يوم</b>
                  <span>في الخدمة</span>
                </div>
                <div className="rhythm-leave">
                  <b>10 أيام</b>
                  <span>إجازة (آخرها العودة 8 م)</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Interactive Service, Leave & Occasions Calendar */}
      <Reveal delay={100}>
        <ServiceCalendar leaves={leaves} today={today} />
      </Reveal>

      {/* Holidays & Occasions Section */}
      <Reveal delay={100}>
        <section className="panel holidays-panel">
          <div className="holidays-header">
            <div>
              <span className="section-kicker">EGYPTIAN OCCASIONS & LEAVE CHECK</span>
              <h2>الأعياد والمناسبات: في الخدمة ولا إجازة؟</h2>
            </div>

            <div className="holiday-stats-pills">
              <span className="pill-leave">
                <Sun size={13} /> {leaveHolidaysCount.toLocaleString("ar-EG")} مناسبة في الإجازة
              </span>
              <span className="pill-service">
                <Shield size={13} /> {serviceHolidaysCount.toLocaleString("ar-EG")} مناسبة في الخدمة
              </span>
            </div>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="فلترة المناسبات">
            <button
              role="tab"
              aria-selected={holidayFilter === "all"}
              className={`filter-tab ${holidayFilter === "all" ? "active" : ""}`}
              onClick={() => setHolidayFilter("all")}
            >
              الكل ({enrichedHolidays.length.toLocaleString("ar-EG")})
            </button>
            <button
              role="tab"
              aria-selected={holidayFilter === "leave"}
              className={`filter-tab ${holidayFilter === "leave" ? "active" : ""}`}
              onClick={() => setHolidayFilter("leave")}
            >
              هتكون في إجازة ({leaveHolidaysCount.toLocaleString("ar-EG")})
            </button>
            <button
              role="tab"
              aria-selected={holidayFilter === "service"}
              className={`filter-tab ${holidayFilter === "service" ? "active" : ""}`}
              onClick={() => setHolidayFilter("service")}
            >
              هتكون في الخدمة ({serviceHolidaysCount.toLocaleString("ar-EG")})
            </button>
          </div>

          <div className="holiday-grid">
            {displayedHolidays.map((holiday) => {
              const isPast = holiday.daysUntil < 0;
              const isToday = holiday.daysUntil === 0;
              return (
                <div
                  className={`holiday-item ${
                    holiday.isLeave ? "is-leave" : "is-service"
                  } ${isPast ? "is-past" : ""}`}
                  key={holiday.date + holiday.name}
                >
                  <div className="holiday-date">
                    <b>{holiday.dateObj.getDate().toLocaleString("ar-EG")}</b>
                    <span>
                      {new Intl.DateTimeFormat("ar-EG", { month: "short" }).format(
                        holiday.dateObj
                      )}
                    </span>
                  </div>

                  <div className="holiday-info">
                    <b>{holiday.name}</b>
                    <span>
                      {formatWeekday(holiday.dateObj)} • {holiday.type}
                      {holiday.estimated ? " (تقديري)" : ""}
                    </span>
                  </div>

                  <div className="holiday-meta">
                    <span
                      className={`holiday-status-badge ${
                        holiday.status.kind === "on_leave"
                          ? "on-leave"
                          : holiday.status.kind === "return_day"
                            ? "return-day"
                            : "in-service"
                      }`}
                    >
                      {holiday.status.kind === "on_leave"
                        ? `في إجازة 🎉 (إجازة ${holiday.status.leave.index.toLocaleString("ar-EG")})`
                        : holiday.status.kind === "return_day"
                          ? `يوم العودة ⏰ (حتى 8 م)`
                          : "في الخدمة 🫡"}
                    </span>
                    <span className="holiday-days">
                      {isToday
                        ? "اليوم"
                        : isPast
                          ? `مضى ${Math.abs(holiday.daysUntil).toLocaleString("ar-EG")} يوم`
                          : `بعد ${holiday.daysUntil.toLocaleString("ar-EG")} يوم`}
                    </span>
                  </div>
                </div>
              );
            })}
            {displayedHolidays.length === 0 && (
              <p className="empty-state">لا توجد مناسبات مطابقة للفلتر المختار.</p>
            )}
          </div>

          <p className="disclaimer">
            * التواريخ الهجرية تقديرية وقد تتغير يومًا حسب الرؤية الشرعية والإعلانات
            الرسمية. يتم حساب حالة كل مناسبة بناءً على جدول إجازاتك المجدول (10 أيام
            كل 20 يوم خدمة، مع احتساب آخر يوم في الإجازة يوم عودة حتى 8 مساءً).
          </p>

          {filteredHolidays.length > 6 && (
            <button
              className="text-button"
              onClick={() => setShowAllHolidays((v) => !v)}
            >
              {showAllHolidays
                ? "عرض أقل"
                : `عرض كل المناسبات (${filteredHolidays.length.toLocaleString("ar-EG")})`}
              <span>{showAllHolidays ? "↑" : "↓"}</span>
            </button>
          )}
        </section>
      </Reveal>

      {/* Bottom Motivation Strip */}
      <Reveal delay={120}>
        <section className="motivation-strip">
          <span className="strip-star">✦</span>
          <div>
            <b>افتكر أنت بدأت ليه..</b>
            <p>
              كل ساعة بتعدّي بتقربك من نهاية المشوار. خليك ثابت، استثمر وقتك، وكل
              يوم بيعدّي مش هيرجع تاني.
            </p>
          </div>
          <span className="strip-end">ONE DAY CLOSER.</span>
        </section>
      </Reveal>

      <footer>
        <a className="footer-brand" href="#">
          MILITARY JOURNEY <span>✦</span>
        </a>
        <span>صُممت علشان تفكّرك إن النهاية بتقرب كل يوم.</span>
        <span>2026 — 2027</span>
      </footer>
    </main>
  );
}
