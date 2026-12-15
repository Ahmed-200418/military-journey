export const SERVICE_START_STR = "2026-11-25";
export const SERVICE_END_STR = "2027-11-25";
export const FIRST_LEAVE_STR = "2026-12-13";
export const LEAVE_DURATION = 10; // 10 days inclusive (e.g., Dec 13 -> Dec 22)
export const SERVICE_CYCLE = 20; // 20 days in service between leaves
export const LEAVE_INTERVAL = LEAVE_DURATION + SERVICE_CYCLE; // 30 days between leave starts
export const RETURN_DEADLINE_HOUR = 20; // 8:00 PM max return time on the last day of leave

export type Leave = {
  index: number;
  start: Date;
  end: Date; // Last day of leave AND return day by 8:00 PM
};

export type Holiday = {
  date: string;
  name: string;
  type: "إجازة رسمية" | "مناسبة دينية" | "مناسبة قومية";
  estimated?: boolean;
};

export type DateLeaveStatus =
  | { kind: "on_leave"; leave: Leave }
  | { kind: "return_day"; leave: Leave }
  | { kind: "in_service" };

export type MotivationalQuote = {
  text: string;
  tag: string;
};

// المناسبات والأعياد خلال فترة الخدمة (25 نوفمبر 2026 - 25 نوفمبر 2027)
// التواريخ الهجرية تقديرية وقد تتغير يومًا حسب الرؤية الشرعية والإعلانات الرسمية.
export const HOLIDAYS: Holiday[] = [
  { date: "2027-01-07", name: "عيد الميلاد المجيد", type: "إجازة رسمية" },
  { date: "2027-01-25", name: "عيد الشرطة وثورة 25 يناير", type: "إجازة رسمية" },
  { date: "2027-03-09", name: "وقفة عيد الفطر المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-03-10", name: "أول أيام عيد الفطر المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-03-11", name: "ثاني أيام عيد الفطر المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-03-12", name: "ثالث أيام عيد الفطر المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-04-25", name: "عيد تحرير سيناء", type: "إجازة رسمية" },
  { date: "2027-05-01", name: "عيد العمال", type: "إجازة رسمية" },
  { date: "2027-05-03", name: "شم النسيم", type: "إجازة رسمية" },
  { date: "2027-05-16", name: "وقفة عرفات", type: "مناسبة دينية", estimated: true },
  { date: "2027-05-17", name: "أول أيام عيد الأضحى المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-05-18", name: "ثاني أيام عيد الأضحى المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-05-19", name: "ثالث أيام عيد الأضحى المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-05-20", name: "رابع أيام عيد الأضحى المبارك", type: "مناسبة دينية", estimated: true },
  { date: "2027-06-06", name: "رأس السنة الهجرية", type: "مناسبة دينية", estimated: true },
  { date: "2027-06-30", name: "ذكرى ثورة 30 يونيو", type: "إجازة رسمية" },
  { date: "2027-07-23", name: "ذكرى ثورة 23 يوليو", type: "إجازة رسمية" },
  { date: "2027-08-15", name: "المولد النبوي الشريف", type: "مناسبة دينية", estimated: true },
  { date: "2027-10-06", name: "عيد القوات المسلحة (نصر أكتوبر)", type: "مناسبة قومية" },
];

