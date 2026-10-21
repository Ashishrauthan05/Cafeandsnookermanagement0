import { CircleDot, Pause, Pencil, Play, Plus, Square, Users } from 'lucide-react';
import { useMemo } from 'react';
import { useClock } from '@/hooks/useClock';
import {
  elapsedSeconds,
  sessionAmount,
  startSession,
  togglePause,
  updateServiceRate,
  updateSessionCustomer,
} from '@/hooks/useLoungeData';
import type { SessionRow } from '@/lib/supabase';
import { duration, money, SERVICES } from '@/lib/utils';
import { confirmDialog, promptDialog } from '@/components/Dialog';

type Props = {
  sessions: SessionRow[];
  rates: Record<string, number>;
  onCheckout: (session: SessionRow) => void;
  onChanged: () => void;
};

export function Dashboard({ sessions, rates, onCheckout, onChanged }: Props) {
  const now = useClock();

  const byService = useMemo(() => {
    const map: Record<string, SessionRow[]> = {};
    sessions.forEach((s) => {
      (map[s.service] ??= []).push(s);
    });
    return map;
  }, [sessions]);

  const runningCount = sessions.filter((s) => s.status === 'running').length;

  const handleStart = async (service: string) => {
    const name = await promptDialog({
      title: `Start ${service}`,
      message: 'Enter the customer name for this session.',
      placeholder: 'Walk-in customer name',
      confirmLabel: 'Start session',
    });
    if (name === null) return;
    const liveRate = rates[service];
    await startSession(service, name, liveRate);
    onChanged();
  };

  const handlePause = async (session: SessionRow) => {
    await togglePause(session);
    onChanged();
  };

  const handleEdit = async (session: SessionRow) => {
    const name = await promptDialog({
      title: 'Edit session',
      message: 'Change the customer name for this session.',
      defaultValue: session.customer_name,
      placeholder: 'Walk-in customer name',
      confirmLabel: 'Save',
    });
    if (name === null) return;
    await updateSessionCustomer(session, name);
    onChanged();
  };

  const handleEditRate = async (service: string) => {
    const current = rates[service] ?? SERVICES.find((s) => s.service === service)?.rate ?? 0;
    const val = await promptDialog({
      title: `Edit rate — ${service}`,
      message: 'Enter the new per-minute rate in rupees.',
      defaultValue: String(current),
      confirmLabel: 'Save rate',
      placeholder: '0.00',
    });
    if (val === null) return;
    const newRate = parseFloat(val);
    if (isNaN(newRate) || newRate < 0) {
      await confirmDialog({ title: 'Invalid rate', message: 'Enter a valid number.', confirmLabel: 'OK', tone: 'danger' });
      return;
    }
    await updateServiceRate(service, newRate);
    onChanged();
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Active sessions"
          value={`${sessions.length}`}
          sub={`${runningCount} running`}
          tone="sky"
        />
        <StatCard
          label="Tables in use"
          value={`${Object.keys(byService).length}`}
          sub={`of ${SERVICES.length} tables`}
          tone="muted"
        />
      </div>

      <div className="flex items-center gap-2">
        <CircleDot className="h-4 w-4 text-jade-400" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">Live sessions</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SERVICES.map((svc) => {
          const active = byService[svc.service] ?? [];
          return (
            <TableCard
              key={svc.service}
              service={svc.service}
              type={svc.type}
              rate={rates[svc.service] ?? svc.rate}
              sessions={active}
              now={now}
              onStart={() => handleStart(svc.service)}
              onPause={handlePause}
              onEdit={handleEdit}
              onEditRate={() => handleEditRate(svc.service)}
              onCheckout={onCheckout}
            />
          );
        })}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: 'jade' | 'sky' | 'muted';
}) {
  const ring =
    tone === 'jade'
      ? 'from-jade-500/15 to-transparent'
      : tone === 'sky'
      ? 'from-sky2-500/15 to-transparent'
      : 'from-white/[0.04] to-transparent';
  const dot = tone === 'jade' ? 'bg-jade-400' : tone === 'sky' ? 'bg-sky2-500' : 'bg-slate-500';
  return (
    <div className={`glass rounded-2xl p-5 relative overflow-hidden`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${ring} pointer-events-none`} />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dot} ${tone !== 'muted' ? 'animate-pulse' : ''}`} />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span>
        </div>
        <div className="mt-3 text-3xl font-extrabold tabular text-white">{value}</div>
        <div className="mt-1 text-sm text-slate-400">{sub}</div>
      </div>
    </div>
  );
}

