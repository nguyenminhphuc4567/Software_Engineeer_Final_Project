-- V1500: Add created_at to membership_plan
ALTER TABLE membership_plan
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
