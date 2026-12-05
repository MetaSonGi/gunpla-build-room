import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createKit, buildSteps, runnerLetters, kitProgress, toggleTask, setStepDone, nextIncomplete, isComplete,
  addSession, streakDays, formatDuration, formatClock, safeUrl, estimateRemainingMs, validateImport,
} from '../js/logic.js';

test('등급별 단계 템플릿: 상위 등급은 내부 프레임 단계가 추가된다', () => {
  assert.equal(buildSteps('HG').length, 9);
  assert.equal(buildSteps('MG')[1].title, '내부 프레임');
  assert.equal(buildSteps('MG').length, 10);
  assert.ok(!buildSteps('SD').some((s) => s.title === '씰·데칼'));
});

test('러너 문자는 A~Z 다음 AA, AB로 이어진다', () => {
  assert.deepEqual(runnerLetters(3), ['A', 'B', 'C']);
  assert.equal(runnerLetters(28)[26], 'AA');
  assert.equal(runnerLetters(28)[27], 'AB');
  assert.deepEqual(runnerLetters('abc'), []);
  assert.equal(runnerLetters(999).length, 60);
});

test('진행률·단계 완료·다음 미완료 단계', () => {
  const k = createKit({ name: '테스트', grade: 'HG' });
  assert.equal(kitProgress(k), 0);
  setStepDone(k, 0);
  assert.ok(kitProgress(k) > 0 && kitProgress(k) < 1);
  assert.equal(nextIncomplete(k, 0), 1);
  const t = k.steps[1].tasks[0];
  toggleTask(k, 1, t.id);
  assert.equal(t.done, true);
  k.steps.forEach((_, i) => setStepDone(k, i));
  assert.equal(isComplete(k), true);
  assert.equal(nextIncomplete(k, 0), -1);
  assert.equal(kitProgress(k), 1);
  assert.equal(estimateRemainingMs(k), 0);
});

test('잘못된 입력은 안전한 기본값으로', () => {
  const k = createKit({ name: '  ', grade: 'XX', manualUrl: 'javascript:alert(1)' });
  assert.equal(k.name, '이름 없는 키트');
  assert.equal(k.grade, 'HG');
  assert.equal(k.manualUrl, '');
  assert.equal(safeUrl('https://manual.bandai-hobby.net/'), 'https://manual.bandai-hobby.net/');
});

test('작업 세션 기록과 연속 작업일', () => {
  const DAY = 86400000;
  const now = new Date(2026, 11, 5, 15, 0).getTime();
  const k = createKit({ name: 'a' });
  addSession(k, now - 2 * DAY, now - 2 * DAY + 3600000);
  addSession(k, now - DAY, now - DAY + 1800000);
  addSession(k, now - 500, now); // 1초 미만은 버린다
  assert.equal(k.sessions.length, 2);
  assert.equal(k.totalMs, 5400000);
  assert.equal(streakDays([k], now), 2); // 오늘은 아직이지만 어제까지 2일 연속
  addSession(k, now - 3600000, now);
  assert.equal(streakDays([k], now), 3);
});

test('시간 표시', () => {
  assert.equal(formatDuration(0), '0분');
  assert.equal(formatDuration(90 * 60000), '1시간 30분');
  assert.equal(formatDuration(120 * 60000), '2시간');
  assert.equal(formatClock(3723000), '01:02:03');
});

test('백업 불러오기 검증', () => {
  assert.throws(() => validateImport({}), /형식/);
  const k = createKit({ name: 'b' });
  k.steps[0].photos = ['ph_1'];
  const out = validateImport({ kits: [JSON.parse(JSON.stringify(k))] });
  assert.deepEqual(out.kits[0].steps[0].photos, []);
});

test('단계 부위(part)와 가이드, 예전 데이터 호환', async () => {
  const { partOf, normalizeStep, PART_GUIDE } = await import('../js/logic.js');
  const k = createKit({ name: 'c', grade: 'MG' });
  assert.deepEqual(k.steps.map((s) => s.part), ['all', 'frame', 'head', 'body', 'arms', 'legs', 'backpack', 'weapon', 'decal', 'finish']);
  k.steps.forEach((s) => assert.ok(PART_GUIDE[s.part]?.length >= 2));
  const old = { title: '헤드', tasks: [], photos: ['x'] }; // part/manualPhotos 없는 예전 데이터
  normalizeStep(old);
  assert.equal(old.part, 'head');
  assert.deepEqual(old.manualPhotos, []);
  assert.deepEqual(old.photos, ['x']);
  assert.equal(partOf({ title: '내가 만든 단계' }), 'all');
});
