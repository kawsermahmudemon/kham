/** Files made in the browser: nothing is sent anywhere. */
function save(name: string, type: string, parts: string[]) {
  const url = URL.createObjectURL(new Blob(parts, { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const saveJson = (name: string, data: unknown) => save(name, 'application/json', [JSON.stringify(data, null, 2)]);

/** Deadlines for a phone's calendar, with a reminder a week and a day before. Dhaka is six hours ahead of UTC all year. */
export function saveDeadlines(list: { id: string; title: string; day: string; clock: string; link: string }[]) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const safe = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const events = list.flatMap((e) => {
    const at = new Date(`${e.day}T${e.clock}:00+06:00`);
    return ['BEGIN:VEVENT', `UID:${e.id}@kham`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(at)}`, `SUMMARY:${safe(e.title)}`, ...(e.link ? [`URL:${e.link}`] : []),
      ...['-P7D', '-P1D'].flatMap((t) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${safe(e.title)}`, `TRIGGER:${t}`, 'END:VALARM']), 'END:VEVENT'];
  });
  save('deadlines.ics', 'text/calendar;charset=utf-8', [['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kham//EN', ...events, 'END:VCALENDAR', ''].join('\r\n')]);
}
