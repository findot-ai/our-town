/* Supabase와 같은 역할(anon, authenticated)을 흉내 낸 Postgres. 시험과 체험판이 함께 쓴다 */
export const base = (people) => `create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.identities (user_id uuid, provider text, identity_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    insert into auth.identities values ${people.map(([id, provider, email, ok]) => `('${id}', '${provider}', '{"email":"${email}","email_verified":${ok}}')`).join()};`;
const F = { pad_pair: ['p_code'], pad_state: ['p_token'], pad_act: ['p_token', 'p_do', 'p'], pad_learn: ['p_token', 'p_kid'], pad_cal: ['p_token'], phone_pair: ['p_code'], phone_state: ['p_token'], phone_act: ['p_token', 'p_do', 'p'], home_state: [], home_act: ['p_do', 'p'], push_take: ['p_key'], push_done: ['p_key', 'p_ok', 'p_gone'] };
export function calls(db) {
  const as = (uid, sql, a) => db.transaction(async (t) => {
    await t.query(`select set_config('request.uid', $1, true)`, [uid || '']);
    await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return (await t.query(sql, a)).rows;
  });
  const rpc = async (uid, fn, o = {}) => {
    const n = F[fn]; if (!n) throw new Error('없는 함수');
    const r = await as(uid, `select public.${fn}(${n.map((x, i) => `${x} => $${i + 1}`)}) as r`, n.map((x) => (x === 'p' ? JSON.stringify(o[x]) : o[x])));
    return r[0].r;
  };
  return { as, rpc };
}
