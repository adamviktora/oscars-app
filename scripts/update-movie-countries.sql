BEGIN;

INSERT INTO "country" ("name")
VALUES
    ('Rwanda'),
    ('Španělsko'),
    ('Polsko'),
    ('Filipíny'),
    ('Rumunsko'),
    ('Francie'),
    ('Spojené království'),
    ('Dánsko'),
    ('Švédsko'),
    ('Jižní Korea'),
    ('Rakousko'),
    ('Čína'),
    ('Bulharsko'),
    ('Belgie'),
    ('Japonsko'),
    ('Jordánsko')
ON CONFLICT ("name") DO NOTHING;

WITH movie_country ("movieName", "countryName") AS (
    VALUES
        ('Ben''Imana', 'Rwanda'),
        ('Černá koule', 'Španělsko'),
        ('Domovina', 'Polsko'),
        ('Filipiñana', 'Filipíny'),
        ('Fjord', 'Rumunsko'),
        ('Minotaur', 'Francie'),
        ('Nácvik revoluce', 'Spojené království'),
        ('Neznámá žena', 'Dánsko'),
        ('Pod dozorem', 'Švédsko'),
        ('Případně láska', 'Jižní Korea'),
        ('Rose', 'Rakousko'),
        ('Tenkrát na Blízkém východě', 'Čína'),
        ('Vysněné dobrodružství', 'Bulharsko'),
        ('Zbabělec', 'Belgie'),
        ('Znenadání', 'Japonsko'),
        ('Vše, co z tebe zbylo', 'Jordánsko')
)
UPDATE "movie" AS m
SET "countryId" = c."id"
FROM movie_country mc
JOIN "country" c ON c."name" = mc."countryName"
WHERE m."name" = mc."movieName"
  AND m."seasonYear" = (
      SELECT "year"
      FROM "oscar_season"
      WHERE "isCurrent" = TRUE
      LIMIT 1
  );

COMMIT;
