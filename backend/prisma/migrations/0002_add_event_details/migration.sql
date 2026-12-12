ALTER TABLE "Event"
ADD COLUMN "description" TEXT,
ADD COLUMN "imageUrl" TEXT,
ADD COLUMN "totalSeats" INTEGER;

CREATE INDEX "Booking_status_idx" ON "Booking"("status");
