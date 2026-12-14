CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS simulations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL,
    vehicle_type VARCHAR(30) NOT NULL DEFAULT 'car',
    speed_multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.0,
    waypoints JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_simulations_created_at
ON simulations (created_at DESC);
