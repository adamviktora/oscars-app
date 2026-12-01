CREATE TYPE "SeasonSurveyResponse" AS ENUM ('YES', 'NO_STAY', 'NO_LEAVE');

CREATE TABLE "season_survey_submission" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "seasonYear" INTEGER NOT NULL,
    "response" "SeasonSurveyResponse" NOT NULL,
    "note" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "season_survey_submission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "season_survey_submission_userId_seasonYear_key"
    ON "season_survey_submission"("userId", "seasonYear");
CREATE INDEX "season_survey_submission_seasonYear_idx"
    ON "season_survey_submission"("seasonYear");

ALTER TABLE "season_survey_submission"
    ADD CONSTRAINT "season_survey_submission_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "season_survey_submission"
    ADD CONSTRAINT "season_survey_submission_seasonYear_fkey"
    FOREIGN KEY ("seasonYear") REFERENCES "oscar_season"("year") ON DELETE RESTRICT ON UPDATE CASCADE;
