import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

export type MenuRow = {
  id: string;
  name: string;
  category: string;
  price: number;
  active: boolean;
  created_at: string;
};

export type SessionRow = {
  id: string;
  service: string;
  service_type: string;
  rate: number;
  status: 'running' | 'paused' | 'completed';
  started_at: string | null;
  accumulated_seconds: number;
  paused_at: string | null;
  created_at: string;
  ended_at: string | null;
  billed_seconds: number | null;
  amount: number | null;
  customer_name: string;
};

export type SaleRow = {
  id: string;
  created_at: string;
  session_id: string | null;
  subtotal: number;
  payment_method: string;
  customer_name: string;
};

export type ServiceRateRow = {
  service: string;
  rate: number;
  updated_at: string;
};

export type SaleItemRow = {
  id: string;
  sale_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};
