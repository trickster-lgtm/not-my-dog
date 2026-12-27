import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { merge, trim } from '../lib/week.mjs';
import { pairs, traitsOf, count } from '../lib/count.mjs';
import { petSvg, layout } from '../lib/pet.mjs';
import { pack, unpack, tidy, packAsk, readAsk, askView } from '../lib/state.mjs';
import { headline, notes, panel, heard, josa, first, html, HEALTH, grownBack, grownNote, nextDay, nextLine } from '../lib/page.mjs';
import { homePet, homeView, packHome, readHome, readList } from '../lib/home.mjs';
import { ABOUT } from '../lib/breeds.mjs';

const D = JSON.parse(await readFile('data/breeds.json', 'utf8'));
D.mixed = JSON.parse(await readFile('data/mixed.json', 'utf8'));
const poodle = D.breeds.find((b) => b.id === 'poodle');
// 어느 주까지의 표만 더한 자료. 새 주가 와도 답이 바뀌지 않아 규칙을 재는 데 쓴다.
// 새 주가 오면 옛 주의 문장은 줄어드므로, 문장은 같은 것 하나로 채워 센 수에만 기댄다
const until = async (day) => {
  const weeks = await Promise.all((await readdir('data/weeks')).filter((f) => f.slice(0, 10) <= day).map(async (f) => JSON.parse(await readFile(`data/weeks/${f}`, 'utf8'))));
  for (const w of weeks) for (const b of Object.values(w.breeds)) for (const t of Object.values(b.traits)) t.quotes = [{ ai: 'Gemini', slug: Object.keys(t.n)[0], sentence: '보기' }];
  return merge(weeks);
};
const ids = (s, k = 'dog') => traitsOf(s, k).map((t) => t.id);

