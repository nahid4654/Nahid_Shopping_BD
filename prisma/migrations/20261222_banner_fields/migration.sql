-- Add optional Hero Banner editorial fields & mobile image
ALTER TABLE "Banner"
  ADD COLUMN IF NOT EXISTS "badge" TEXT,
  ADD COLUMN IF NOT EXISTS "subtitle" TEXT,
  ADD COLUMN IF NOT EXISTS "ctaText" TEXT,
  ADD COLUMN IF NOT EXISTS "mobileImageUrl" TEXT;
