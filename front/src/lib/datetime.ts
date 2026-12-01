const formatter = new Intl.DateTimeFormat('ja-JP', {
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('ja-JP', { hour: '2-digit', minute: '2-digit' });

/** "1/15(水) 10:00 – 11:00" for a period on one day. */
export const formatPeriod = (startAt: string, endAt: string): string =>
  `${formatter.format(new Date(startAt))} – ${timeFormatter.format(new Date(endAt))}`;

/** Converts a `datetime-local` input value, which has no zone, to an ISO 8601 instant. */
export const localInputToIso = (value: string): string => new Date(value).toISOString();