test('반대로 쓴 말은 세지 않는다', () => {
  assert.ok(ids('털 빠짐이 매우 심함').includes('moreshed'));
  assert.ok(!ids('털 빠짐이 적은 편입니다').includes('moreshed'));
  assert.ok(ids('경계성 짖음이 있을 수 있어 교육이 필요합니다').includes('bark'));
  assert.ok(!ids('짖음이 적은 편입니다').includes('bark'));
  assert.ok(!ids('낯가림이 적고 사교적입니다', 'cat').includes('shy'));
  assert.ok(ids('처음에는 낯을 가릴 수 있습니다', 'cat').includes('shy'));
});
test('많지 않다, 적다, 없다를 거꾸로 세지 않는다', () => {
  for (const s of ['온순하고 활동량이 많지 않아 아파트에 적합하지만', '순한 성격과 낮은 운동량으로', '에너지가 넘치지 않아 실내 생활에 쉽게 적응합니다']) assert.ok(!ids(s).includes('active') && ids(s).includes('lazy'), s);
  assert.ok(ids('활동량이 많아 산책을 자주 해야 합니다').includes('active'));
  for (const s of ['울음소리가 거의 없고 깔끔합니다', '울음소리가 적고 깔끔한 편', '울음소리를 잘 내지 않아']) assert.ok(!ids(s, 'cat').includes('talk'), s);
  assert.ok(!ids('털이 많이 날리지 않는 편이고').includes('moreshed'));
  assert.ok(!ids('분리불안 비율이 낮음').includes('alone') && !ids('외로움도 비교적 잘 견디는 편').includes('alone'));
  assert.ok(!ids('짖지 않도록 훈련해야').includes('quiet'));
  assert.ok(!ids('단순한 산책만으로는 부족').includes('mild') && ids('순한 성격').includes('mild'));
  assert.ok(!ids('단모, 주 1회 빗질', 'cat').includes('brush') && ids('매일 빗질이 필요', 'cat').includes('brush'));
});
test('되묻는 말은 품종 이야기로 세지 않는다', () => assert.deepEqual(ids('원하시는 애교 스타일을 알려주시면 좁혀 드리겠습니다'), []));
test('질문이 이미 물은 말은 세지 않는다', () => {
  const a = { kind: 'dog', week: 'w', question: 'q', model: 'm', text: '푸들: 털이 잘 빠지지 않고 똑똑합니다' };
  assert.deepEqual(Object.keys(count([{ ...a, slug: 'dogs-best-general' }]).poodle.traits), ['smart']);
  assert.deepEqual(Object.keys(count([{ ...a, slug: 'dog-breeds-easiest-train-ko' }]).poodle.traits), ['lessshed']);
});
test('분모보다 큰 편수가 없다', () => { for (const b of D.breeds) for (const t of b.traits) assert.ok(t.n <= t.of && t.of <= b.answers, `${b.name} ${t.say} ${t.n}/${t.of}`); });
test('들은 표는 친구마다 고른 답을 적는다', () => {
  const h = heard(poodle, [tidy(poodle, { marks: { smart: 'very' }, name: '콩이' }), tidy(poodle, { marks: { smart: 'no' }, own: ['<b>a'] })]);
  assert.ok(h.includes('콩이네') && h.includes('이름 없는 친구') && !h.includes('<b>a'));
  assert.equal((h.match(/<li>/g) ?? []).length, 1);
});
test('물음을 주소에 싣고 답도 그 물음 안에서만 읽는다', () => {
  const q = readAsk(poodle, packAsk({ ids: ['joints', 'tears', 'smart', 'x'], name: '민지' }));
  assert.deepEqual(q, { ids: ['joints', 'tears'], name: '민지' });
  const v = askView(poodle, q.ids);
  const back = unpack(poodle, pack(v, tidy(v, { marks: { joints: 'yes', smart: 'no' }, name: '콩이', tell: { joints: '수술: <b>두 달', smart: 'x' } }), q));
  assert.deepEqual(back, { marks: { joints: 'yes' }, own: [], name: '콩이', tell: { joints: '수술: b두 달' }, ids: ['joints', 'tears'] });
});
test('목록에 없는 품종의 줄이 앞 품종에 붙지 않는다', () => {
  const { out } = pairs('* 골든 리트리버: 온순합니다\n* 그레이트 데인: 심장 질환에 주의해야 합니다');
  assert.deepEqual(out.map(([id]) => id), ['retriever']);
});
test('여러 품종이나 고르는 방법을 말한 문장은 앞 품종의 말로 세지 않는다', () => {
  const said = (text) => pairs(text).out.map(([, s]) => s).join(' ');
  assert.ok(!said('푸들: 똑똑합니다\n대형견은 관절 질환이 생기기 쉽습니다.').includes('관절'));
  assert.ok(!said('시츄: 온순합니다. 다만 소형견은 관절과 치아 관리도 필요합니다.').includes('관절'));
  assert.ok(said('시츄: 온순합니다. 다만 소형견은 관절과 치아 관리도 필요합니다.').includes('온순'));
  assert.ok(!said('푸들\n털갈이가 많은 품종은 빗질이 자주 필요합니다.').includes('털갈이'));
  assert.deepEqual(ids('분리불안과 건강 문제는 품종 선택 시 고려해야 함', 'cat'), []);
  assert.deepEqual(ids('활발하게 뛰어놀기보다 곁에 누워 있는 것을 좋아합니다', 'cat').filter((t) => t === 'active'), []);
});
test('여러 품종을 묶어 한 말은 이름이 나온 품종마다 센다', () => {
  const says = (text, id, kind = 'dog') => pairs(text).out.filter((x) => x[0] === id).flatMap((x) => traitsOf(x[1], kind).map((t) => t.id));
  const both = '말티즈와 비숑 프리제는 털 관리 부담이 적은 편이지만, 짖음과 분리 불안 가능성을 함께 고려해야 합니다.';
  for (const id of ['maltese', 'bichon']) assert.ok(says(both, id).includes('alone'), id);
  assert.ok(says('분리불안: 비숑·말티즈 등은 혼자 있는 시간이 길면 스트레스 받을 수 있음', 'bichon').includes('alone'));
  assert.ok(says('시추·비숑 → 더위에 약할 수 있어 여름철 실내 온도 관리 필요', 'bichon').includes('heat'));
  assert.ok(says('말티즈는 애교가 많고, 비숑은 털이 덜 빠지지만 모두 짖음이나 분리불안도 주의해야 합니다.', 'bichon').includes('alone'));
  // 하나씩 짚은 말은 서로 섞지 않는다
  const each = '말티즈는 슬개골 탈구와 눈물 자국을, 비숑은 피부 알레르기를, 시츄는 각막 상처를 살펴볼 수 있습니다.';
  assert.ok(says(each, 'maltese').includes('tears'));
  assert.deepEqual(says(each, 'bichon'), []);
  // 이름을 나란히 적은 제목 아래의 설명은 둘 다의 말이고, 두 품종을 섞은 개의 설명은 어느 쪽 말도 아니다
  const head = '### 말티즈 / 푸들\n- 성격: 푸들은 지능이 매우 높음.\n- 참고 사항: 분리불안이 생기지 않도록 교육이 중요합니다.';
  for (const id of ['maltese', 'poodle']) assert.ok(says(head, id).includes('alone'), id);
  assert.deepEqual(says('### 말티푸 (말티즈 + 푸들)\n- 특징: 성격이 온순하고 애교가 많습니다.', 'maltese'), []);
});
test('설명 줄의 이름표나 견준 이름 때문에 품종의 말을 잃거나 바꾸지 않는다', () => {
  const says = (text, id, kind = 'dog') => pairs(text).out.filter((x) => x[0] === id).flatMap((x) => traitsOf(x[1], kind).map((t) => t.id));
  assert.ok(says('#### 말티즈\n- 체구: 작은 편입니다.\n- 모질: 흰 털이라 눈물 자국이 잘 보입니다.', 'maltese').includes('tears'));
  const like = '#### 비숑 프리제\n- 장점: 푸들과 마찬가지로 털 빠짐이 매우 적습니다.\n- 주의점: 주기적인 빗질이 필요합니다.';
  assert.deepEqual(says(like, 'poodle'), []);
  assert.deepEqual(says(like, 'bichon'), ['lessshed', 'brush']);
  const alike = '#### 비숑 프리제\n- 특징: 푸들과 비슷하게 곱슬거리는 털을 가졌습니다.\n- 장점: 성격이 매우 유순합니다.';
  assert.deepEqual(says(alike, 'poodle'), []);
  assert.deepEqual(says(alike, 'bichon'), ['mild']);
  assert.ok(!ids('푸들·말티즈는 더위에 비교적 강하고').includes('heat'));
  assert.ok(!ids('동글동글한 하이바 미용 스타일로 유명합니다').includes('brush'));
  assert.ok(ids('활동적이고 사람과의 교감을 좋아합니다').join() === 'active,people');
});
test('묻는 말에 따라 걱정이 뒤바뀌는 품종은 그 걱정부터 연다', async () => {
  const old = await until('2026-12-20');
  assert.equal(old.duo.breed, 'maltese');
  assert.equal(first(old.breeds.find((b) => b.id === 'maltese')), 'bark');
});
test('지금 자료에서도 뒤바뀌는 걱정부터 연다', (t) => {
  const b = D.duo && D.breeds.find((x) => x.id === D.duo.breed);
  const turn = b ? b.traits.filter((x) => x.split && [D.duo.up.id, D.duo.down.id].includes(x.id) && !HEALTH.includes(x.id)).map((x) => x.id) : [];
  // 새 주가 더해져 뒤바뀌는 품종이 없어져도 틀린 자료가 아니다. 배포를 멈추지 않고 까닭만 남긴다
  if (!turn.length) return t.skip(b ? `${b.name}의 뒤바뀌는 걱정이 처음 열 수 있는 말이 아님` : `${D.to} 주까지의 자료에 걱정이 뒤바뀌는 품종이 없음`);
  assert.ok(turn.includes(first(b)));
});
test('한 답에 같은 말이 여러 번 나와도 한 번 센다', () => {
  const T = count([{ kind: 'dog', week: 'w', slug: 's', question: 'q', model: 'm', text: '푸들: 똑똑합니다\n푸들은 지능이 높습니다' }]);
  assert.equal(T.poodle.traits.smart.length, 1);
});
test('뭉치 넓이는 답 수를 따른다', () => {
  for (const b of D.breeds.filter((x) => x.traits.length)) { const l = layout(b.traits, b.kind === 'cat'); for (let i = 1; i < l.length; i += 1) assert.ok(l[i].r <= l[0].r + 0.01, `${b.name} ${l[i].say}`); }
});
test('주소에 실었다가 그대로 읽는다', () => {
  const s = tidy(poodle, { marks: { smart: 'no', alone: 'very' }, own: ['청소기를 무서워한다'], name: '콩이', fur: 'white' });
  assert.deepEqual(unpack(poodle, pack(poodle, s)), s);
});
test('주소로 들어온 꺾쇠와 모르는 말은 버린다', () => {
  const s = unpack(poodle, '#m=smart.n_none.y_lessshed.z&n=%3Cimg%20onerror%3D1%3E&o=%3Cscript%3Ea');
  assert.deepEqual(s.marks, { smart: 'no' });
  assert.ok(!/[<>]/.test(s.name + s.own.join('')));
  assert.ok(!/<img|<script/.test(headline(poodle, s, 'got') + notes(poodle, s, 'got') + petSvg(poodle, { marks: s.marks, own: s.own })));
});
test('주소로 들어온 따옴표가 그림의 속성을 깨지 않는다', () => assert.ok(!/aria-label="a" /.test(petSvg(poodle, { own: ['a" x="1'] }))));
test('고르지 않은 말을 주인의 말로 쓰지 않는다', () => {
  const h = notes(poodle, tidy(poodle, { marks: { smart: 'yes' } }), 'done');
  assert.ok(!h.includes('<li'));
  assert.ok(h.includes('맞거나 안 고른 말') && !h.includes('맞는 말</span><span><i class="k no"'));
});
test('인용마다 AI 이름과 질문이 붙는다', () => {
  for (const b of D.breeds) for (const t of b.traits) { if (!t.quotes.length) continue; const h = panel(D, b, tidy(b), t.id); assert.ok(h.includes(t.quotes[0].ai) && h.includes('/ko-kr/q/')); }
});
test('조사가 받침을 따른다', () => { assert.equal(josa('푸들', '은', '는'), '푸들은'); assert.equal(josa('콩이', '은', '는'), '콩이는'); });
test('하나씩 읽고 나눈 믹스견 답 수는 그 주까지 센 수와 같다', async () => {
  assert.equal((await until(D.mixed.to)).breeds.find((b) => b.id === 'mixed').answers, D.mixed.answers);
});
test('저장소의 주마다의 표를 더하면 화면 자료가 된다', async () => {
  const weeks = await Promise.all((await readdir('data/weeks')).map(async (f) => JSON.parse(await readFile(`data/weeks/${f}`, 'utf8'))));
  const { mixed, ...rest } = D;
  assert.ok(mixed);
  assert.deepEqual(merge(weeks), rest);
  for (const w of weeks) for (const b of Object.values(w.breeds)) for (const t of Object.values(b.traits)) assert.ok(t.quotes.length <= 3 && t.quotes.every((q) => q.sentence.length <= 74));
  const kept = weeks.flatMap((w) => Object.values(w.breeds).flatMap((b) => Object.values(b.traits).flatMap((t) => t.quotes))).length;
  assert.equal(kept, D.breeds.reduce((n, b) => n + new Set([...b.traits, ...b.worry, ...b.more].flatMap((t) => t.quotes.map((q) => `${t.id} ${q.week} ${q.ai} ${q.slug} ${q.sentence}`))).size, 0));
});
test('한 AI가 두 질문에 똑같은 문장으로 답해도 화면에 쓴 문장만 남긴다', async () => {
  // 쌓이는 자료에 기대지 않게 이 한 주만으로 잰다
  const w = JSON.parse(await readFile('data/weeks/2026-12-20.json', 'utf8'));
  for (const b of Object.values(w.breeds)) b.traits = {};
  const q = { ai: 'Claude', sentence: '정기적인 미용이 필요합니다.' };
  w.breeds.poodle.traits.brush = { n: { 'dog-breeds-apartment-living-ko': 1, 'dog-breeds-families-ko': 1 }, ais: ['Claude'], quotes: [{ ...q, slug: 'dog-breeds-apartment-living-ko' }, { ...q, slug: 'dog-breeds-families-ko' }] };
  trim([w], merge([w]));
  assert.equal(w.breeds.poodle.traits.brush.quotes.length, 1);
});
test('질문마다 갈린 수는 주마다의 표와 같고, 이미 물은 질문은 견주지 않는다', async () => {
  const m = (await until('2026-12-20')).breeds.find((b) => b.id === 'maltese').traits.find((t) => t.id === 'bark');
  assert.ok(m.split.hi.n / m.split.hi.of > m.split.lo.n / m.split.lo.of);
  for (const b of D.breeds) for (const t of b.traits) if (t.split) { assert.ok(t.split.hi.of >= 20 && t.split.lo.of >= 20 && t.split.hi.n + t.split.lo.n <= t.n, `${b.name} ${t.say}`); if (t.free) assert.ok(![t.split.hi, t.split.lo].some((x) => x.about === ABOUT[t.free]), `${b.name} ${t.say}`); }
});

