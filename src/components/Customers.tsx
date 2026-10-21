import { Search, UserRound, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { supabase, type SaleItemRow, type SaleRow } from '@/lib/supabase';
import { fmtDateTime, fmtTime, money } from '@/lib/utils';
import { ModalShell } from '@/components/Dialog';

type CustomerAgg = {
  name: string;
  visits: number;
  spend: number;
  lastVisit: string;
};

type Props = {
  sales: SaleRow[];
};

export function Customers({ sales }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const customers = useMemo<CustomerAgg[]>(() => {
    const map: Record<string, CustomerAgg> = {};
    sales.forEach((s) => {
      const name = s.customer_name || 'Walk-in';
      if (!map[name]) map[name] = { name, visits: 0, spend: 0, lastVisit: s.created_at };
      map[name].visits += 1;
      map[name].spend += Number(s.subtotal);
      if (s.created_at > map[name].lastVisit) map[name].lastVisit = s.created_at;
    });
    const list = Object.values(map).sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((c) => c.name.toLowerCase().includes(q));
  }, [sales, query]);

  return (
    <div className="animate-fade-in space-y-5">
      <div className="glass rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-white">Customer records</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Every completed sale is linked to a customer name. Search and review visit history.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              className="input pl-9"
              placeholder="Search customers…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" onClick={() => setQuery('')}>
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {customers.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            {query ? 'No customers match your search.' : 'No sales recorded yet.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-white/[0.06]">
                  <th className="py-3 px-4 font-semibold">Customer name</th>
                  <th className="py-3 px-4 font-semibold text-center">Receipts / visits</th>
                  <th className="py-3 px-4 font-semibold text-right">Lifetime spend</th>
                  <th className="py-3 px-4 font-semibold">Last visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {customers.map((c) => (
                  <tr
                    key={c.name}
                    className="group cursor-pointer transition hover:bg-white/[0.03]"
                    onClick={() => setSelected(c.name)}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-jade-500/15 text-jade-300">
                          <UserRound className="h-4 w-4" />
                        </span>
                        <span className="font-semibold text-white">{c.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center tabular text-slate-200">{c.visits}</td>
                    <td className="py-3 px-4 text-right tabular font-semibold text-jade-300">{money(c.spend)}</td>
                    <td className="py-3 px-4 text-slate-300">{fmtDateTime(c.lastVisit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">Tip: click any customer to see their full receipt history.</p>
      </div>

      {selected && <CustomerHistoryModal name={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function CustomerHistoryModal({ name, onClose }: { name: string; onClose: () => void }) {
  const [rows, setRows] = useState<SaleRow[] | null>(null);
  const [itemsMap, setItemsMap] = useState<Record<string, SaleItemRow[]>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('sales')
        .select('*')
        .eq('customer_name', name)
        .order('created_at', { ascending: false })
        .limit(30);
      if (cancelled) return;
      const sales = (data as SaleRow[]) ?? [];
      setRows(sales);
      if (sales.length) {
        const { data: items } = await supabase
          .from('sale_items')
          .select('*')
          .in(
            'sale_id',
            sales.map((s) => s.id),
          );
        if (cancelled) return;
        const map: Record<string, SaleItemRow[]> = {};
        (items as SaleItemRow[] | null)?.forEach((it) => {
          (map[it.sale_id] ??= []).push(it);
        });
        setItemsMap(map);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name]);

  const total = (rows ?? []).reduce((s, r) => s + Number(r.subtotal), 0);

  return (
    <ModalShell onClose={onClose} size="lg">
      <div className="flex items-center gap-3 mb-1">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-jade-500/15 text-jade-300">
          <UserRound className="h-5 w-5" />
        </span>
        <div>
          <div className="text-lg font-bold text-white">{name}</div>
          <div className="text-sm text-slate-400">
            {(rows ?? []).length} receipts • Lifetime spend {money(total)}
          </div>
        </div>
      </div>

      <div className="mt-4 max-h-[55vh] overflow-y-auto space-y-3 pr-1">
        {!rows ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading history…</div>
        ) : rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">No receipts yet.</div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="rounded-xl bg-ink-900/60 border border-white/[0.04] p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-white">Receipt #{r.id.slice(0, 8)}</div>
                <div className="text-xs text-slate-400">{fmtTime(r.created_at)}</div>
              </div>
              <div className="mt-2 divide-y divide-white/[0.04]">
                {(itemsMap[r.id] ?? []).map((it) => (
                  <div key={it.id} className="flex justify-between py-1.5 text-sm">
                    <span className="text-slate-200">
                      {it.name} <span className="text-slate-500">×{it.quantity}</span>
                    </span>
                    <span className="tabular text-slate-200">{money(Number(it.line_total))}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between border-t border-white/[0.06] pt-2 text-sm">
                <span className="text-slate-400">{r.payment_method}</span>
                <span className="font-bold text-jade-300 tabular">{money(Number(r.subtotal))}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-5 flex justify-end">
        <button className="btn-ghost" onClick={onClose}>Close</button>
      </div>
    </ModalShell>
  );
}
