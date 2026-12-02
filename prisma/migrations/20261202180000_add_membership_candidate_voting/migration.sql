CREATE TABLE "membership_candidate" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "ownWords" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_candidate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "membership_candidate_vote" (
    "id" SERIAL NOT NULL,
    "candidateId" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "accept" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_candidate_vote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "membership_candidate_vote_candidateId_userId_key"
    ON "membership_candidate_vote"("candidateId", "userId");
CREATE INDEX "membership_candidate_vote_candidateId_idx"
    ON "membership_candidate_vote"("candidateId");
CREATE INDEX "membership_candidate_vote_userId_idx"
    ON "membership_candidate_vote"("userId");

ALTER TABLE "membership_candidate_vote"
    ADD CONSTRAINT "membership_candidate_vote_candidateId_fkey"
    FOREIGN KEY ("candidateId") REFERENCES "membership_candidate"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "membership_candidate_vote"
    ADD CONSTRAINT "membership_candidate_vote_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