function TableCard({
  service,
  type,
  rate,
  sessions,
  now,
  onStart,
  onPause,
  onEdit,
  onEditRate,
  onCheckout,
}: {
  service: string;
  type: string;
  rate: number;
  sessions: SessionRow[];
  now: Date;
  onStart: () => void;
  onPause: (s: SessionRow) => void;
  onEdit: (s: SessionRow) => void;
  onEditRate: () => void;
  onCheckout: (s: SessionRow) => void;
}) {
  const activeCount = sessions.length;
  const combinedAmount = sessions.reduce((sum, s) => sum + sessionAmount(s, now), 0);

  return (
    <div
      className={`glass rounded-2xl p-5 transition-all duration-300 ${
        activeCount > 0 ? 'border-jade-500/30' : 'opacity-95 hover:opacity-100'
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-base font-bold text-white">{service}</div>
          <div className="text-xs text-slate-400 mt-0.5">
            {type} • <span className="text-slate-300">{money(rate)}/min</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            className="btn-ghost !px-2 !py-1.5 !text-xs"
            onClick={onEditRate}
            title="Edit rate"
          >
            <Pencil className="h-3 w-3" />
          </button>
          {activeCount > 0 ? (
            <span className="chip bg-jade-500/15 text-jade-300">
              <span className="h-1.5 w-1.5 rounded-full bg-jade-400 animate-pulse" />
              {activeCount} active
            </span>
          ) : (
            <span className="chip bg-white/[0.06] text-slate-400">Available</span>
          )}
        </div>
      </div>

      {activeCount > 0 ? (
        <div className="mt-4 space-y-2.5">
          {sessions.map((s) => {
            const secs = elapsedSeconds(s, now);
            const amount = sessionAmount(s, now);
            const running = s.status === 'running';
            return (
              <div
                key={s.id}
                className="rounded-xl bg-ink-900/60 border border-white/[0.04] p-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Users className="h-3.5 w-3.5 text-slate-500" />
                    <span className="font-medium text-white">{s.customer_name}</span>
                  </div>
                  <span
                    className={`chip ${
                      running ? 'bg-jade-500/15 text-jade-300' : 'bg-sky2-500/15 text-sky2-400'
                    }`}
                  >
                    {running ? 'Running' : 'Paused'}
                  </span>
                </div>
                <div
                  className={`mt-2 font-mono text-2xl font-bold tabular ${
                    running ? 'text-jade-300' : 'text-sky2-400'
                  }`}
                >
                  {duration(secs)}
                </div>
                <div className="mt-0.5 text-sm text-slate-300">
                  Charge <span className="font-semibold text-white">{money(amount)}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    className={running ? 'btn-ghost flex-1 !py-1.5 !text-xs' : 'btn-primary flex-1 !py-1.5 !text-xs'}
                    onClick={() => onPause(s)}
                  >
                    {running ? (
                      <>
                        <Pause className="h-3 w-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> Resume
                      </>
                    )}
                  </button>
                  <button
                    className="btn-ghost !px-2.5 !py-1.5 !text-xs"
                    onClick={() => onEdit(s)}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    className="btn-danger flex-1 !py-1.5 !text-xs"
                    onClick={() => onCheckout(s)}
                  >
                    <Square className="h-3 w-3" /> Bill
                  </button>
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-between rounded-lg bg-ink-800/40 px-3 py-2 text-sm">
            <span className="text-slate-400">Combined charge</span>
            <span className="font-bold text-jade-300 tabular">{money(combinedAmount)}</span>
          </div>
        </div>
      ) : (
        <div className="mt-6 font-mono text-3xl font-bold tabular text-slate-600">00:00:00</div>
      )}

      <div className="mt-5">
        <button className="btn-ghost w-full" onClick={onStart}>
          <Plus className="h-4 w-4" /> New session
        </button>
      </div>
    </div>
  );
}
