// 순수 로직 모듈 — DOM/저장소에 의존하지 않아 node로 테스트할 수 있다.

export const GRADES = {
  EG:   { label: 'EG',   name: 'Entry Grade',     scale: '1/144', hours: 1.5, difficulty: 1, color: '#6ee7b7' },
  SD:   { label: 'SD',   name: 'Super Deformed',  scale: 'Non',   hours: 2,   difficulty: 1, color: '#fde68a' },
  HG:   { label: 'HG',   name: 'High Grade',      scale: '1/144', hours: 4,   difficulty: 2, color: '#7dd3fc' },
  '30MM': { label: '30MM', name: '30 Minutes Missions', scale: '1/144', hours: 3, difficulty: 2, color: '#c4b5fd' },
  RG:   { label: 'RG',   name: 'Real Grade',      scale: '1/144', hours: 10,  difficulty: 4, color: '#fca5a5' },
  MG:   { label: 'MG',   name: 'Master Grade',    scale: '1/100', hours: 15,  difficulty: 3, color: '#fdba74' },
  PG:   { label: 'PG',   name: 'Perfect Grade',   scale: '1/60',  hours: 40,  difficulty: 5, color: '#f0abfc' },
};

const CUT = '부품 2단 컷 (러너에서 여유 있게 → 게이트 정리)';

const BASE_STEPS = [
  ['출격 준비', ['러너 개수·누락 확인', '공구 세팅 (니퍼·디자인나이프·사포)', '설명서 주의사항 훑어보기'], 'all'],
  ['헤드', [CUT, '게이트 자국 정리', '조립 후 맞물림 확인'], 'head'],
  ['몸통', [CUT, '게이트 자국 정리', '조립 후 맞물림 확인'], 'body'],
  ['팔 (좌·우)', ['왼팔 조립', '오른팔 조립', '관절 가동 확인'], 'arms'],
  ['다리 (좌·우)', ['왼다리 조립', '오른다리 조립', '관절 가동 확인'], 'legs'],
  ['백팩·부속', [CUT, '조립 및 장착'], 'backpack'],
  ['무장', [CUT, '조립', '손 파츠 장착 확인'], 'weapon'],
  ['씰·데칼', ['씰/데칼 부착', '들뜬 부분 눌러 주기'], 'decal'],
  ['마감·포징', ['먹선 넣기 (선택)', '전체 가동 점검', '포즈 잡고 사진 찍기'], 'finish'],
];

const FRAME_STEP = ['내부 프레임', [CUT, '프레임 조립', '가동 범위 확인'], 'frame'];

// 단계 제목으로 부위를 추정 (예전 데이터 호환용)
export function partOf(step) {
  if (step.part) return step.part;
  const found = [...BASE_STEPS, FRAME_STEP].find(([t]) => t === step.title);
  return found ? found[2] : 'all';
}

// 부위별 한국어 조립 가이드 (오리지널 작성)
export const PART_GUIDE = {
  all: ['설명서 첫 장의 기호 표(접착 금지·좌우 구분·씰 번호)를 먼저 익혀 두면 이후 단계가 빨라져요.', '러너 알파벳과 개수를 상자 그림과 맞춰 보고, 부족하면 조립 전에 확인하세요.'],
  frame: ['프레임은 외장 부품의 기준이에요. 관절이 끝까지 꽂혔는지 손끝으로 눌러 확인하세요.', '좌우 대칭 부품은 L/R 표시를 꼭 확인하고, 한 쪽씩 따로 트레이에 모아 두세요.'],
  head: ['얇고 뾰족한 머리 장식 부품은 백화가 잘 생겨요. 니퍼를 부품에서 멀리 두고 2단 컷!', '눈·센서 씰은 핀셋으로 위치를 맞춘 뒤 면봉으로 눌러 붙이면 깔끔해요.'],
  body: ['가슴·허리 연결부는 가동 범위를 좌우하는 곳이라 방향(앞/뒤) 표시를 꼭 확인하세요.', '내부에 끼우는 폴리캡·관절은 외장을 덮기 전에 넣었는지 한 번 더 확인!'],
  arms: ['팔은 좌우를 번갈아 같은 순서로 조립하면 실수와 피로가 줄어요.', '어깨 관절은 몸통에 끼울 때 힘을 많이 받아요. 끝까지 들어갔는지 소리로 확인하세요.'],
  legs: ['발목·무릎 관절은 자세 안정에 중요해요. 조립 후 세워서 흔들림을 확인하세요.', '다리 외장은 큰 부품이 많아 게이트 자국이 눈에 잘 띄어요. 사포로 마무리 추천.'],
  backpack: ['백팩 연결 핀이 짧은 키트가 많아요. 몸통에 끼운 뒤 무게 중심을 확인하세요.', '노즐·추진기 같은 작은 부품은 분실 주의. 트레이에 따로 두세요.'],
  weapon: ['긴 무장 부품은 휘어 보이면 손으로 살짝 펴 주세요. 무리한 힘은 금물.', '손 파츠와 무장 손잡이는 처음엔 빡빡할 수 있어요. 손을 먼저 팔에서 빼고 끼우면 쉬워요.'],
  decal: ['씰은 끝을 핀셋으로 잡고 한쪽부터 붙이면 기포가 덜 생겨요.', '습식 데칼은 미지근한 물에 10~20초, 위치를 맞춘 뒤 면봉으로 물기를 빼 주세요.'],
  finish: ['먹선 펜은 패널 라인 위를 가볍게 따라가고, 넘친 부분은 지우개로 정리하세요.', '마지막으로 모든 관절을 한 번씩 움직여 빠진 부품이 없는지 점검하세요.'],
};

