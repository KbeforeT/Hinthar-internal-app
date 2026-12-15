export const SCHOOL_TIME_ZONE = "Asia/Yangon";

const ymdFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SCHOOL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function cn(...inputs: (string | false | null | undefined)[]): string {
  return inputs.filter(Boolean).join(" ");
}

/** Business calendar date in Asia/Yangon -> "YYYY-MM-DD" */
export function schoolDate(date = new Date()): string {
  return ymdFormatter.format(date);
}

/** Business calendar month in Asia/Yangon -> "YYYY-MM" */
export function schoolMonth(date = new Date()): string {
  return schoolDate(date).slice(0, 7);
}

export function toLocalDateString(date = new Date()): string {
  return schoolDate(date);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    timeZone: SCHOOL_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: SCHOOL_TIME_ZONE,
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
