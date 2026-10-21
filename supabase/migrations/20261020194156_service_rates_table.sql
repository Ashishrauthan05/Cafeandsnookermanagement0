/*
# Service rates table

1. New Tables
- `service_rates`
  - `service` (text, primary key) — e.g. "Snooker 1", "Pool 2", "PS5"
  - `rate` (numeric, rupees per minute) — the per-minute charge
  - `updated_at` (timestamp) — last edit time
2. Seed
- Inserts default rows for Snooker 1, Snooker 2, Pool 1, Pool 2, PS5
  matching the existing hardcoded rates (4.0, 4.0, 2.0, 2.0, 2.0).
  Uses ON CONFLICT so re-running does not clobber edited rates.
3. Security
- RLS enabled. Single-tenant, no auth — anon + authenticated CRUD
  with USING (true) / WITH CHECK (true), matching the other tables.
*/

CREATE TABLE IF NOT EXISTS service_rates (
  service text PRIMARY KEY,
  rate numeric(10,2) NOT NULL CHECK (rate >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE service_rates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_service_rates" ON service_rates;
CREATE POLICY "anon_select_service_rates" ON service_rates FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_service_rates" ON service_rates;
CREATE POLICY "anon_insert_service_rates" ON service_rates FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_service_rates" ON service_rates;
CREATE POLICY "anon_update_service_rates" ON service_rates FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_service_rates" ON service_rates;
CREATE POLICY "anon_delete_service_rates" ON service_rates FOR DELETE
  TO anon, authenticated USING (true);

INSERT INTO service_rates (service, rate) VALUES
  ('Snooker 1', 4.00),
  ('Snooker 2', 4.00),
  ('Pool 1', 2.00),
  ('Pool 2', 2.00),
  ('PS5', 2.00)
ON CONFLICT (service) DO NOTHING;
