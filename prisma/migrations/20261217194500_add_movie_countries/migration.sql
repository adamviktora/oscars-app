CREATE TABLE "country" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(200) NOT NULL,

    CONSTRAINT "country_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "country_name_key" ON "country"("name");

ALTER TABLE "movie"
    ADD COLUMN "countryId" INTEGER;

CREATE INDEX "movie_countryId_idx" ON "movie"("countryId");

ALTER TABLE "movie"
    ADD CONSTRAINT "movie_countryId_fkey"
    FOREIGN KEY ("countryId")
    REFERENCES "country"("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE;
