-- Phase 3: Course Access Duration Management & Course Renewal
-- Safe, additive, idempotent migration (preserves all existing users, courses, enrollments, progress & transactions).
-- Existing enrollments retain NULL startDate and expiresAt so legacy students keep full access.

DO $$ BEGIN
    CREATE TYPE "TransactionType" AS ENUM ('PURCHASE', 'RENEWAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "accessDurationDays" INTEGER DEFAULT 90;
ALTER TABLE "enrollments" ADD COLUMN IF NOT EXISTS "startDate" TIMESTAMP(3);
ALTER TABLE "enrollments" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);
ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "type" "TransactionType" NOT NULL DEFAULT 'PURCHASE';
