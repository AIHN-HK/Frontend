const timeZone = 'Asia/Ho_Chi_Minh';
const date = new Intl.DateTimeFormat('vi-VN', { timeZone, day: 'numeric', month: 'numeric', year: 'numeric' });
const time = new Intl.DateTimeFormat('vi-VN', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false });

export function formatVietnamDate(value: string): string {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? date.format(timestamp) : value;
}

export function formatVietnamDateTime(value: string): string {
  // Older API versions return a preformatted date without an instant.
  if (!/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return value;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? `${date.format(timestamp)}, ${time.format(timestamp)}` : value;
}
