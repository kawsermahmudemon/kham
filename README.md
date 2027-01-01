<h1 align="center">Kham (খাম)</h1>

<p align="center">Going abroad from Bangladesh, to study or to work: who can go, what it costs, which papers, and when.<br>
Every application is an envelope. Every paper that is ready is a stamp on it.</p>

<p align="center"><a href="https://kham-five.vercel.app"><b>Open it: kham-five.vercel.app</b></a><br>Every page but your own desk is open without an account. In Bangla and English.</p>

![Two envelopes, one going to a university and one to a factory](docs/front.png)

Kham has two sides. **Study** has seventeen scholarships. **Work** has vacancies from government notices and twenty-one ways to work in seventeen countries, the cheapest first. Many of them need no IELTS, and some cost the worker almost nothing.

## Going to work

- **Jobs.** Vacancies read from the notices of BOESL, the government's own recruiter: pay in taka, what the worker pays, who can go, the day and place of the interview, what to bring, and a link to the notice. When the last interview has passed, a job closes by itself.
- **Where can I go?** Five questions about schooling, money, age and language. The ways that fit come first, and the others say why not. What a source does not state is "maybe", never "yes".
- **How long to earn it back.** The cost, the loan and the pay show how many months it takes, and whether an agency asks for more than the government's limit.
- **Is the agent honest?** Seven questions show the danger signs, next to the official register of licences and the numbers to call.
- **The steps to go.** From passport to plane: BMET registration, loan, insurance and smart card, with the fee of each.
- **A CV in English.** One page, printed or saved as PDF. Without an account it never leaves the phone.
- **Read aloud, WhatsApp, offline.** A page can be listened to where the phone has a Bangla voice, sent to a relative, and opened again without a connection.

| Where can I go? | How long to earn it back |
| --- | --- |
| ![Ways to work abroad, sorted for a woman with little money](docs/work.png) | ![Cost, loan and pay, and the months until it is earned back](docs/cost.png) |

Kham is **not a recruiting agency**. It gives nobody a job, sends nobody abroad and takes no money. Sending workers abroad needs a licence under the Overseas Employment and Migrants Act 2013.

## Going to study, and the desk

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

## The office

`/office` is for the people who run the site. They add and close jobs, correct a date in any list, read reports from visitors and see who changed what. The owner also sets the name, contact details and exchange rates, and chooses the editors. Once a day the newest titles on BOESL's notice board come in by themselves, so an editor sees what to add.

The first owner signs up, opens `/office` and enters the `OWNER_KEY` of the server. It works once. [docs/HANDOVER.md](docs/HANDOVER.md) (in Bangla) explains running the site and passing it on.

## Where the facts about work come from

`shared/routes.ts` and `shared/work.ts` hold them, each with its source and the day it was read: 1 January 2027. The Jordan notices, the loan and the licence register were read on the government's own pages. For Brunei, Italy, Greece, Romania, Portugal, Ireland, the Japanese test fees and the pay in Korea and Qatar the source is a guide from December 2026, marked "press or guide" on the page. The government's cost limits are those of 2017, from a newspaper. Where no source gives the whole cost, Kham says so.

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

Set these on the server ([.env.example](.env.example) explains each):

| Name | What for |
| --- | --- |
| `DATABASE_URL` | Any PostgreSQL database, such as [Neon](https://neon.tech). The tables are created on the first start. |
| `OWNER_KEY` | At least 16 characters. Makes the first owner. |
| `CRON_SECRET` | Lets the daily clock fetch the notice board. |

On **Vercel**, import the repository and add them. On your **own server**, run `npm run build` and `npm start`, and call `/api/cron/notices` once a day with `Authorization: Bearer <CRON_SECRET>`.

## The code

```
shared/   the scholarships and the ways to work, the rules, the money, and what to do next
server/   the API (Hono), the office, the notice board and the database (PostgreSQL, or PGlite on your own computer)
web/      the pages (React); the envelope and stamps are in Envelope.tsx
scripts/  a small HTML page for each scholarship and way, for search engines and link previews
tests/    npm test
```

If a letter is open in two places, the second save does not overwrite the first. Kham shows both and asks which to keep. The other one stays in the earlier versions.

## Licence

[MIT](LICENSE)
