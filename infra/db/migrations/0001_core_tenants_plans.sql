-- Belleza-Ya Migration 0001: Multi-tenant Core, SaaS Plans & Subscriptions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  billing_interval VARCHAR(16) NOT NULL CHECK (billing_interval IN ('monthly', 'annual')),
  price_cents BIGINT NOT NULL CHECK (price_cents >= 0),
  max_staff INTEGER NOT NULL CHECK (max_staff > 0),
  includes_wompi_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  includes_delivery_module BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) NOT NULL UNIQUE,
  business_name VARCHAR(140) NOT NULL,
  tax_regime VARCHAR(32) NOT NULL CHECK (tax_regime IN ('formal_juridica', 'formal_natural', 'independiente')),
  currency_code CHAR(3) NOT NULL DEFAULT 'COP',
  loyalty_threshold SMALLINT NOT NULL DEFAULT 5 CHECK (loyalty_threshold >= 1),
  wompi_public_key VARCHAR(120),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES plans(id),
  status VARCHAR(24) NOT NULL CHECK (status IN ('trial', 'active', 'past_due', 'suspended')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(24) NOT NULL CHECK (role IN ('super_admin', 'owner', 'staff', 'courier')),
  service_commission_bps INTEGER NOT NULL DEFAULT 5000 CHECK (service_commission_bps BETWEEN 0 AND 10000),
  product_commission_bps INTEGER NOT NULL DEFAULT 1000 CHECK (product_commission_bps BETWEEN 0 AND 10000),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, email)
);

CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (end_time > start_time)
);

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(24) NOT NULL,
  stamps_count SMALLINT NOT NULL DEFAULT 0 CHECK (stamps_count >= 0),
  has_free_reward BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, phone)
);