test('모인 개들은 링크에 실렸다가 그대로 돌아오고, 갈라진 두 링크는 합쳐진다', async () => {
  const { packGang, readGang, merge, gangFact, gangName } = await import('../lib/gang.mjs');
  const [x, y] = D.breeds.filter((b) => b.kind === 'dog' && b.traits.length > 1);
  const t = x.traits[0];
  const dog = (key, b, name, marks) => ({ key, breed: b.id, marks, own: ['문 앞에서 잔다'], name });
  const a = { id: 'room1', dogs: [dog('aaaa', x, '가~나', { [t.id]: 'no' })] };
  const back = readGang(D, packGang(a));
  assert.deepEqual(back.dogs, [{ ...a.dogs[0], name: '가 나' }]);
  const left = { id: 'room1', dogs: [...back.dogs, dog('bbbb', y, '다', { [y.traits[0].id]: 'very' })] };
  const right = { id: 'room1', dogs: [...back.dogs, dog('cccc', x, '라', { [t.id]: 'no' })] };
  const all = merge(readGang(D, packGang(left)), readGang(D, packGang(right)));
  assert.deepEqual(all.dogs.map((d) => d.key), ['aaaa', 'bbbb', 'cccc']);
  assert.deepEqual(merge(left, right, ['bbbb']).dogs.map((d) => d.key), ['aaaa', 'cccc']);
  assert.ok(gangName(D, all).endsWith('친구들 모두 3마리'));
  assert.ok(gangFact(D, all).includes(`${t.of}개 중 ${t.n}개`) && gangFact(D, all).includes('둘 다 아니야'));
  assert.equal(readGang(D, '#g=<b>&d=x'), null);
  assert.equal(readGang(D, '#m=smart.n'), null);
});

