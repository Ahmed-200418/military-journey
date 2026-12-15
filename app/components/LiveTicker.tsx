"use client";

import { useEffect, useState } from "react";
import { splitCountdown } from "../data/militaryData";

export function LiveClock() {
  const [timeStr, setTimeStr] = useState("--:--:--");

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const update = () => setTimeStr(fmt.format(new Date()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, []);

  return <span className="top-clock">{timeStr}</span>;
}

export function LiveCountdown({ targetMs }: { targetMs: number }) {
  const [countdown, setCountdown] = useState(() =>
    splitCountdown(targetMs - Date.now())
  );

  useEffect(() => {
    const update = () => {
      setCountdown(splitCountdown(targetMs - Date.now()));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);

  return (
    <div className="countdown-digits" dir="ltr">
      <div className="digit-box">
        <strong>{String(countdown.days).padStart(2, "0")}</strong>
        <span>يوم</span>
      </div>
      <span className="digit-sep">:</span>
      <div className="digit-box">
        <strong>{String(countdown.hours).padStart(2, "0")}</strong>
        <span>ساعة</span>
      </div>
      <span className="digit-sep">:</span>
      <div className="digit-box">
        <strong>{String(countdown.minutes).padStart(2, "0")}</strong>
        <span>دقيقة</span>
      </div>
      <span className="digit-sep">:</span>
      <div className="digit-box seconds">
        <strong>{String(countdown.seconds).padStart(2, "0")}</strong>
        <span>ثانية</span>
      </div>
    </div>
  );
}
