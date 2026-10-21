import { CircleDot, Coffee, LayoutDashboard, Receipt, Users, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { DialogHost } from '@/components/Dialog';
import { Dashboard } from '@/components/Dashboard';
import { CafeCheckout } from '@/components/CafeCheckout';
import { Customers } from '@/components/Customers';
import { MenuAdmin } from '@/components/MenuAdmin';
import { Reports } from '@/components/Reports';
import { useClock } from '@/hooks/useClock';
import { useLoungeData } from '@/hooks/useLoungeData';
import type { SessionRow } from '@/lib/supabase';

type TabId = 'dashboard' | 'cafe' | 'customers' | 'menu' | 'reports';

const TABS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'cafe', label: 'Café & Checkout', icon: Coffee },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'menu', label: 'Menu & Prices', icon: UtensilsCrossed },
  { id: 'reports', label: 'Daily Reports', icon: Receipt },
];

function App() {
  const now = useClock();
  const [tab, setTab] = useState<TabId>('dashboard');
  const [preselect, setPreselect] = useState<string | null>(null);
  const { menu, allMenu, sessions, sales, rates, loading, refreshAll } = useLoungeData();

  const handleCheckoutSession = (session: SessionRow) => {
    // Navigate to Café & Checkout with this session pre-selected. The checkout
    // screen links every active session for the same customer, lets staff add
    // café items, and stops the sessions + creates the sale on "Checkout".
    setPreselect(session.id);
    setTab('cafe');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <DialogHost />

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-jade-500/15 ring-1 ring-jade-400/30">
                <CircleDot className="h-5 w-5 text-jade-400" />
              </div>
              <div className="leading-none">
                <div className="text-lg font-extrabold tracking-tight text-white">
                  Iron<span className="text-jade-400">XCue</span>
                </div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500 mt-0.5">
                  Snooker • Pool • PS5 • Café
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-slate-200 tabular hidden sm:block">
                {now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
              </div>
              <div className="text-xs text-slate-500 tabular">
                {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto -mb-px">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative flex items-center gap-2 px-4 py-3 text-sm font-semibold transition whitespace-nowrap ${
                    active ? 'text-jade-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-jade-400" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        {loading ? (
          <div className="py-24 text-center text-slate-500">Loading IronXCue…</div>
        ) : (
          <>
            {tab === 'dashboard' && (
              <Dashboard
                sessions={sessions}
                rates={rates}
                onCheckout={handleCheckoutSession}
                onChanged={refreshAll}
              />
            )}
            {tab === 'cafe' && (
              <CafeCheckout
                key={preselect ?? 'cafe'}
                menu={menu}
                sessions={sessions}
                preselectSessionId={preselect}
                onChanged={refreshAll}
              />
            )}
            {tab === 'customers' && <Customers sales={sales} />}
            {tab === 'menu' && <MenuAdmin menu={allMenu} onChanged={refreshAll} />}
            {tab === 'reports' && <Reports sales={sales} />}
          </>
        )}
      </main>

      <footer className="border-t border-white/[0.04] py-4 text-center text-xs text-slate-600">
        IronXCue Lounge Manager
      </footer>
    </div>
  );
}

export default App;
