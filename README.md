<h1 align="center">Kham (খাম)</h1>

<p align="center">Scholarship applications for students in Bangladesh: which ones fit, which papers are missing, and when each one is due.<br>
Every application is an envelope. Every paper that is ready is a stamp on it.</p>

<p align="center"><a href="https://kham-five.vercel.app"><b>Open it: kham-five.vercel.app</b></a><br>The sample desk needs no account.</p>

![Applications on the desk: each envelope shows its stamps, the papers still missing and the days left](docs/desk.png)

One scholarship asks for nine papers. Apply to four and you have to track thirty, with different deadlines, in different time zones. Kham keeps them on one desk.

## What it does

- **Envelopes.** One for each application, with the university, the deadline in Bangladesh time and the papers it needs. When every stamp is on, it can be posted.
- **Papers.** A passport, transcript or IELTS result is entered once and counts in every envelope that needs it. Kham warns when one runs out before a deadline.
- **Can I apply?** Enter your results and work hours once. Each listed scholarship shows which rules you meet, which you do not, and by how much.
- **Letters.** Write here with a word limit and earlier versions. Kham points out a blank you forgot to fill, and the name of a country or university left over from another application.
- **A teacher's comments.** Send a link. They select a line and comment on it, without an account, and cannot change your text.
- **Calendar.** Every deadline as an `.ics` file for your phone.

| Which scholarships fit | A letter, checked |
| --- | --- |
| ![Scholarships with the rules that are met and not met](docs/find.png) | ![A letter with a leftover country name pointed out](docs/letter.png) |

## The list of scholarships

`shared/catalogue.ts` has six: Stipendium Hungaricum, Türkiye Bursları, Chevening, DAAD EPOS and two from MEXT. The rules were read on the official pages on 1 January 2027, and the page shows that date and the link beside each one. **Rules change every year, so read the official page before you apply.** To add or correct one, edit that file and change its `checked` date.

Where a rule cannot be checked from your results, Kham says so and does not guess. A CGPA out of 4 is turned into a percentage only roughly, and is shown as "about".

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. There is no database to install.

```bash
git clone https://github.com/kawsermahmudemon/kham.git
cd kham
npm install
npm run dev
```

Open http://localhost:5173 and choose the sample desk. Your data is kept in the `.data` folder.

## Put it online

Set `DATABASE_URL` to any PostgreSQL database ([Neon](https://neon.tech) has a free one). The tables are created on the first start. On **Vercel**, import the repository and add that variable. On your **own server**, run `npm run build` and `npm start`.

## The code

```
shared/   the rules, the scholarships, dates, and the check for leftovers in a letter
server/   the API (Hono) and the database (PostgreSQL, or PGlite on your own computer)
web/      the pages (React); the envelope and stamps are in Envelope.tsx
tests/    npm test
```

If a letter is open in two places, the second save does not overwrite the first. Kham shows both and asks which to keep. The other one stays in the earlier versions.

## Licence

[MIT](LICENSE)
