-- Spec 001, phase 1: categories, project types, publishing states for both
-- entities, post series and slug redirects. Existing data is carried over.

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED');
CREATE TYPE "ProjectType" AS ENUM ('PROFESSIONAL', 'PERSONAL');
CREATE TYPE "CategoryGroup" AS ENUM ('LANGUAGE', 'FRONTEND', 'BACKEND', 'DATA', 'CLOUD', 'AI', 'TOOLING', 'OTHER');

-- CreateTable
CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "group" "CategoryGroup" NOT NULL DEFAULT 'OTHER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SlugRedirect" (
    "id" SERIAL NOT NULL,
    "entity" TEXT NOT NULL,
    "fromSlug" TEXT NOT NULL,
    "entityId" INTEGER NOT NULL,

    CONSTRAINT "SlugRedirect_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "_CategoryToProject" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CategoryToProject_AB_pkey" PRIMARY KEY ("A","B")
);

CREATE TABLE "_CategoryToPost" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_CategoryToPost_AB_pkey" PRIMARY KEY ("A","B")
);

-- AlterTable: Post (status moves to the shared ContentStatus enum, keeping values)
ALTER TABLE "Post" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Post" ALTER COLUMN "status" TYPE "ContentStatus" USING ("status"::text::"ContentStatus");
ALTER TABLE "Post" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
DROP TYPE "PostStatus";

ALTER TABLE "Post"
ADD COLUMN     "aiSummary" TEXT,
ADD COLUMN     "launchedAt" TIMESTAMP(3),
ADD COLUMN     "notifySubscribers" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "previewVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "projectId" INTEGER,
ADD COLUMN     "seriesOrder" INTEGER;

-- AlterTable: Project
ALTER TABLE "Project"
ADD COLUMN     "aiSummary" TEXT,
ADD COLUMN     "company" TEXT,
ADD COLUMN     "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "launchedAt" TIMESTAMP(3),
ADD COLUMN     "notifySubscribers" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "previewVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "type" "ProjectType" NOT NULL DEFAULT 'PERSONAL';
ALTER TABLE "Project" ALTER COLUMN "highlights" DROP DEFAULT;

-- Data: one category per distinct technology/tag (same slug = same category).
-- Slugs: lowercase, non-alphanumerics become dashes; ".NET" -> "dotnet", "Next.js" -> "nextjs".
-- Project technologies are preferred for the display name (they are properly cased).
INSERT INTO "Category" ("slug", "name", "updatedAt")
SELECT DISTINCT ON (slug) slug, name, CURRENT_TIMESTAMP
FROM (
    SELECT trim(both '-' from regexp_replace(regexp_replace(regexp_replace(lower(trim(t.name)), '^\.', 'dot'), '\.js$', 'js'), '[^a-z0-9]+', '-', 'g')) AS slug,
           trim(t.name) AS name,
           t.priority
    FROM (
        SELECT unnest("techStack") AS name, 1 AS priority FROM "Project"
        UNION ALL
        SELECT unnest("tags") AS name, 2 AS priority FROM "Post"
    ) t
) s
WHERE slug <> ''
ORDER BY slug, priority, name;

INSERT INTO "_CategoryToProject" ("A", "B")
SELECT DISTINCT c."id", p."id"
FROM "Project" p, unnest(p."techStack") AS tech(name)
JOIN "Category" c
  ON c."slug" = trim(both '-' from regexp_replace(regexp_replace(regexp_replace(lower(trim(tech.name)), '^\.', 'dot'), '\.js$', 'js'), '[^a-z0-9]+', '-', 'g'));

INSERT INTO "_CategoryToPost" ("A", "B")
SELECT DISTINCT c."id", p."id"
FROM "Post" p, unnest(p."tags") AS tag(name)
JOIN "Category" c
  ON c."slug" = trim(both '-' from regexp_replace(regexp_replace(regexp_replace(lower(trim(tag.name)), '^\.', 'dot'), '\.js$', 'js'), '[^a-z0-9]+', '-', 'g'));

-- Data: everything that exists today is already public. Mark it live and
-- launched, so it is never announced to subscribers.
UPDATE "Project" SET "status" = 'PUBLISHED',
                     "publishedAt" = COALESCE("startedAt", "createdAt"),
                     "launchedAt" = CURRENT_TIMESTAMP;
UPDATE "Post" SET "launchedAt" = CURRENT_TIMESTAMP
WHERE "status" = 'PUBLISHED' AND "publishedAt" IS NOT NULL AND "publishedAt" <= CURRENT_TIMESTAMP;

-- Data: work projects are professional.
UPDATE "Project" SET "type" = 'PROFESSIONAL', "company" = 'TeamLease Services Limited'
WHERE "slug" IN ('multi-tenant-onboarding-saas', 'ai-driven-legacy-modernization');

-- Drop the columns replaced by categories; coverImageUrl was never used.
ALTER TABLE "Post" DROP COLUMN "tags";
ALTER TABLE "Project" DROP COLUMN "techStack", DROP COLUMN "coverImageUrl";

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");
CREATE UNIQUE INDEX "SlugRedirect_entity_fromSlug_key" ON "SlugRedirect"("entity", "fromSlug");
CREATE INDEX "_CategoryToProject_B_index" ON "_CategoryToProject"("B");
CREATE INDEX "_CategoryToPost_B_index" ON "_CategoryToPost"("B");
CREATE UNIQUE INDEX "Post_projectId_seriesOrder_key" ON "Post"("projectId", "seriesOrder");
CREATE INDEX "Project_status_publishedAt_idx" ON "Project"("status", "publishedAt");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_CategoryToProject" ADD CONSTRAINT "_CategoryToProject_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_CategoryToProject" ADD CONSTRAINT "_CategoryToProject_B_fkey" FOREIGN KEY ("B") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_CategoryToPost" ADD CONSTRAINT "_CategoryToPost_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_CategoryToPost" ADD CONSTRAINT "_CategoryToPost_B_fkey" FOREIGN KEY ("B") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
