-- Belleza-Ya Migration 0003: Owner-Barber Support, Daily Rosters, Chair Blocks, Nequi Methods & Full RLS
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS can_accept_appointments BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS nequi_qr_phone VARCHAR(24),
  ADD COLUMN IF NOT EXISTS open_days_label VARCHAR(80) NOT NULL DEFAULT 'Lunes a sábado',
  ADD COLUMN IF NOT EXISTS default_open_time TIME NOT NULL DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS default_close_time TIME NOT NULL DEFAULT '19:00';

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS tip_cents BIGINT NOT NULL DEFAULT 0 CHECK (tip_cents >= 0),
  ADD COLUMN IF NOT EXISTS collected_by_staff_id UUID REFERENCES users(id);

ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_payment_method_check;
ALTER TABLE appointments
  ADD CONSTRAINT appointments_payment_method_check
  CHECK (payment_method IN ('wompi', 'nequi_business', 'nequi_staff', 'cash'));

ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_payment_method_check;
ALTER TABLE invoices
  ADD CONSTRAINT invoices_payment_method_check
  CHECK (payment_method IN ('wompi', 'nequi_business', 'nequi_staff', 'cash'));

CREATE TABLE IF NOT EXISTS staff_daily_rosters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  is_working BOOLEAN NOT NULL DEFAULT TRUE,
  shift_start TIME NOT NULL,
  shift_end TIME NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (shift_end > shift_start),
  UNIQUE (tenant_id, staff_id, work_date)
);

CREATE TABLE IF NOT EXISTS staff_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  block_range TSRANGE NOT NULL,
  reason VARCHAR(24) NOT NULL CHECK (reason IN ('lunch', 'walk_in', 'personal')),
  notes VARCHAR(160) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  EXCLUDE USING gist (
    tenant_id WITH =,
    staff_id WITH =,
    block_range WITH &&
  )
);

ALTER TABLE staff_daily_rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_blocks ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users',
    'schedules',
    'staff_daily_rosters',
    'staff_blocks',
    'invoices',
    'invoice_items',
    'inventory_movements',
    'loyalty_transactions',
    'consent_logs',
    'idempotency_keys'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::UUID)',
      tbl,
      tbl
    );
  END LOOP;
END $$;