test('화면에 있는 품종끼리도 문장 주인을 바꾸지 않는다', () => {
  const says = (text, id, kind = 'dog') => pairs(text).out.filter((x) => x[0] === id).flatMap((x) => traitsOf(x[1], kind).map((t) => t.id));
  const two = '1. 포메라니안\n특징: 활발하고 애교가 많습니다.\n2. 프렌치 불독\n특징: 조용하고 사교성이 좋으며 운동량이 적습니다.';
  assert.ok(!says(two, 'pomeranian').includes('lazy'));
  assert.ok(says(two, 'frenchie').includes('lazy'));
  assert.ok(!says('프렌치 불독: 짖음이 적고 에너지가 폭발적이지 않아 실내 생활에 적합합니다.', 'frenchie').includes('active'));
  assert.ok(!says('브리티시 숏헤어: 털 관리가 쉬움', 'british', 'cat').includes('brush'));
  assert.ok(!says('진돗개는 실외 배변을 고집할 수 있습니다.', 'jindo').includes('stubborn'));
});

test('처음 열리는 말은 건강 말이 아니다', () => {
  for (const b of D.breeds) if (b.traits.some((t) => !['joints', 'heart', 'breath'].includes(t.id))) assert.ok(!['joints', 'heart', 'breath'].includes(first(b)), b.name);
});

