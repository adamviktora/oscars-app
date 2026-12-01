CREATE TABLE "oscar_season" (
    "year" INTEGER NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "oscar_season_pkey" PRIMARY KEY ("year")
);

CREATE TABLE "user_season_participation" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "seasonYear" INTEGER NOT NULL,
    "prenom1FinalSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "prenom2FinalSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "nominationFinalSubmitted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_season_participation_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "movie" ADD COLUMN "seasonYear" INTEGER;
ALTER TABLE "category" ADD COLUMN "seasonYear" INTEGER;
ALTER TABLE "nomination" ADD COLUMN "seasonYear" INTEGER;
ALTER TABLE "oscar_winner" ADD COLUMN "seasonYear" INTEGER;

DROP INDEX IF EXISTS "prenom2_category_name_key";
DROP INDEX IF EXISTS "prenom2_category_slug_key";

CREATE UNIQUE INDEX "user_season_participation_userId_seasonYear_key"
    ON "user_season_participation"("userId", "seasonYear");
CREATE INDEX "user_season_participation_seasonYear_idx"
    ON "user_season_participation"("seasonYear");
CREATE INDEX "oscar_season_isCurrent_idx" ON "oscar_season"("isCurrent");
CREATE UNIQUE INDEX "category_seasonYear_name_key" ON "category"("seasonYear", "name");
CREATE UNIQUE INDEX "category_seasonYear_slug_key" ON "category"("seasonYear", "slug");
CREATE INDEX "movie_seasonYear_idx" ON "movie"("seasonYear");
CREATE INDEX "category_seasonYear_idx" ON "category"("seasonYear");
CREATE INDEX "nomination_seasonYear_idx" ON "nomination"("seasonYear");
CREATE INDEX "oscar_winner_seasonYear_idx" ON "oscar_winner"("seasonYear");

ALTER TABLE "user_season_participation"
    ADD CONSTRAINT "user_season_participation_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "user_season_participation"
    ADD CONSTRAINT "user_season_participation_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "movie"
    ADD CONSTRAINT "movie_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "category"
    ADD CONSTRAINT "category_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "nomination"
    ADD CONSTRAINT "nomination_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "oscar_winner"
    ADD CONSTRAINT "oscar_winner_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
