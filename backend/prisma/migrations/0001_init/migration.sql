CREATE TYPE "Role" AS ENUM ('ADMIN','USER');
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED','CANCELLED');
CREATE TABLE "User" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "password" TEXT NOT NULL,
 "role" "Role" NOT NULL DEFAULT 'USER', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE TABLE "Event" ("id" TEXT PRIMARY KEY, "code" TEXT NOT NULL, "name" TEXT NOT NULL, "venue" TEXT NOT NULL, "category" TEXT NOT NULL,
 "eventDate" TIMESTAMP(3) NOT NULL, "price" DECIMAL(10,2) NOT NULL, "availableSeats" INTEGER NOT NULL CHECK ("availableSeats" >= 0),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE UNIQUE INDEX "Event_code_key" ON "Event"("code");
CREATE INDEX "Event_eventDate_idx" ON "Event"("eventDate");
CREATE INDEX "Event_category_idx" ON "Event"("category");
CREATE TABLE "Booking" ("id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "eventId" TEXT NOT NULL REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE, "quantity" INTEGER NOT NULL CHECK ("quantity" >= 1),
 "totalPrice" DECIMAL(12,2) NOT NULL, "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
 "bookedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL);
CREATE INDEX "Booking_userId_idx" ON "Booking"("userId");
CREATE INDEX "Booking_eventId_idx" ON "Booking"("eventId");
