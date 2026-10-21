import { useCallback, useEffect, useState } from 'react';
import { supabase, type MenuRow, type SaleRow, type ServiceRateRow, type SessionRow } from '@/lib/supabase';
import { SERVICES } from '@/lib/utils';

export function useLoungeData() {
  const [menu, setMenu] = useState<MenuRow[]>([]);
  const [allMenu, setAllMenu] = useState<MenuRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [rates, setRates] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const refreshMenu = useCallback(async () => {
    const [active, all] = await Promise.all([
      supabase.from('menu').select('*').eq('active', true).order('category').order('name'),
      supabase.from('menu').select('*').order('category').order('name'),
    ]);
    setMenu((active.data as MenuRow[]) ?? []);
    setAllMenu((all.data as MenuRow[]) ?? []);
  }, []);

  const refreshSessions = useCallback(async () => {
    const { data } = await supabase
      .from('sessions')
      .select('*')
      .in('status', ['running', 'paused'])
      .order('created_at', { ascending: false });
    setSessions((data as SessionRow[]) ?? []);
  }, []);

  const refreshSales = useCallback(async () => {
    const { data } = await supabase
      .from('sales')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    setSales((data as SaleRow[]) ?? []);
  }, []);

  const refreshRates = useCallback(async () => {
    const { data } = await supabase.from('service_rates').select('*');
    const map: Record<string, number> = {};
    (data as ServiceRateRow[] | null)?.forEach((r) => {
      map[r.service] = Number(r.rate);
    });
    setRates(map);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshMenu(), refreshSessions(), refreshSales(), refreshRates()]);
    setLoading(false);
  }, [refreshMenu, refreshSessions, refreshSales, refreshRates]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return { menu, allMenu, sessions, sales, rates, loading, refreshAll, refreshMenu, refreshSessions, refreshSales, refreshRates };
}

export function elapsedSeconds(row: SessionRow, now: Date): number {
  let s = row.accumulated_seconds ?? 0;
  if (row.status === 'running' && row.started_at) {
    s += Math.max(0, Math.floor((now.getTime() - new Date(row.started_at).getTime()) / 1000));
  }
  return s;
}

export function sessionAmount(row: SessionRow, now: Date): number {
  return (elapsedSeconds(row, now) * Number(row.rate)) / 60;
}

export async function updateServiceRate(service: string, rate: number) {
  await supabase.from('service_rates').upsert({ service, rate: Math.round(rate * 100) / 100 });
}

export async function startSession(service: string, customer: string, rate?: number) {
  const svc = SERVICES.find((s) => s.service === service);
  if (!svc) return;
  const now = new Date().toISOString();
  await supabase.from('sessions').insert({
    service,
    service_type: svc.type,
    rate: rate ?? svc.rate,
    status: 'running',
    started_at: now,
    accumulated_seconds: 0,
    created_at: now,
    customer_name: customer.trim() || 'Walk-in',
  });
}

export async function updateSessionCustomer(session: SessionRow, customer: string) {
  await supabase
    .from('sessions')
    .update({ customer_name: customer.trim() || 'Walk-in' })
    .eq('id', session.id);
}

export async function togglePause(session: SessionRow) {
  const now = new Date();
  if (session.status === 'running') {
    const add = session.started_at
      ? Math.max(0, Math.floor((now.getTime() - new Date(session.started_at).getTime()) / 1000))
      : 0;
    await supabase
      .from('sessions')
      .update({
        status: 'paused',
        started_at: null,
        accumulated_seconds: (session.accumulated_seconds ?? 0) + add,
        paused_at: now.toISOString(),
      })
      .eq('id', session.id);
  } else {
    await supabase
      .from('sessions')
      .update({ status: 'running', started_at: now.toISOString(), paused_at: null })
      .eq('id', session.id);
  }
}

export async function completeSession(session: SessionRow, billedSeconds: number, amount: number) {
  await supabase
    .from('sessions')
    .update({
      status: 'completed',
      started_at: null,
      paused_at: null,
      ended_at: new Date().toISOString(),
      billed_seconds: Math.floor(billedSeconds),
      amount: Number(amount.toFixed(2)),
    })
    .eq('id', session.id);
}

export async function createSale(params: {
  sessionId: string | null;
  subtotal: number;
  paymentMethod: string;
  customerName: string;
  items: { name: string; quantity: number; unit_price: number; line_total: number }[];
}): Promise<string | null> {
  const { data, error } = await supabase
    .from('sales')
    .insert({
      session_id: params.sessionId,
      subtotal: Number(params.subtotal.toFixed(2)),
      payment_method: params.paymentMethod,
      customer_name: params.customerName.trim() || 'Walk-in',
    })
    .select('id')
    .single();
  if (error || !data) return null;
  const saleId = (data as { id: string }).id;
  if (params.items.length) {
    await supabase.from('sale_items').insert(
      params.items.map((i) => ({
        sale_id: saleId,
        name: i.name,
        quantity: i.quantity,
        unit_price: Number(i.unit_price.toFixed(2)),
        line_total: Number(i.line_total.toFixed(2)),
      })),
    );
  }
  return saleId;
}
