/* Supabase와 같은 역할(anon, authenticated)을 흉내 낸 Postgres */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { base, calls } from '../demo/db.js';
export const DAD = '00000000-0000-4000-8000-000000000001', MOM = '00000000-0000-4000-8000-000000000002', OTHER = '00000000-0000-4000-8000-000000000003', RAW = '00000000-0000-4000-8000-000000000004', PW = '00000000-0000-4000-8000-000000000005';
export async function open(bare) {
  const db = new PGlite();
  await db.exec(base([[DAD, 'google', 'Dad@example.com', true], [MOM, 'google', 'mom@example.com', true], [OTHER, 'google', 'other@example.com', true], [RAW, 'google', 'mom@example.com', false], [PW, 'email', 'dad@example.com', true]]));
  await db.exec(readFileSync('db/install.sql', 'utf8'));
  // 선물 상자는 날짜와 가족에 따라 나타나 다른 시험을 흔든다. 끄고 시작하고, test/life.mjs만 켠다
  await db.exec("alter function town.box_min(uuid, date) rename to box_real; create function town.box_min(f uuid, d date) returns int language sql immutable set search_path = '' as 'select null::int'");
  if (!bare) await db.query(`select town.setup($1, $2)`, [JSON.stringify([{ name: '아빠', email: 'dad@example.com' }, { name: '엄마', email: 'mom@example.com' }]), JSON.stringify([{ name: '첫째', big: true }, { name: '둘째', big: false }])]);
  const { as, rpc } = calls(db);
  const on = (d) => db.exec(`create or replace function town.today() returns date language sql stable set search_path = '' as $$ select ${d ? `date '${d}'` : `(now() at time zone 'Asia/Seoul')::date`} $$`);
  return { db, as, rpc, on };
}
