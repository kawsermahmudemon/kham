<h1 align="center">Kham (খাম)</h1>

<p align="center">Scholarship applications for students in Bangladesh: which ones fit, which papers are missing, and when each one is due.<br>
Every application is an envelope. Every paper that is ready is a stamp on it.</p>

<p align="center"><a href="https://kham-five.vercel.app"><b>Open it: kham-five.vercel.app</b></a><br>The sample desk needs no account.</p>

![Applications on the desk: each envelope shows its stamps, the papers still missing and the days left](docs/desk.png)

One scholarship asks for nine papers. Apply to four and you have to track thirty, with different deadlines, in different time zones. Kham keeps them on one desk.

## What it does

- **Envelopes.** One for each application, with the university, the deadline in Bangladesh time and the papers it needs. When every stamp is on, it can be posted.
- **Papers.** A passport, transcript or IELTS result is entered once and counts in every envelope that needs it. Kham warns when one runs out before a deadline.
- **Seventeen scholarships.** Each has its own page with what it pays, who can apply, the steps, the papers and the official link. The pages need no account, so you can send one to a friend. See them as a list, or as a year showing when each one usually opens.
- **Can I apply?** Enter your results and work hours once. Each scholarship shows which rules you meet, which you do not, and by how much.
- **What to do now.** The desk puts the next things in order: a paper about to run out, a reference to ask about again, a professor who has not answered in ten days, the second step of a two-step application.
- **Getting papers.** Where to get a passport, apostille, police clearance or transcript in Bangladesh, and how early to start.
- **Letters.** Write here with a word limit and earlier versions. Kham points out a blank you forgot to fill, and the name of a country or university left over from another application.
- **A teacher's comments.** Send a link. They select a line and comment on it, without an account, and cannot change your text.
- **People and costs.** Each envelope keeps the professors you wrote to and what the application costs in taka.
- **Interview practice.** A question, two minutes to answer out loud, then what a good answer has in it.
- **Calendar.** Every deadline as an `.ics` file for your phone.

| The list | One scholarship |
| --- | --- |
| ![The list of scholarships, each with a postmark showing the day that matters](docs/find.png) | ![What a scholarship pays, who can apply, the steps and the papers](docs/scholarship.png) |
| **The year** | **A letter, checked** |
| ![Twelve months, with a bar where each scholarship usually takes applications](docs/year.png) | ![A letter with a leftover country name pointed out](docs/letter.png) |

## The list of scholarships

`shared/catalogue.ts` has seventeen: Australia Awards, ADB-Japan, Chevening, China (CGS), three from the Commonwealth Scholarship Commission, DAAD EPOS, Erasmus Mundus, Fulbright, two from Korea (GKS), two from Japan (MEXT), Stipendium Hungaricum, Sweden (SI) and Türkiye Bursları.

They were read on 1 January 2027, and each page shows that date and the official link. Three things could not be read on the official page that day, and Kham says so where it matters: the amounts for Hungary, DAAD and the Korean undergraduate scholarship. The Fulbright rules and China's deadline for Bangladesh come from newspaper reports, which are linked. **Rules change every year, so read the official page before you apply.** To add or correct one, edit that file and change its `checked` date.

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
shared/   the scholarships, the rules, what to do next, and the check for leftovers in a letter
server/   the API (Hono) and the database (PostgreSQL, or PGlite on your own computer)
web/      the pages (React); the envelope and stamps are in Envelope.tsx
tests/    npm test
```

If a letter is open in two places, the second save does not overwrite the first. Kham shows both and asks which to keep. The other one stays in the earlier versions.

## Licence

[MIT](LICENSE)
