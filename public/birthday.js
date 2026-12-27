// 손주 생일 2주 전에 휴대폰 달력이 알려 주게 하는 일정. 빌드할 때 날짜마다 .ics 파일을 만들고, 화면에서도 같은 것을 쓴다.
const two = (n) => String(n).padStart(2, '0');
export const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// 윤년이 아닌 해로 세어 2월 29일에 알리는 일이 없게 한다. 그러면 해마다 돌아온다.
export function remindOn(m, d) { const t = new Date(2027, m - 1, d - 14); return { m: t.getMonth() + 1, d: t.getDate() }; }
export function daysLeft(m, d, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const next = Date.UTC(now.getFullYear(), m - 1, d);
  return Math.round(((next < today ? Date.UTC(now.getFullYear() + 1, m - 1, d) : next) - today) / 864e5);
}
function event(age, m, d, now) {
  const r = remindOn(m, d);
  const year = now.getFullYear() + (new Date(now.getFullYear(), r.m - 1, r.d, 10) < now ? 1 : 0);
  const day = `${year}${two(r.m)}${two(r.d)}`;
  return { start: `${day}T100000`, end: `${day}T103000`, title: '손주 생일 2주 전, 선물 고르기', url: `https://grandma-here.vercel.app/?call=${age}`, note: `${m}월 ${d}일이 손주 생일이에요. 갖고 싶은 선물을 들어 보세요.` };
}
export const calFile = (age, m, d) => `/cal/${age}-${two(m)}${two(d)}.ics`;
// 한 줄은 75바이트까지라서 넘으면 접는다(RFC 5545).
function fold(line) {
  const out = ['']; let size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 74) { out.push(' '); size = 1; }
    out[out.length - 1] += c; size += n;
  }
  return out.join('\r\n');
}
export function icsText(age, m, d, now = new Date()) {
  const e = event(age, m, d, now);
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//grandma-here//KO', 'BEGIN:VEVENT', `UID:${age}-${two(m)}${two(d)}@grandma-here.vercel.app`, `DTSTAMP:${e.start}Z`, `DTSTART:${e.start}`, `DTEND:${e.end}`, 'RRULE:FREQ=YEARLY', `SUMMARY:${e.title.replace(/,/g, '\\,')}`, `DESCRIPTION:${e.note} ${e.url}`, `URL:${e.url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e.title.replace(/,/g, '\\,')}`, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
export function googleUrl(age, m, d, now = new Date()) {
  const e = event(age, m, d, now);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${e.start}/${e.end}`, ctz: 'Asia/Seoul', details: `${e.note}\n${e.url}`, recur: 'RRULE:FREQ=YEARLY' })}`;
}
