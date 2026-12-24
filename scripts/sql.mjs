/* db/ 안의 단계별 SQL을 한 번에 붙여 넣을 파일 하나로 묶는다. 중간에 실패하면 전부 취소된다 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
export const steps = ['schema.sql', ...readdirSync('db').filter((f) => /^\d{3}-/.test(f)).sort()];
export const install = () => '-- 우리집 마을 설치. 이 파일을 통째로 붙여 한 번만 실행한다. (npm run sql로 만든 파일이라 직접 고치지 않는다)\nbegin;\n'
  + steps.map((f) => `\n-- ==== ${f} ====\n` + readFileSync('db/' + f, 'utf8').replace(/^begin;\n/m, '').replace(/^commit;\nnotify pgrst.*\n/m, '').replace(/^select '.*' as result;\n/m, '')).join('') + "\ncommit;\nnotify pgrst, 'reload schema';\nselect town.start_code() as \"결과\";\n";
// 글 묶음을 DB에 넣는 SQL. 부모가 승인하기 전에는 아이에게 보이지 않는다
export const lessons = (f) => `select town.add_lessons($body$${JSON.stringify(JSON.parse(readFileSync('lessons/' + f, 'utf8')))}$body$::jsonb);\n`;
if (process.argv[1].endsWith('sql.mjs') && process.argv[1].includes('scripts')) {
  writeFileSync('db/install.sql', install());
  for (const f of readdirSync('lessons').filter((x) => x.endsWith('.json'))) writeFileSync(`lessons/${f.replace('.json', '.sql')}`, lessons(f));
}