test('돌보기 쉽다는 말은 걱정으로 세지 않고, 쉽지 않다는 말은 센다', () => {
  const has = (s, id, kind) => ids(s, kind).includes(id);
  // 12월 27일 주에 실제로 나온 문장
  assert.ok(!has('체구가 작거나 활동량이 비교적 적고, 층간소음·짖음 관리가 수월한 견종이 대표적입니다.', 'bark'));
  assert.ok(!has('골든 리트리버와 성격이 비슷하지만 털이 짧아 빗질 등 피모 관리가 한결 수월합니다.', 'brush'));
  assert.ok(!has('똑똑하고 훈련도 잘 따르는 편이라 다자녀 가정이나 활기찬 집에 잘 맞습니다.', 'active', 'cat'));
  for (const s of ['짖음 관리가 쉬운 편', '짖음 관리가 쉽다', '짖음 관리가 수월하고 잘 짖지 않는 품종']) assert.ok(!has(s, 'bark'), s);
  for (const s of ['짖음 관리가 쉬운 편은 아니다', '짖음 관리가 쉬운 건 아닙니다', '짖음 관리가 쉽지 않다', '짖음 관리가 수월하지 않다', '짖음 관리가 쉽지만은 않아요', '짖음 관리가 필요합니다']) assert.ok(has(s, 'bark') && !has(s, 'quiet'), s);
  for (const s of ['빗질과 피모 관리가 쉽다', '빗질 같은 피모 관리가 쉬운 편', '털 관리가 쉬운 편']) assert.ok(!has(s, 'brush'), s);
  for (const s of ['피모 관리가 쉽지 않아 빗질이 필요', '털 관리가 쉽지 않다', '털 관리가 쉬운 편은 아닙니다', '빗질이 수월하지 않아요']) assert.ok(has(s, 'brush'), s);
  // 한 문장에 둘 다 있으면 빗질을 자주 하라는 말을 따른다
  assert.ok(has('피모 관리가 수월하고 빗질은 매일 해야 합니다', 'brush'));
  // 집을 말한 토막만 빼고 나머지는 그대로 센다
  assert.ok(has('활동량이 많아 활기찬 집에 잘 맞습니다', 'active'));
});
test('품종을 고르는 일반 조언은 바로 앞에 나온 품종의 말로 세지 않는다', () => {
  const says = (text, id) => pairs(text).out.filter((x) => x[0] === id).flatMap((x) => traitsOf(x[1], 'dog').map((t) => t.id));
  // 표가 끝난 뒤의 문단
  assert.deepEqual(says('| 비숑 프리제 | 보통 활동량 | 높은 부담 |\n털 관리는 훈련만큼 꾸준히 해야 해요. 매일 빗질할 시간이 있는지 보세요.', 'bichon'), []);
  // 고르는 방법을 말하다 품종 이름이 나온 줄의 다음 줄
  assert.deepEqual(says('- 운동과 자극: 산책뿐 아니라 놀이와 정신적 자극도 필요합니다. 특히 푸들은 놀이를 좋아해요.\n- 털 관리: 털 빠짐이 적어도 빗질은 필요해요.', 'poodle'), []);
  assert.deepEqual(says('### 시츄\n- 장점: 온순합니다\n털이 적게 빠지는 품종이라도 주기적인 빗질은 필수적입니다.', 'shihtzu'), ['mild']);
  // 품종 설명은 그대로 이어진다
  assert.deepEqual(says('- 특징: 봉제 인형처럼 생긴 비숑 프리제의 대표 모습입니다.\n- 관리: 매일 빗질을 해야 합니다.', 'bichon'), ['brush']);
});

