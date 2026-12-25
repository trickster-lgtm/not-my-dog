// 공개하기 전에 저장소와 배포 폴더를 훑는다. 하나라도 걸리면 1로 끝난다.
// 쓰는 법: node scripts/check-public.mjs <폴더> [싣는 질문 수의 상한]
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? '.');
const maxQuestions = Number(process.argv[3] ?? 300);
const skip = new Set(['node_modules', '.git']);
const bad = [];
const slugs = new Set();
let bytes = 0, answers = 0;

function walk(v) {
  if (Array.isArray(v)) return v.forEach(walk);
  if (!v || typeof v !== 'object') return;
  if (typeof v.response_text === 'string') answers++;
  if (typeof v.question === 'object' && v.question?.slug) slugs.add(v.question.slug);
  Object.values(v).forEach(walk);
}

async function scan(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = path.join(dir, e.name), rel = path.relative(root, p);
    if (e.isDirectory()) {
      if (e.name === '.cache' || e.name === '.private') bad.push(`${rel}: 공개 폴더에 있으면 안 되는 폴더`);
      await scan(p);
      continue;
    }
    if (/^\.env($|\.(?!example$))/.test(e.name)) bad.push(`${rel}: 환경 변수 파일`);
    bytes += (await stat(p)).size;
    const text = (await readFile(p)).toString('latin1');
    if (/grk_[A-Za-z0-9_-]{12,}/.test(text)) bad.push(`${rel}: API 키처럼 보이는 글자`);
    if (/[A-Z]:[\\/]+Users[\\/]|\/c\/Users\//i.test(text)) bad.push(`${rel}: 개인 컴퓨터 경로`);
    if (e.name.endsWith('.html') && text.includes('data-fake="true"')) bad.push(`${rel}: 가짜 데이터로 만든 페이지`);
    if (e.name.endsWith('.json')) { try { walk(JSON.parse(await readFile(p, 'utf8'))); } catch { bad.push(`${rel}: 읽을 수 없는 JSON`); } }
  }
}

await scan(root);
if (answers) bad.push(`AI 답변 원문 ${answers}편이 통째로 들어 있음(필요한 문장만 짧게 싣기)`);
if (slugs.size > maxQuestions) bad.push(`질문 ${slugs.size}개를 실음, 상한 ${maxQuestions}개`);
console.log(`파일 크기 합 ${(bytes / 1e6).toFixed(1)}MB, 질문 ${slugs.size}개`);
bad.forEach((b) => console.log('걸림:', b));
console.log(bad.length ? `걸린 것 ${bad.length}건` : '걸린 것 없음');
process.exitCode = bad.length ? 1 : 0;
