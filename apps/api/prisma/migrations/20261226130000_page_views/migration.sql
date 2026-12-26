-- CreateTable
CREATE TABLE "PageView" (
    "path" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PageView_pkey" PRIMARY KEY ("path","day")
);

-- CreateTable
CREATE TABLE "ReferrerView" (
    "host" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ReferrerView_pkey" PRIMARY KEY ("host","day")
);

-- CreateIndex
CREATE INDEX "PageView_day_idx" ON "PageView"("day");

-- CreateIndex
CREATE INDEX "ReferrerView_day_idx" ON "ReferrerView"("day");

