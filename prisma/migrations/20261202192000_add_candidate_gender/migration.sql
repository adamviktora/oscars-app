CREATE TYPE "CandidateGender" AS ENUM ('MALE', 'FEMALE');

ALTER TABLE "membership_candidate"
    ADD COLUMN "gender" "CandidateGender" NOT NULL DEFAULT 'MALE';