test('같이 살 사람이나 다른 품종을 말한 토막은 그 품종의 말로 세지 않는다', () => {
  const of = (t, id, kind) => pairs(t).out.filter(([x]) => x === id).flatMap(([, s]) => traitsOf(s, kind).map((x) => x.id));
  assert.deepEqual(of('### 메인쿤\n- 튼튼해서 에너지가 넘치는 아이들과 함께 놀기에도 적합합니다.', 'mainecoon', 'cat'), []);
  assert.deepEqual(of('### 말티즈\n- 애교가 많습니다.\n- 빠삐용은 영리하고 활동량이 많습니다.', 'maltese', 'dog'), ['sweet']);
  assert.deepEqual(of('### 푸들\n- 활동량이 많아 활발한 가족에게 맞습니다.', 'poodle', 'dog'), ['active']);
  assert.deepEqual(of('활동량이 많은 집 | 코리안숏헤어 | 개체에 따라 활동성 다양 | 놀이와 공간 확보', 'koshort', 'cat'), []);
  assert.deepEqual(of('스탠더드 푸들: 활동량이 많은 가정에 적합하고 털 빠짐이 매우 적습니다.', 'poodle', 'dog'), ['lessshed']);
  // 인내심은 아이 이야기가 있을 때만 아이와 잘 지낸다로 센다
  assert.deepEqual(of('골든 리트리버: 성격이 온순하고 인내심이 강해 훈련하기 좋습니다.', 'retriever', 'dog').includes('kids'), false);
  assert.deepEqual(of('골든 리트리버: 온순해서 아이들과 잘 지냅니다.', 'retriever', 'dog').includes('kids'), true);
  // 생김새와 허리를 다른 말로 세지 않는다
  assert.deepEqual(of('### 푸들\n- 특징: 둥글고 친근한 외모를 가졌습니다.', 'poodle', 'dog'), []);
  assert.deepEqual(of('### 웰시코기\n- 허리 디스크에 주의해야 합니다.', 'corgi', 'dog'), ['back']);
});

test('새 주에 드물어진 말도 한 번 실었으면 남아서 예전 링크를 그대로 읽는다', async () => {
  const weeks = await Promise.all((await readdir('data/weeks')).sort().map(async (f) => JSON.parse(await readFile(`data/weeks/${f}`, 'utf8'))));
  // 이름은 나오지만 성격은 말하지 않는 답이 잔뜩 더해진 주
  const quiet = structuredClone(weeks.at(-1));
  quiet.week = '2027-01-31';
  for (const row of Object.values(quiet.breeds)) { row.traits = {}; for (const s of Object.keys(row.answers)) row.answers[s] *= 30; }
  const next = merge([...weeks, quiet]);
  for (const b of D.breeds) assert.deepEqual(next.breeds.find((x) => x.id === b.id).traits.map((t) => t.id), b.traits.map((t) => t.id), b.name);
  const b = next.breeds.find((x) => x.id === 'bichon');
  const last = b.traits.at(-1);
  assert.ok(last.n / last.of < 0.03);
  assert.deepEqual(unpack(b, `#m=${last.id}.n`).marks, { [last.id]: 'no' });
});

