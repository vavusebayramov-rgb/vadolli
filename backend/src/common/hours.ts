/**
 * İş saatları: "09:00–22:00", "10:00–02:00" (gecəyarıdan sonra), "24 saat"; qalanı ("Razılaşma ilə") — naməlum.
 * Vaxt həmişə İstanbul vaxtı ilə (UTC+3, yay vaxtı yoxdur) hesablanır, istifadəçinin saat qurşağından asılı deyil.
 */
export const ISTANBUL_OFFSET_MIN = 180;
const RANGE = /^([01]\d|2[0-3]):([0-5]\d)\s*[–—-]\s*([01]\d|2[0-4]):([0-5]\d)$/;

export function istanbulMinute(now = new Date()) {
  return (now.getUTCHours() * 60 + now.getUTCMinutes() + ISTANBUL_OFFSET_MIN) % 1440;
}

/** true / false, və ya saat formatı tanınmırsa null. */
export function isOpenAt(hours: string, minute: number): boolean | null {
  const h = hours.trim().toLowerCase();
  if (/^24\s*(saat|hours?|saat açık|ч)/.test(h) || h === '24/7') return true;
  const m = RANGE.exec(h);
  if (!m) return null;
  const open = +m[1] * 60 + +m[2];
  let close = +m[3] * 60 + +m[4];
  if (close === 0) close = 1440;
  if (open === close) return true;
  return open < close ? minute >= open && minute < close : minute >= open || minute < close;
}

const OPEN_SQL = `(substr(o.hours, 1, 2)::int * 60 + substr(o.hours, 4, 2)::int)`;
const CLOSE_SQL = `(CASE WHEN right(o.hours, 5) = '00:00' THEN 1440 ELSE substr(right(o.hours, 5), 1, 2)::int * 60 + substr(right(o.hours, 5), 4, 2)::int END)`;

/** SQL şərti (Postgres) — isOpenAt() ilə eyni qaydalar; `:minute` parametri istanbulMinute()-dir. */
export const OPEN_NOW_SQL = `(CASE
  WHEN o.hours ~* '^24 *saat' THEN true
  WHEN o.hours ~ '^([01][0-9]|2[0-3]):[0-5][0-9] *[–—-] *([01][0-9]|2[0-4]):[0-5][0-9]$' THEN (
    ${OPEN_SQL} = ${CLOSE_SQL}
    OR (${OPEN_SQL} < ${CLOSE_SQL} AND :minute >= ${OPEN_SQL} AND :minute < ${CLOSE_SQL})
    OR (${OPEN_SQL} > ${CLOSE_SQL} AND (:minute >= ${OPEN_SQL} OR :minute < ${CLOSE_SQL})))
  ELSE false END)`;
