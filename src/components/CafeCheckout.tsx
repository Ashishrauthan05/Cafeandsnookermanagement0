import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useClock } from '@/hooks/useClock';
import {
  completeSession,
  createSale,
  elapsedSeconds,
  sessionAmount,
} from '@/hooks/useLoungeData';
import type { MenuRow, SessionRow } from '@/lib/supabase';
import { duration, money, PAYMENT_METHODS } from '@/lib/utils';
import { confirmDialog, promptDialog } from '@/components/Dialog';

type CartItem = { name: string; price: number; qty: number };

type Props = {
  menu: MenuRow[];
  sessions: SessionRow[];
  preselectSessionId?: string | null;
  onChanged: () => void;
};

export function CafeCheckout({ menu, sessions, preselectSessionId, onChanged }: Props) {
  const now = useClock();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [linkedId, setLinkedId] = useState<string | null>(preselectSessionId ?? null);
  const [customer, setCustomer] = useState('');
  const [payment, setPayment] = useState<string>(PAYMENT_METHODS[0]);
  const [lastReceipt, setLastReceipt] = useState<ReceiptData | null>(null);

  const linkedSession = sessions.find((s) => s.id === linkedId) ?? null;
  // All active/paused sessions for the same customer as the linked session,
  // so multiple tables (or multiple runs on the same table) bill together.
  const linkedCustomerSessions = linkedSession
    ? sessions.filter((s) => s.customer_name === linkedSession.customer_name)
    : [];

  const grouped = useMemo(() => {
    const map: Record<string, MenuRow[]> = {};
    menu.forEach((m) => {
      (map[m.category] ??= []).push(m);
    });
    return Object.entries(map);
  }, [menu]);

  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const billedSessions = linkedCustomerSessions.map((s) => ({
    session: s,
    secs: elapsedSeconds(s, now),
    amount: sessionAmount(s, now),
  }));
  const sessionCharge = billedSessions.reduce((sum, b) => sum + b.amount, 0);
  const grandTotal = cartTotal + sessionCharge;

  const addItem = (m: MenuRow) => {
    setCart((prev) => {
      const found = prev.find((i) => i.name === m.name);
      if (found) return prev.map((i) => (i.name === m.name ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { name: m.name, price: Number(m.price), qty: 1 }];
    });
  };

  const changeQty = (name: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.name === name ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    );
  };

  const removeItem = (name: string) => setCart((prev) => prev.filter((i) => i.name !== name));

  const checkout = async () => {
    if (cart.length === 0 && !linkedSession) return;

    let customerName = customer;
    if (linkedSession) customerName = linkedSession.customer_name;
    if (!customerName.trim()) {
      const asked = await promptDialog({
        title: 'Customer name',
        message: 'Who is this order for?',
        placeholder: 'Customer name (or leave blank for Walk-in)',
        confirmLabel: 'Continue',
      });
      if (asked === null) return;
      customerName = asked || 'Walk-in';
      setCustomer(customerName);
    }

    const ok = await confirmDialog({
      title: 'Confirm checkout',
      message: (
        <div className="space-y-1.5">
          <div className="flex justify-between"><span>Café items</span><span>{money(cartTotal)}</span></div>
          {billedSessions.map((b) => (
            <div key={b.session.id} className="flex justify-between">
              <span>{b.session.service} ({duration(b.secs)})</span>
              <span>{money(b.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between text-white font-bold pt-1 border-t border-white/10 mt-1">
            <span>Total</span><span>{money(grandTotal)}</span>
          </div>
          <div className="pt-1 text-slate-400">Payment: {payment} • Customer: {customerName}</div>
        </div>
      ),
      confirmLabel: 'Complete sale',
      tone: 'primary',
    });
    if (!ok) return;

    const saleItems: { name: string; quantity: number; unit_price: number; line_total: number }[] = [];
    cart.forEach((i) => saleItems.push({ name: i.name, quantity: i.qty, unit_price: i.price, line_total: i.price * i.qty }));
    for (const b of billedSessions) {
      if (b.amount > 0) {
        saleItems.push({
          name: `${b.session.service} session (${duration(b.secs)} at ${money(Number(b.session.rate))}/min)`,
          quantity: 1,
          unit_price: b.amount,
          line_total: b.amount,
        });
      }
    }

    for (const b of billedSessions) {
      if (b.session.status === 'running' || b.session.status === 'paused') {
        await completeSession(b.session, b.secs, b.amount);
      }
    }

    const saleId = await createSale({
      sessionId: linkedSession?.id ?? null,
      subtotal: grandTotal,
      paymentMethod: payment,
      customerName,
      items: saleItems,
    });

    setCart([]);
    setCustomer('');
    setLinkedId(null);
    onChanged();

    if (saleId) {
      const receiptItems = [...saleItems];
      for (const b of billedSessions) {
        if (b.amount <= 0) {
          receiptItems.push({
            name: `${b.session.service} session (${duration(b.secs)} at ${money(Number(b.session.rate))}/min)`,
            quantity: 1,
            unit_price: 0,
            line_total: 0,
          });
        }
      }
      setLastReceipt({
        saleId,
        date: new Date(),
        items: receiptItems,
        total: grandTotal,
        payment,
        customerName,
        sessionId: linkedSession?.id ?? null,
      });
    }
  };

  return (
    <div className="animate-fade-in grid gap-5 lg:grid-cols-[1fr_400px]">
      <div className="space-y-5 lg:col-span-2">
        {linkedSession && (
          <div className="glass rounded-2xl p-4 border-jade-500/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-jade-400 animate-pulse" />
              <div>
                <div className="text-sm font-bold text-white">
                  Billing {linkedSession.customer_name}
                </div>
                <div className="text-xs text-slate-400">
                  {linkedCustomerSessions.length} session{linkedCustomerSessions.length > 1 ? 's' : ''} linked ·
                  charge so far {money(sessionCharge)} — add café items below, then checkout.
                </div>
              </div>
            </div>
            <button
              className="btn-ghost !px-3 !py-1.5 !text-xs"
              onClick={() => setLinkedId(null)}
            >
              Unlink
            </button>
          </div>
        )}
      </div>

      <div className="space-y-5">
        <div className="glass rounded-2xl p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4">Café menu</h2>
          <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
            {grouped.map(([cat, items]) => (
              <div key={cat}>
                <div className="text-xs font-semibold uppercase tracking-wider text-jade-400 mb-2">{cat}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => addItem(m)}
                      className="group flex items-center justify-between rounded-xl bg-ink-800/60 border border-white/[0.04] px-4 py-3 text-left transition-all hover:border-jade-400/40 hover:bg-ink-700/60 active:scale-[0.98]"
                    >
                      <span className="text-sm font-medium text-slate-100">{m.name}</span>
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-300 tabular">{money(Number(m.price))}</span>
                        <span className="grid h-6 w-6 place-items-center rounded-lg bg-ink-600 text-jade-300 transition group-hover:bg-jade-500 group-hover:text-ink-950">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="glass rounded-2xl p-5 sticky top-4">
          <div className="flex items-center gap-2 mb-4">
            <ShoppingCart className="h-4 w-4 text-jade-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Customer bill</h2>
          </div>

          <div className="mb-4">
            <label className="label">Link to session</label>
            <select
              className="input"
              value={linkedId ?? ''}
              onChange={(e) => setLinkedId(e.target.value || null)}
            >
              <option value="">No session (café only)</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.service} — {s.customer_name} ({duration(elapsedSeconds(s, now))})
                </option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <label className="label">Customer name</label>
            <input
              className="input"
              placeholder={linkedSession ? linkedSession.customer_name : 'Walk-in'}
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              disabled={!!linkedSession}
            />
          </div>

          <div className="rounded-xl bg-ink-900/60 border border-white/[0.04] divide-y divide-white/[0.04] max-h-[28vh] overflow-y-auto">
            {cart.length === 0 && (
              <div className="px-4 py-8 text-center text-sm text-slate-500">Cart is empty</div>
            )}
            {cart.map((i) => (
              <div key={i.name} className="flex items-center gap-2 px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-100 truncate">{i.name}</div>
                  <div className="text-xs text-slate-500 tabular">{money(i.price)} each</div>
                </div>
                <div className="flex items-center gap-1">
                  <button className="grid h-6 w-6 place-items-center rounded-md bg-ink-700 text-slate-300 hover:bg-ink-600" onClick={() => changeQty(i.name, -1)}>
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular text-white">{i.qty}</span>
                  <button className="grid h-6 w-6 place-items-center rounded-md bg-ink-700 text-slate-300 hover:bg-ink-600" onClick={() => changeQty(i.name, 1)}>
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <span className="w-16 text-right text-sm font-semibold tabular text-white">{money(i.price * i.qty)}</span>
                <button className="text-slate-500 hover:text-ember-500" onClick={() => removeItem(i.name)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {cart.length > 0 && (
            <button className="mt-2 text-xs text-slate-400 hover:text-ember-400" onClick={() => setCart([])}>
              Clear cart
            </button>
          )}

          <div className="mt-4 space-y-1.5 rounded-xl bg-ink-900/60 border border-white/[0.04] p-3 text-sm">
            <Row label="Café total" value={money(cartTotal)} />
            {billedSessions.map((b) => (
              <Row
                key={b.session.id}
                label={`${b.session.service} (${duration(b.secs)})`}
                value={money(b.amount)}
              />
            ))}
            <div className="flex justify-between pt-1.5 border-t border-white/[0.06]">
              <span className="font-bold text-white">Total</span>
              <span className="font-extrabold text-jade-300 tabular text-lg">{money(grandTotal)}</span>
            </div>
          </div>

          <div className="mt-4">
            <label className="label">Payment method</label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setPayment(m)}
                  className={`btn text-xs ${
                    payment === m ? 'bg-jade-500 text-ink-950' : 'bg-ink-700/80 text-slate-200 hover:bg-ink-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn-primary mt-4 w-full"
            disabled={cart.length === 0 && !linkedSession}
            onClick={checkout}
          >
            Checkout & print receipt
          </button>
        </div>
      </div>

      {lastReceipt && (
        <ReceiptModal data={lastReceipt} onClose={() => setLastReceipt(null)} />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-slate-300">
      <span className="truncate pr-2">{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}

type ReceiptData = {
  saleId: string;
  date: Date;
  items: { name: string; quantity: number; unit_price: number; line_total: number }[];
  total: number;
  payment: string;
  customerName: string;
  sessionId: string | null;
};

function ReceiptModal({ data, onClose }: { data: ReceiptData; onClose: () => void }) {
  const handlePrint = () => {
    const w = window.open('', '_blank', 'width=420,height=640');
    if (!w) return;
    const rows = data.items
      .map(
        (i) =>
          `<tr><td>${i.name}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">₹${i.unit_price.toFixed(2)}</td><td style="text-align:right">₹${i.line_total.toFixed(2)}</td></tr>`,
      )
      .join('');
    w.document.write(`<!doctype html><html><head><title>Receipt #${data.saleId.slice(0, 8)}</title>
    <style>body{font:14px Arial,sans-serif;max-width:380px;margin:24px auto;color:#111}
    h1{font-size:20px;margin:0 0 2px} .m{color:#666;font-size:12px;margin-bottom:12px}
    table{width:100%;border-collapse:collapse;margin-top:12px}
    th,td{padding:7px 4px;border-bottom:1px solid #eee;text-align:left}
    th{font-size:11px;text-transform:uppercase;color:#888}
    .t{font-size:22px;font-weight:bold;text-align:right;margin-top:16px}
    button{display:block;margin:18px auto 0;padding:8px 22px;background:#18B978;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:bold}
    @media print{button{display:none}}</style></head><body>
    <h1>IRONXCUE</h1><div class="m">Snooker • Pool • PS5 • Café</div>
    <div class="m">Receipt #${data.saleId.slice(0, 8)} • ${data.date.toLocaleString('en-IN')}</div>
    <div class="m">Customer: ${data.customerName} • Payment: ${data.payment} • Session: ${data.sessionId ? data.sessionId.slice(0, 8) : 'Café only'}</div>
    <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="t">TOTAL: ₹${data.total.toFixed(2)}</div>
    <p style="text-align:center;color:#888;margin-top:18px">Thank you. Visit again!</p>
    <button onclick="window.print()">Print receipt</button>
    </body></html>`);
    w.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass rounded-2xl p-6 w-full max-w-md animate-slide-up">
        <button className="absolute right-4 top-4 text-slate-400 hover:text-white" onClick={onClose}>
          <X className="h-5 w-5" />
        </button>
        <div className="text-xs font-bold uppercase tracking-widest text-jade-400">IronXCue</div>
        <div className="text-lg font-bold text-white mt-1">Receipt #{data.saleId.slice(0, 8)}</div>
        <div className="text-sm text-slate-400 mt-0.5">
          {data.date.toLocaleString('en-IN')} • {data.payment} • {data.customerName}
        </div>
        <div className="mt-4 rounded-xl bg-ink-900/60 border border-white/[0.04] divide-y divide-white/[0.04]">
          {data.items.map((i, idx) => (
            <div key={idx} className="flex items-center justify-between px-3 py-2.5 text-sm">
              <span className="text-slate-200">
                {i.name} <span className="text-slate-500">×{i.quantity}</span>
              </span>
              <span className="tabular text-white">{money(i.line_total)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between text-lg font-extrabold">
          <span className="text-white">Total</span>
          <span className="text-jade-300 tabular">{money(data.total)}</span>
        </div>
        <div className="mt-5 flex gap-2.5">
          <button className="btn-primary flex-1" onClick={handlePrint}>Print receipt</button>
          <button className="btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