test('데려온 뒤의 답과 친구가 해 준 답을 주소에 싣고 그대로 읽는다', () => {
  const b = D.breeds.find((x) => x.id === 'bichon');
  const ids = ['joints', 'alone'];
  const s = { marks: { joints: 'later', alone: 'no' }, tell: { alone: '두 시간: 낮잠 & 간식' }, name: '두유', fur: 'cream' };
  const r = readHome(D, packHome(b, ids, s, '민지', { name: '구름', marks: { joints: 'very', alone: 'yes' }, tell: { joints: '두 살에 진단' } }));
  assert.deepEqual(r.s.marks, s.marks);
  assert.equal(r.s.tell.alone, s.tell.alone);
  assert.deepEqual([r.s.name, r.s.fur, r.who], ['두유', 'cream', '민지']);
  // 친구의 답은 고른 그대로 두고, 받는 화면에서 "네 답"이라 부르므로 이름은 싣지 않는다
  assert.deepEqual(r.from.marks, { joints: 'very', alone: 'yes' });
  assert.ok(readList(D, r.b, r.s, r.from).includes('네 답: <b>완전 맞아</b>'));
  assert.equal(r.from.name, '');
  const html = readList(D, r.b, r.s, r.from);
  assert.ok(html.indexOf('네 답') < html.indexOf('두유'));
  // AI가 하지 않은 말을 AI의 말로 적지 않는다
  assert.ok(html.includes('&#34;관절 주의&#34;') || html.includes('"관절 주의"'));
});

test('답하지 않은 말은 받는 화면에 나오지 않고, 적는 화면에서는 벌써 그런 것처럼 적지 않는다', () => {
  const b = D.breeds.find((x) => x.id === 'bichon');
  const r = readHome(D, '#b=bichon&q=joints.alone&m=alone.y&fm=joints.y_alone.y');
  assert.deepEqual(r.b.traits.map((t) => t.id), ['alone']);
  assert.ok(!readList(D, r.b, r.s, r.from).includes('병원'));
  assert.ok(!homePet(r.b, r.s).includes('병원'));
  assert.ok(!homePet(homeView(b, ['joints', 'alone']), { marks: { alone: 'yes' } }).includes('병원'));
});

test('아직 몰라는 데려온 뒤에만 받고, 모르는 값은 버린다', () => {
  const b = D.breeds.find((x) => x.id === 'bichon');
  assert.deepEqual(tidy(askView(b, ['joints']), { marks: { joints: 'later' } }).marks, {});
  assert.equal(readHome(D, '#b=<img>&q=joints&m=joints.y'), null);
  assert.equal(readHome(D, '#b=bichon&q=joints&m=joints.constructor').s, null);
  assert.equal(readHome(D, '#b=bichon&q=nope&m=nope.y').s, null);
  assert.ok(!readList(D, ...Object.values((({ b: v, s, from }) => ({ v, s, from }))(readHome(D, '#b=bichon&q=joints&m=joints.y&n=<b>x&t=joints:<script>')))).includes('<script'));
});

test('첫 페이지의 HTML에 모든 품종과 모든 질문으로 가는 링크가 있고, 품종 페이지에도 모든 품종의 링크가 있다', () => {
  const o = { site: 'https://a.b', css: '', version: 'v' };
  const at = html(D, D.breeds[0], { ...o, base: './', home: true });
  for (const b of D.breeds) assert.ok(at.includes(`<a href="./${b.id}/"`), b.name);
  for (const a of D.asks) assert.ok(at.includes(`<a href="./q/${a.slug}/">`), a.text);
  const cat = html(D, D.breeds.at(-1), { ...o, base: '../' });
  for (const b of D.breeds) assert.ok(cat.includes(`<a href="../${b.id}/"`), b.name);
});