export const MANUAL_SITE = 'https://manual.bandai-hobby.net/';

let seq = 0;
export function uid(prefix = 'id') {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${seq}`;
}

export function buildSteps(grade) {
  const steps = BASE_STEPS.map(([t, tasks, part]) => [t, [...tasks], part]);
  if (['RG', 'MG', 'PG'].includes(grade)) steps.splice(1, 0, FRAME_STEP);
  if (grade === 'SD' || grade === 'EG') {
    // 씰·데칼/먹선 부담이 적은 등급은 단계를 줄인다
    const i = steps.findIndex(([t]) => t === '씰·데칼');
    if (i >= 0) steps.splice(i, 1);
  }
  return steps.map(([title, tasks, part]) => ({
    id: uid('st'),
    title,
    part,
    page: '',
    note: '',
    photos: [],
    manualPhotos: [],
    tasks: tasks.map((text) => ({ id: uid('tk'), text, done: false })),
  }));
}

export function runnerLetters(count) {
  const n = Math.max(0, Math.min(60, Math.floor(Number(count) || 0)));
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));
  }
  return out;
}

export function createKit({ name, grade = 'HG', series = '', manualUrl = '', runners = 0, now = Date.now() } = {}) {
  const g = GRADES[grade] ? grade : 'HG';
  const title = String(name || '').trim() || '이름 없는 키트';
  return {
    id: uid('kit'),
    name: title,
    grade: g,
    series: String(series || '').trim(),
    manualUrl: safeUrl(manualUrl),
    runners: runnerLetters(runners).map((letter) => ({ letter, used: false })),
    steps: buildSteps(g),
    current: 0,
    totalMs: 0,
    sessions: [],
    createdAt: now,
    completedAt: null,
    rating: 0,
  };
}

export function safeUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

export function stepDone(step) {
  return step.tasks.length > 0 && step.tasks.every((t) => t.done);
}

export function kitProgress(kit) {
  const all = kit.steps.flatMap((s) => s.tasks);
  if (!all.length) return 0;
  return all.filter((t) => t.done).length / all.length;
}

export function toggleTask(kit, stepIndex, taskId) {
  const task = kit.steps[stepIndex]?.tasks.find((t) => t.id === taskId);
  if (task) task.done = !task.done;
  return kit;
}

export function setStepDone(kit, stepIndex, done = true) {
  const step = kit.steps[stepIndex];
  if (step) step.tasks.forEach((t) => { t.done = done; });
  return kit;
}

export function nextIncomplete(kit, from = 0) {
  const n = kit.steps.length;
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n;
    if (!stepDone(kit.steps[i])) return i;
  }
  return -1;
}

export function isComplete(kit) {
  return kit.steps.length > 0 && kit.steps.every(stepDone);
}

export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addSession(kit, startTs, endTs) {
  const ms = Math.max(0, endTs - startTs);
  if (ms < 1000) return kit;
  kit.sessions.push({ start: startTs, ms });
  kit.totalMs += ms;
  return kit;
}

export function streakDays(kits, now = Date.now()) {
  const days = new Set(kits.flatMap((k) => k.sessions.map((s) => dayKey(s.start))));
  const DAY = 86400000;
  let cursor = now;
  if (!days.has(dayKey(cursor))) cursor -= DAY; // 오늘 아직 안 했으면 어제부터 센다
  let n = 0;
  while (days.has(dayKey(cursor))) { n += 1; cursor -= DAY; }
  return n;
}

export function formatDuration(ms) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}

export function formatClock(ms) {
  const s = Math.floor(ms / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function estimateRemainingMs(kit) {
  const est = (GRADES[kit.grade]?.hours ?? 4) * 3600000;
  const p = kitProgress(kit);
  if (p >= 1) return 0;
  // 실제 작업 기록이 충분하면 실측 속도로, 아니면 등급 평균으로 예상한다
  if (p >= 0.15 && kit.totalMs > 0) return Math.round((kit.totalMs / p) * (1 - p));
  return Math.round(est * (1 - p));
}

export function summary(kits, now = Date.now()) {
  return {
    building: kits.filter((k) => !k.completedAt).length,
    completed: kits.filter((k) => k.completedAt).length,
    totalMs: kits.reduce((a, k) => a + k.totalMs, 0),
    streak: streakDays(kits, now),
  };
}

export function normalizeStep(s, dropPhotos = false) {
  s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
  s.note = String(s.note || '');
  s.page = String(s.page || '').slice(0, 20);
  s.part = partOf(s);
  s.photos = dropPhotos || !Array.isArray(s.photos) ? [] : s.photos;
  s.manualPhotos = dropPhotos || !Array.isArray(s.manualPhotos) ? [] : s.manualPhotos;
  return s;
}

export function validateImport(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.kits)) throw new Error('형식이 올바르지 않은 백업 파일입니다.');
  for (const k of data.kits) {
    if (typeof k.id !== 'string' || typeof k.name !== 'string' || !Array.isArray(k.steps)) throw new Error('키트 데이터가 손상되었습니다.');
    if (!GRADES[k.grade]) k.grade = 'HG';
    k.manualUrl = safeUrl(k.manualUrl);
    k.sessions = Array.isArray(k.sessions) ? k.sessions : [];
    k.runners = Array.isArray(k.runners) ? k.runners : [];
    k.totalMs = Number(k.totalMs) || 0;
    k.current = Math.min(Math.max(0, Number(k.current) || 0), Math.max(0, k.steps.length - 1));
    k.steps.forEach((s) => normalizeStep(s, true));
  }
  return data;
}
