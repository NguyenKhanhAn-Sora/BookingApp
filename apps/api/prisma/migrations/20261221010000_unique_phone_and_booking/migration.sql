BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "Lead"
    GROUP BY regexp_replace("phone", '^(\+84|84)([0-9]{9})$', '0\2')
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot add unique phone constraint: duplicate phone numbers exist in Lead';
  END IF;
  IF EXISTS (SELECT 1 FROM "Booking" GROUP BY "leadId" HAVING COUNT(*) > 1) THEN
    RAISE EXCEPTION 'Cannot add unique lead booking constraint: a lead has multiple bookings';
  END IF;
END $$;

UPDATE "Lead"
SET "phone" = regexp_replace("phone", '^(\+84|84)([0-9]{9})$', '0\2')
WHERE "phone" ~ '^(\+84|84)[0-9]{9}$';

CREATE UNIQUE INDEX "Lead_phone_key" ON "Lead"("phone");
CREATE UNIQUE INDEX "Booking_leadId_key" ON "Booking"("leadId");
DROP INDEX "Booking_leadId_idx";

COMMIT;