test('README가 가리키는 줄에 그 일을 하는 코드가 있고, docs의 주소 목록에 품종과 질문이 빠짐없이 있다', async () => {
  const readme = await readFile('README.md', 'utf8');
  const list = await readFile('docs/addresses.md', 'utf8');
  const want = { 'web/app.js': /slow|notice\(|torn/, 'web/together.js': /slow/, 'web/home.js': /slow/, 'lib/page.mjs': /하나도|말해 준 게 없어서/, 'scripts/update.mjs': /short/, 'lib/genrank.mjs': /retry-after/ };
  const at = [...readme.matchAll(/\]\(([\w./]+)#L(\d+)(?:-L(\d+))?\)/g)];
  assert.ok(at.length >= 6);
  for (const [, f, a, b] of at) assert.match((await readFile(f, 'utf8')).split('\n').slice(a - 1, b ?? a).join('\n'), want[f], `${f} ${a}`);
  for (const p of [...D.breeds.map((x) => `/${x.id}/`), ...D.asks.map((x) => `/q/${x.slug}/`)]) assert.ok(list.includes(`not-my-dog${p})`), p);
});

test('깎은 말을 새 답이 또 했을 때만 털이 다시 자란다', () => {
  const b = { name: '푸들', answers: 100, traits: [{ id: 'a', say: '똑똑하다', n: 50 }, { id: 'b', say: '온순하다', n: 20 }, { id: 'c', say: '짖음 주의', n: 9 }, { id: 'd', say: '활발하다', n: 40 }, { id: 'e', say: '털이 덜 빠진다', n: 33, counted: 84 }] };
  const seen = { to: '2026-12-13', answers: 80, n: { a: 40, b: 20, c: 8, d: 30, e: 30 }, of: { e: 68 } };
  const all = { a: 'no', b: 'no', c: 'no', d: 'very', e: 'no' };
  const g = grownBack({ to: '2026-12-20' }, b, seen, all);
  // 질문에 이미 들어 있던 말(e)은 그 질문의 답을 뺀 16개가 분모다
  assert.deepEqual(g, { a: { d: 10, of: 20 }, c: { d: 1, of: 20 }, e: { d: 3, of: 16 } });
  assert.deepEqual(grownBack({ to: '2026-12-13' }, b, seen, all), {});
  assert.deepEqual(grownBack({ to: '2026-12-20' }, b, null, all), {});
  // 앞서 본 수나 분모를 모르면 자라지 않는다
  assert.deepEqual(grownBack({ to: '2026-12-20' }, b, { ...seen, n: {} }, all), {});
  assert.deepEqual(Object.keys(grownBack({ to: '2026-12-20' }, b, { ...seen, of: undefined }, all)), ['a', 'c']);
  assert.match(grownNote({ to: '2026-12-20' }, b, { a: g.a, c: g.c }), /새 푸들 답 20개 중 <b>10개<\/b>가 또 "똑똑하다"고 했어\. 털 2군데가/);
  assert.match(grownNote({ to: '2026-12-20' }, b, { e: g.e }), /답 16개 중 <b>3개<\/b>가 또 "털이 덜 빠진다"고 했어\.<\/p>/);
  assert.match(grownNote({ to: '2026-12-20' }, b, { c: g.c }), /또 "짖음 주의"라고/);
});

test('질문에 이미 들어 있던 말은 그 질문의 답을 뺀 수를 따로 싣는다', async () => {
  const last = JSON.parse(await readFile(new URL(`../data/weeks/${D.to}.json`, import.meta.url), 'utf8'));
  const free = D.breeds.flatMap((b) => b.traits.filter((t) => t.free).map((t) => ({ b, t })));
  assert.ok(free.length > 0);
  for (const { b, t } of free) assert.ok(t.counted < b.answers && t.counted >= t.n && t.counted >= b.answers - D.weeks * 8, `${b.name} ${t.say}`);
  for (const b of D.breeds) for (const t of b.traits) assert.equal(t.counted === undefined, t.free === undefined);
  assert.ok(last.breeds.poodle.answers['dogs-best-general'] > 0);
});

test('다음 답은 일요일에 재고 월요일에 화면에 오른다. 자동 갱신이 그날 돌고, 지난 날은 적지 않는다', async () => {
  const yml = await readFile(new URL('../.github/workflows/site.yml', import.meta.url), 'utf8');
  const [, from, to] = yml.match(/cron: '\d+ \d+ \* \* (\d)-(\d)'/).map(Number);
  assert.equal(new Date(D.to).getUTCDay(), 0);
  assert.equal(new Date(nextDay(D)).getUTCDay(), 1);
  assert.ok(from <= 1 && to >= 1);
  assert.equal(nextDay({ to: '2026-12-20' }), '2026-12-28');
  assert.match(nextLine({ to: '2026-12-20' }, D.breeds[0], './', '2026-12-28'), /12월 28일 월요일/);
  assert.equal(nextLine({ to: '2026-12-20' }, D.breeds[0], './', '2026-12-29'), '');
});
