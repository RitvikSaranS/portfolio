-- CreateEnum
CREATE TYPE "MilestoneKind" AS ENUM ('ROLE', 'PROMOTION', 'AWARD', 'TALK', 'CERTIFICATION', 'EDUCATION', 'LAUNCH', 'OTHER');

-- CreateTable
CREATE TABLE "Milestone" (
    "id" SERIAL NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "kind" "MilestoneKind" NOT NULL DEFAULT 'OTHER',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Milestone_date_idx" ON "Milestone"("date");