export const QUOTES: MotivationalQuote[] = [
  { text: "كل يوم بيعدّي هو خطوة حقيقية أقرب للحظة التسريح وبداية حياتك الجديدة.", tag: "استمرار" },
  { text: "خليك قوي، أنت أقوى بكتير من الأيام الصعبة اللي بتمر بيها دلوقتي.", tag: "قوة" },
  { text: "الصبر مش مجرد انتظار.. الصبر إنك تكمل واقف على رجلك رغم التعب.", tag: "صبر" },
  { text: "افتكر دايمًا إن لكل مرحلة بداية ونهاية، ولكل تعب ثمرة هتلاقيها في طريقك.", tag: "أمل" },
  { text: "يوم ورا يوم.. العد التنازلي شغال ومش بيقف، والفرج بيقرب أكتر مما تتخيل.", tag: "تفاؤل" },
  { text: "أنت قدّها وقدود، واللي جاي بعد السنة دي هيكون أحلى وأوسع بإذن الله.", tag: "ثقة" },
  { text: "مشوارك بيقصر كل ساعة، وإرادتك هي اللي بتكسب في الآخر.", tag: "عزيمة" },
  { text: "الفترة دي بتبني فيك شخصية أصلب وصبر ما يتهدّش.. استثمرها في نفسك.", tag: "بناء" },
  { text: "سنة واحدة من عمرك هتعدّي كأنها حلم، وهتفضل فخور إنك عدّيتها بصلابة.", tag: "فخر" },
  { text: "ما تبصش على قد إيه فاضل، بص على إنك خلاص بدأت والطريق بيتآكل كل يوم.", tag: "منظور" },
  { text: "كل نوبة وراها راحة، وكل غربة عن البيت وراها رجوع مالي القلب فرحة.", tag: "راحة" },
  { text: "أهلك فخورين بيك ومستنيينك، خليك دايمًا قد الثقة دي.", tag: "عائلة" },
  { text: "الوقت اللي بيعدّي في الخدمة مش بيرجع تاني.. يعني كل دقيقة بتعدّي مكسب ليك.", tag: "إنجاز" },
  { text: "الرجولة مواقف، وأنت بتثبت لنفسك كل يوم إنك تقدر تتحمل وتكمل.", tag: "صلابة" },
  { text: "لما تحس إن اليوم طويل، افتكر تاريخ 25 نوفمبر 2027.. هييجي وهيعدّي.", tag: "هدف" },
  { text: "الإجازة الجاية بتقرب، وضحكة البيت وأكله الدافي مستنيينك.", tag: "إجازة" },
  { text: "مفيش تعب بيروح هدر عند ربنا.. كل لحظة صبر مكتوبة لك أجر وخير.", tag: "إيمان" },
  { text: "خلي بالك من صحتك ونفسيتك، وابتسم حتى في أصعب الأيام.", tag: "توازن" },
  { text: "الصحاب اللي بتكسبهم في الشدة هما السند الحقيقي اللي بيفضل معاك.", tag: "صحبة" },
  { text: "كل ما النسبة المئوية تزيد، افتكر إن الجزء الأصعب بقى ورا ضهرك.", tag: "تقدم" },
  { text: "رتّب أحلامك لبعد الجيش من دلوقتي.. السنة دي محطة تجهيز مش توقف.", tag: "تخطيط" },
  { text: "هتضحك على كل المواقف الصعبة دي قريب وأنت بتحكيها لصحابك بعد التسريح.", tag: "ذكريات" },
  { text: "ثباتك النهارده هو اللي هيخليك تقف قدام أي تحدي في شغلك وحياتك بكرة.", tag: "مستقبل" },
  { text: "مهما كان اليوم تقيل، آخره نوم، وبكرة يوم جديد أقرب للحرية.", tag: "إصرار" },
  { text: "إياك تستسلم للملل؛ خلي عندك هدف يومي صغير يهوّن عليك طول اليوم.", tag: "انضباط" },
  { text: "أعظم الانتصارات بتبدأ بصبر هادئ في أوقات محدش شايف تعبك فيها.", tag: "إرادة" },
  { text: "عدّي يومك بذكاء وهدوء، واحتسب تعبك، وهتلاقي الشهور بتطير.", tag: "حكمة" },
  { text: "بكرة ترجع لحياتك وشغلك وأحلامك بطاقة جديدة وخبرة محدش يقدر يشتريها.", tag: "انطلاق" },
  { text: "خليك فاكر: 365 يوم رقم ثابت، وكل يوم الصبح الرقم ده بينقص واحد للأبد.", tag: "حقيقة" },
  { text: "أنت بطل حكايتك.. كمّل المشوار بنفس الروح العالية لحد آخر يوم.", tag: "بطولة" },
];

export const DAY_MS = 86_400_000;

export function dateFrom(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + days);
  return result;
}

export function dayDiff(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / DAY_MS);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShort(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
  }).format(date);
}

export function formatWeekday(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    weekday: "long",
  }).format(date);
}

export function plural(
  n: number,
  one: string,
  two: string,
  few: string,
  many: string
): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return few;
  return many;
}

/**
 * Calendar-accurate months and days difference between two dates (from <= to).
 */
export function getMonthsAndDays(from: Date, to: Date): { months: number; days: number } {
  const a = startOfDay(from);
  const b = startOfDay(to);
  if (b <= a) return { months: 0, days: 0 };

  let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  const anchor = new Date(a.getFullYear(), a.getMonth() + months, a.getDate());

  if (anchor > b) {
    months -= 1;
  }

  const adjustedAnchor = new Date(a.getFullYear(), a.getMonth() + months, a.getDate());
  const days = dayDiff(adjustedAnchor, b);
  return { months, days };
}

export function generateLeaves(): Leave[] {
  const first = dateFrom(FIRST_LEAVE_STR);
  const serviceEnd = dateFrom(SERVICE_END_STR);
  const leaves: Leave[] = [];

  for (let i = 0; i < 15; i++) {
    const start = addDays(first, i * LEAVE_INTERVAL);
    if (start >= serviceEnd) break;
    const rawEnd = addDays(start, LEAVE_DURATION - 1);
    const end = rawEnd > serviceEnd ? serviceEnd : rawEnd;
    leaves.push({
      index: i + 1,
      start,
      end,
    });
  }

  return leaves;
}

/**
 * Checks whether a given calendar date falls in a leave, on a return day (last day of leave, max 8 PM), or in service.
 */
export function getDateLeaveStatus(date: Date, leaves: Leave[]): DateLeaveStatus {
  const d = startOfDay(date);
  for (const leave of leaves) {
    if (d >= leave.start && d < leave.end) {
      return { kind: "on_leave", leave };
    }
    if (d.getTime() === leave.end.getTime()) {
      return { kind: "return_day", leave };
    }
  }
  return { kind: "in_service" };
}

/**
 * Returns the exact Date object representing 8:00 PM on the leave's return day.
 */
export function getReturnDeadline(leave: Leave): Date {
  return new Date(
    leave.end.getFullYear(),
    leave.end.getMonth(),
    leave.end.getDate(),
    RETURN_DEADLINE_HOUR,
    0,
    0,
    0
  );
}

/**
 * Breaks a millisecond duration into days, hours, minutes, seconds.
 */
export function splitCountdown(ms: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}
