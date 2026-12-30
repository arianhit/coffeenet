// Calendar exports contain the event title and dates only; workspace notes stay private.
export function calendarFile(event) {
  const escape = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const stamp = value => value.slice(0, 16).replace(/[-:]/g, '') + '00';
  const day = value => value.slice(0, 10).replace(/-/g, '');
  // Keep the original UID namespace so re-exported events retain their calendar identity.
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MT decoration//Project calendar//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VTIMEZONE', 'TZID:Europe/London', 'BEGIN:DAYLIGHT', 'DTSTART:19700329T010000', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701025T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${escape(event.id)}@moji.coffeenet`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `SUMMARY:${escape(event.title)}`,
    event.all_day ? `DTSTART;VALUE=DATE:${day(event.start)}` : `DTSTART;TZID=Europe/London:${stamp(event.start)}`,
    event.all_day ? `DTEND;VALUE=DATE:${day(event.end)}` : `DTEND;TZID=Europe/London:${stamp(event.end)}`,
    'END:VEVENT', 'END:VCALENDAR'];
  // Fold by UTF-8 octets, preserving Unicode titles and RFC 5545's 75-octet limit.
  return lines.map(line => { let out = '', length = 0; for (const char of line) { const size = new TextEncoder().encode(char).length; if (length + size > 75) { out += '\r\n '; length = 1; } out += char; length += size; } return out; }).join('\r\n') + '\r\n';
}

export function downloadCalendar(event) {
  const url = URL.createObjectURL(new Blob([calendarFile(event)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url;
  link.download = (event.title || 'MT appointment').replace(/[^a-z0-9 -]/gi, '').slice(0, 80) + '.ics';
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
