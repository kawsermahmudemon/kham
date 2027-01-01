/** A made-up student with four applications on the way, so a visitor can try everything without signing up. */
import { randomUUID } from 'node:crypto';
import { addDays, today } from '../shared/dates.js';
import { CATALOGUE } from '../shared/catalogue.js';
import type { ItemKind, Profile, State } from '../shared/check.js';
import { code, hash } from './auth.js';
import type { Db } from './db.js';

const MOTIVATION = `I grew up in Belkuchi, where the sound of handlooms starts before the sun is up. When I was fourteen, half of the looms on our street fell silent in one year, because the owners could not see which designs would sell. That is the problem I want to work on.

In my third year at university I built a small program that records what each loom makes and what it sells for. Eleven weavers used it for a season. I learned more from their questions than from any course.

The master's programme in Data Science would teach me what I am missing: how to make a forecast from little data, and how to be honest about what it cannot tell. I have read the work of your research group on small-sample methods, and I would like to write my thesis there.

I chose Germany because of its tradition of applied research with small companies. After my studies I will return to Sirajganj and build this tool properly, together with the weavers' cooperative.

My supervisor at [name of supervisor] has agreed to support the field work.`;

export async function createDemo(db: Db): Promise<string> {
  const secret = await hash(code(20));
  const now = today();
  return db.tx(async (sql) => {
    const [user] = await sql<{ id: string }>('insert into users (name, email, password, recovery, demo) values ($1, $2, $3, $3, true) returning id', ['মাহিন', `${randomUUID()}@demo.invalid`, secret]);
    const id = user!.id;
    const profile: Profile = { born: addDays(now, -9000), hsc: 5, bachelor: 3.58, bachelorDone: addDays(now, -500), master: null, masterDone: null, workHours: 1900, ielts: 7, passportUntil: addDays(now, 1100), sex: 'm', school: 16, money: 150_000, talk: 'learn' };
    await sql('insert into profiles values ($1, $2)', [id, JSON.stringify(profile)]);
    const papers: Partial<Record<ItemKind, string>> = {};
    for (const [kind, title, state, expires] of [
      ['passport', 'পাসপোর্ট', 'ready', addDays(now, 1100)], ['transcript', 'অনার্সের ট্রান্সক্রিপ্ট', 'ready', null], ['certificate', 'অনার্সের সনদ', 'waiting', null],
      ['language', 'IELTS, ৭.০', 'ready', addDays(now, 40)], ['cv', 'সিভি', 'ready', null], ['health', 'মেডিকেল সনদ', 'todo', null], ['photo', 'পাসপোর্ট সাইজ ছবি', 'ready', null],
    ] as const) {
      const [p] = await sql<{ id: string }>('insert into papers (user_id, kind, title, state, expires) values ($1, $2, $3, $4, $5) returning id', [id, kind, title, state, expires]);
      papers[kind] = p!.id;
    }
    const put = async (listed: string, country: string, place: string, level: string, deadline: string | null, stage: string, postedOn: string | null, items: [ItemKind, string, State, string?][]) => {
      const c = CATALOGUE.find((x) => x.id === listed)!;
      const [a] = await sql<{ id: string }>('insert into applications (user_id, listed, name, country, place, level, link, deadline, stage, posted_on, clock) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id',
        [id, listed, c.name, country, place, level, c.source, deadline, stage, postedOn, c.deadline?.clock ?? '23:59']);
      let essay: string | null = null;
      for (const [ord, [kind, title, state, who]] of items.entries()) {
        const mine: string | null = kind === 'essay' ? (await sql<{ id: string }>(`insert into essays (user_id, application_id, title, max, question, updated_at) values ($1, $2, $3, 500, $4, now() - interval '3 days') returning id`,
          [id, a!.id, title, 'Why this programme, and what will you do after it?']))[0]!.id : null;
        essay ??= mine;
        await sql('insert into items (application_id, kind, title, state, who, paper_id, essay_id, ord) values ($1, $2, $3, $4, $5, $6, $7, $8)', [a!.id, kind, title, state, who ?? '', papers[kind] ?? null, mine, ord]);
      }
      return { id: a!.id, essay };
    };
    const first = await put('stipendium', 'হাঙ্গেরি', 'University of Szeged', 'master', addDays(now, 31), 'preparing', null, [
      ['form', 'অনলাইন ফর্ম', 'ready'], ['passport', 'পাসপোর্ট', 'todo'], ['transcript', 'ট্রান্সক্রিপ্ট', 'todo'], ['certificate', 'সনদ', 'todo'], ['essay', 'মোটিভেশন লেটার', 'todo'],
      ['language', 'ভাষার সনদ', 'todo'], ['letter', 'সুপারিশপত্র', 'waiting', 'ড. রেহানা পারভীন'], ['health', 'মেডিকেল সনদ', 'todo'], ['photo', 'ছবি', 'todo']]);
    await sql('update essays set body = $2, rev = 2 where id = $1', [first.essay, MOTIVATION]);
    await sql(`insert into versions (essay_id, body, at) values ($1, $2, now() - interval '5 days')`, [first.essay, MOTIVATION.split('\n\n').slice(0, 2).join('\n\n')]);
    await sql(`insert into comments (essay_id, who, quote, text, at) values ($1, 'রেহানা ম্যাম', 'I learned more from their questions than from any course.', 'খুব ভালো লাইন। একটা উদাহরণ দাও, কোন প্রশ্নটা?', now() - interval '1 day')`, [first.essay]);
    const epos = await put('epos', 'জার্মানি', 'TU Dresden', 'master', addDays(now, 75), 'preparing', null, [
      ['form', 'DAAD ফর্ম', 'todo'], ['passport', 'পাসপোর্ট', 'todo'], ['transcript', 'ট্রান্সক্রিপ্ট', 'todo'], ['essay', 'মোটিভেশন লেটার', 'todo'], ['cv', 'Europass সিভি', 'todo'], ['letter', 'সুপারিশপত্র, শিক্ষক', 'ready', 'ড. রেহানা পারভীন'], ['letter', 'সুপারিশপত্র, অফিস', 'todo', 'সজীব আহমেদ'], ['language', 'ভাষার সনদ', 'todo']]);
    await sql('update essays set body = $2, rev = 2 where id = $1', [epos.essay, MOTIVATION.split('\n\n').slice(0, 2).join('\n\n')]);
    await put('turkiye', 'তুরস্ক', 'Middle East Technical University', 'master', addDays(now, 50), 'preparing', null, [
      ['form', 'অনলাইন ফর্ম', 'todo'], ['passport', 'পাসপোর্ট', 'todo'], ['transcript', 'ট্রান্সক্রিপ্ট', 'todo'], ['photo', 'ছবি', 'todo'], ['letter', 'সুপারিশপত্র', 'todo']]);
    await put('mext-research', 'জাপান', 'Kyushu University', 'master', addDays(now, -60), 'interview', addDays(now, -64), [
      ['form', 'আবেদন ফর্ম', 'ready'], ['passport', 'পাসপোর্ট', 'ready'], ['transcript', 'ট্রান্সক্রিপ্ট', 'ready'], ['essay', 'গবেষণা পরিকল্পনা', 'ready'], ['letter', 'সুপারিশপত্র', 'ready', 'ড. রেহানা পারভীন'], ['photo', 'ছবি', 'ready']]);
    for (const [name, place, email, note, state, ago] of [
      ['Prof. Dr. Anna Keller', 'TU Dresden', 'keller@example.org', 'Small-sample forecasting', 'replied', 20],
      ['Prof. Dr. Jonas Weber', 'TU Dresden', 'weber@example.org', 'Applied statistics', 'sent', 12],
    ] as const) await sql('insert into contacts (application_id, name, place, email, note, state, sent_on) values ($1, $2, $3, $4, $5, $6, $7)', [epos.id, name, place, email, note, state, addDays(now, -ago)]);
    for (const [title, taka, paid] of [['ট্রান্সক্রিপ্ট তোলা', 1200, true], ['মেডিকেল পরীক্ষা', 4500, false], ['সনদ সত্যায়ন', 900, false]] as const) await sql('insert into costs (application_id, title, taka, paid) values ($1, $2, $3, $4)', [first.id, title, taka, paid]);
    return id;
  });
}

export async function removeOldDemos(db: Db): Promise<void> {
  await db.sql(`delete from users where demo and created_at < now() - interval '1 day'`);
}
