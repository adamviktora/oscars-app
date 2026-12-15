This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Oscar seasons

The season marked `isCurrent` in `oscar_season` is used by normal app routes. Previous seasons are listed under `/archive`; selecting one opens its results in read-only mode. Movies, categories, nominations, winners, and user participation are scoped by `seasonYear`.

When opening a new season, create its `OscarSeason` row, mark it current, create that season's data with the matching year, and ensure the previous season is no longer current. User accounts remain shared between seasons.

### Seeding prenomination rounds

The Prisma seed runner can seed one round or both rounds for the current season:

```bash
npm run seed:prenom1
npm run seed:prenom2
npm run seed:all
```

Use `-- --season=<year>` to target an existing season instead of the current one, for example:

```bash
npm run seed:prenom2 -- --season=2027
```

## Application user guide (česky)

1. Otevřete stránku https://oscars-app.vercel.app
2. Klikněte na "Registrovat se"
3. Nyní máte dvě možnosti
    - Buď klikněte na "Pokračovat přes Google" a následně vyberte váš google účet
    - Nebo vyplňte formulář - jméno, email, heslo, zopakujte heslo a klikněte na "Registrovat se"
4. Po registraci jste automaticky přihlášení

### Jak vyplnit prenominační list na webu?

1. Na hlavní stránce klikněte na "Prenominační kolo", případně v levém horním rohu obrazovky klikněte na menu a zvolte "Prenominační kolo"
2. Uvidíte seznam filmů. Každý film můžete označit jako ✅ (Ano) / ? (Možná) / ❌ (Ne).
3. U filmů označených jako ✅ (Ano) následně můžete zvolit pořadí od 1 do 10.
4. Vpravo nad listem můžete skrýt zamítnuté filmy (označené křížkem ❌)
5. Tlačítko "Seřadit TOP filmy" vás přesune na stránku, kde můžete snadno řadit filmy z vašeho výběru pomocí přetahování
6. Váš výběr se ihned automaticky ukládá - ujistěte se ovšem, že jste při vyplňování připojeni k internetu