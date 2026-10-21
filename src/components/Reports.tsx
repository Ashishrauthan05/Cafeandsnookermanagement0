import { CalendarDays, Receipt } from 'lucide-react';
import { useMemo, useState } from 'react';
import { supabase, type SaleRow } from '@/lib/supabase';
import { fmtTime, money, todayISODate } from '@/lib/utils';

type Props = {
  sales: SaleRow[];
};

export function Reports({ sales }: Props) {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const todaySales = useMemo(
    () => sales.filter((s) => s.created_at.slice(0, 10) === todayStr),
    [sales, todayStr],
  );
  const todayTotal = useMemo(
    () => todaySales.reduce((sum, s) => sum + Number(s.subtotal), 0),
    [todaySales],
  );

  const [date, setDate] = useState(todayISODate());
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [searched, setSearched] = useState(false);

  const total = useMemo(() => rows.reduce((s, r) => s + Number(r.subtotal), 0), [rows]);

  const generate = async () => {
    const from = `${date}T00:00:00`;
    const to = `${date}T23:59:59.999`;
    const { data } = await supabase
      .from('sales')
      .select('*')
      .gte('created_at', from)
      .lte('created_at', to)
      .order('created_at', { ascending: false });
    setRows((data as SaleRow[]) ?? []);
    setSearched(true);
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="glass rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Daily sales report</h2>
            <p className="text-sm text-slate-400 mt-0.5">Pick a date to see every receipt and the day's total.</p>
          </div>
          <div className="flex items-end gap-2">
            <div>
              <label className="label">Date</label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <input
                  type="date"
                  className="input pl-9 w-44"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
            <button className="btn-primary" onClick={generate}>
              <Receipt className="h-4 w-4" /> Generate
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TodaySalesCard total={todayTotal} count={todaySales.length} />
        <ReportStat label="Selected day total" value={money(total)} tone="jade" />
        <ReportStat label="Receipts (selected day)" value={`${rows.length}`} tone="sky" />
      </div>

      <div className="glass rounded-2xl p-5">
        {!searched ? (
          <div className="py-14 text-center text-sm text-slate-500">Select a date and generate a report.</div>
        ) : rows.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">No sales on this date.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-white/[0.06]">
                  <th className="py-3 px-4 font-semibold">Time</th>
                  <th className="py-3 px-4 font-semibold">Receipt</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {rows.map((r) => (
                  <tr key={r.id} className="transition hover:bg-white/[0.03]">
                    <td className="py-3 px-4 text-slate-300">{fmtTime(r.created_at)}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">#{r.id.slice(0, 8)}</td>
                    <td className="py-3 px-4 font-medium text-white">{r.customer_name}</td>
                    <td className="py-3 px-4">
                      <span className="chip bg-white/[0.06] text-slate-300">{r.payment_method}</span>
                    </td>
                    <td className="py-3 px-4 text-right tabular font-semibold text-jade-300">{money(Number(r.subtotal))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/[0.08]">
                  <td colSpan={4} className="py-3 px-4 text-right font-semibold text-white">Day total</td>
                  <td className="py-3 px-4 text-right tabular font-extrabold text-jade-300 text-lg">{money(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function ReportStat({ label, value, tone }: { label: string; value: string; tone: 'jade' | 'sky' | 'muted' }) {
  const accent = tone === 'jade' ? 'text-jade-300' : tone === 'sky' ? 'text-sky2-400' : 'text-slate-200';
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`mt-2 text-2xl font-extrabold tabular ${accent}`}>{value}</div>
    </div>
  );
}

function TodaySalesCard({ total, count }: { total: number; count: number }) {
  return (
    <div className="glass rounded-2xl p-5 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-jade-500/15 to-transparent pointer-events-none" />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-jade-400 animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Today's sales</span>
        </div>
        <div className="mt-2 text-2xl font-extrabold tabular text-jade-300">{money(total)}</div>
        <div className="mt-1 text-sm text-slate-400">{count} receipts so far</div>
      </div>
    </div>
  );
}
