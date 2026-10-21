export const SERVICES: { service: string; type: string; rate: number }[] = [
  { service: 'Snooker 1', type: 'Snooker', rate: 4.0 },
  { service: 'Snooker 2', type: 'Snooker', rate: 4.0 },
  { service: 'Pool 1', type: 'Pool', rate: 2.0 },
  { service: 'Pool 2', type: 'Pool', rate: 2.0 },
  { service: 'PS5', type: 'PS5', rate: 2.0 },
];

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card'] as const;

export function money(value: number): string {
  return `₹${(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function duration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDateTime(iso: string | null): string {
  if (!iso) return '—';
  return `${fmtDate(iso)}, ${new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
}

export function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}
