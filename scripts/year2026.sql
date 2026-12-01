-- BEGIN;

-- INSERT INTO "oscar_season" ("year", "isCurrent", "createdAt", "updatedAt")
-- VALUES (2026, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
-- ON CONFLICT ("year") DO UPDATE
-- SET "isCurrent" = TRUE,
--     "updatedAt" = CURRENT_TIMESTAMP;

-- UPDATE "movie"        SET "seasonYear" = 2026 WHERE "seasonYear" IS NULL;
-- UPDATE "category"     SET "seasonYear" = 2026 WHERE "seasonYear" IS NULL;
-- UPDATE "nomination"   SET "seasonYear" = 2026 WHERE "seasonYear" IS NULL;
-- UPDATE "oscar_winner" SET "seasonYear" = 2026 WHERE "seasonYear" IS NULL;

-- COMMIT;

BEGIN;

INSERT INTO "user_season_participation" (
    "userId",
    "seasonYear",
    "prenom1FinalSubmitted",
    "prenom2FinalSubmitted",
    "nominationFinalSubmitted",
    "updatedAt"
)
SELECT
    "id",
    2026,
    "prenom1FinalSubmitted",
    "prenom2FinalSubmitted",
    "nominationFinalSubmitted",
    CURRENT_TIMESTAMP
FROM "user"
ON CONFLICT ("userId", "seasonYear") DO NOTHING;

COMMIT;