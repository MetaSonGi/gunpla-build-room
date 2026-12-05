import {
  GRADES, createKit, kitProgress, toggleTask, setStepDone, stepDone, nextIncomplete, isComplete,
  addSession, summary, formatDuration, formatClock, estimateRemainingMs, uid, partOf, PART_GUIDE, MANUAL_SITE,
} from './logic.js';
import { loadState, saveState, exportState, importFile, resizeImage, putPhoto, deletePhoto, photoURL } from './store.js';

const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');
const dlg = $('#dlg');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let state = loadState();
let view = { name: 'hangar', kitId: null };
let wakeLock = null;
let guideTab = 'map';

const PART_LABEL = { all: 'FULL BODY', frame: 'INNER FRAME', head: 'HEAD', body: 'BODY', arms: 'ARMS', legs: 'LEGS', backpack: 'BACKPACK', weapon: 'WEAPON', decal: 'MARKINGS', finish: 'FULL BODY' };

// 오리지널 범용 인간형 메카 도면 — 특정 기체가 아닌 단순 블록 형태
function blueprint(part) {
  const on = (p) => (part === 'all' || part === 'finish' || part === p ? 'hl' : '');
  return `<svg class="bp" viewBox="0 0 220 300" role="img" aria-label="현재 조립 부위: ${PART_LABEL[part]}">
    <g class="bp-part ${on('backpack')}"><path d="M90 54 72 22l8-3 18 33zM130 54l18-32-8-3-18 33z"/><rect x="94" y="58" width="32" height="44" rx="4" stroke-dasharray="4 3"/></g>
    <g class="bp-part ${on('legs')}">
      <rect x="84" y="134" width="22" height="50" rx="4"/><rect x="80" y="186" width="28" height="62" rx="5"/><path d="M74 250h38l-4 14H76z"/>
      <rect x="114" y="134" width="22" height="50" rx="4"/><rect x="112" y="186" width="28" height="62" rx="5"/><path d="M108 250h38l-2 14h-32z"/>
      <path d="M86 205h20M114 205h20"/>
    </g>
    <g class="bp-part ${on('body')}"><path d="M80 50h60l6 50-14 30H88l-14-30z"/><path d="M92 62h36l-4 18h-28zM96 112h28"/><path d="M84 126h52l-6 12H90z"/></g>
    <g class="bp-part ${on('head')}"><rect x="96" y="18" width="28" height="28" rx="7"/><rect x="101" y="28" width="18" height="6" rx="2"/><path d="M110 18V8"/></g>
    <g class="bp-part ${on('arms')}">
      <rect x="50" y="50" width="28" height="26" rx="6"/><rect x="56" y="78" width="18" height="34" rx="4"/><rect x="53" y="114" width="23" height="38" rx="5"/><rect x="57" y="154" width="15" height="13" rx="3"/>
      <rect x="142" y="50" width="28" height="26" rx="6"/><rect x="146" y="78" width="18" height="34" rx="4"/><rect x="144" y="114" width="23" height="38" rx="5"/><rect x="148" y="154" width="15" height="13" rx="3"/>
    </g>
    <g class="bp-part ${on('weapon')}"><rect x="176" y="118" width="12" height="62" rx="2"/><rect x="179" y="96" width="5" height="22"/><path d="M176 150h-8v10h8M188 132h8v14h-8"/></g>
    <g class="bp-frame ${part === 'frame' ? 'hl' : ''}">
      <path d="M110 40v92M66 64h88M65 76v84M155 76v84M95 134v116M125 134v116"/>
      <circle cx="66" cy="64" r="4"/><circle cx="154" cy="64" r="4"/><circle cx="65" cy="113" r="4"/><circle cx="155" cy="113" r="4"/><circle cx="95" cy="186" r="4"/><circle cx="125" cy="186" r="4"/><circle cx="110" cy="130" r="5"/>
    </g>
    <g class="bp-mark ${part === 'decal' ? 'hl' : ''}"><rect x="98" y="66" width="10" height="5"/><rect x="88" y="212" width="12" height="4"/><rect x="120" y="212" width="12" height="4"/><rect x="58" y="124" width="10" height="4"/></g>
    <text x="8" y="292" class="bp-label">${PART_LABEL[part]}</text><text x="212" y="292" text-anchor="end" class="bp-label dim">SCHEMATIC · NOT TO SCALE</text>
  </svg>`;
}

const TOOLS = [
  ['nipper', '니퍼', '얇은 날 니퍼면 백화가 확 줄어요'],
  ['knife', '디자인 나이프', '게이트 자국을 얇게 깎아낼 때'],
  ['sand', '사포 / 스펀지 사포', '400 → 800 → 1000번 순서'],
  ['tweezer', '핀셋', '작은 씰·데칼 붙일 때 필수'],
  ['marker', '먹선 펜', '패널라인을 살리면 디테일이 확 살아나요'],
  ['mat', '커팅 매트', '책상 보호 + 부품 분실 방지'],
  ['tray', '부품 트레이', '단계별로 컷한 부품을 모아두기'],
  ['light', '스탠드 조명', '어두운 색 부품 게이트 확인용'],
];

const TIPS = [
  ['2단 컷', '러너에서 1~2mm 여유를 두고 먼저 자르고, 두 번째 컷으로 게이트를 바짝 정리하면 하얗게 뜨는 백화가 줄어요.'],
  ['좌·우 동시 조립', '팔·다리는 좌우를 번갈아 조립하면 마지막에 한쪽만 남는 "반쪽 피로"를 피할 수 있어요.'],
  ['씰은 핀셋 끝으로', '씰을 핀셋으로 들어 위치를 맞춘 뒤 면봉으로 눌러 주면 들뜸 없이 붙어요.'],
  ['먹선은 마지막에', '먹선이 삐져나오면 지우개나 면봉에 라이터 기름을 살짝 묻혀 닦아내세요.'],
  ['러너 정리', '다 쓴 러너는 바로 치워야 남은 부품 찾기가 빨라져요. 이 앱의 러너 트래커에 체크해 두세요.'],
];

// ---------- 공통 ----------
function persist() {
  if (!saveState(state)) toast('저장 공간이 부족해요. 백업 후 오래된 키트를 정리해 주세요.');
}
function kitById(id) { return state.kits.find((k) => k.id === id); }
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}
function difficultyDots(n) {
  return `<span class="dots" aria-label="난이도 ${n}/5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
}
function gradeBadge(g) {
  const info = GRADES[g];
  return `<span class="grade" style="--g:${info.color}">${esc(info.label)}</span>`;
}
function ring(p, size = 64) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/>
  </svg><span class="ring-num">${Math.round(p * 100)}<small>%</small></span>`;
}
function coverPhotoId(kit) {
  for (let i = kit.steps.length - 1; i >= 0; i--) {
    const ph = kit.steps[i].photos;
    if (ph.length) return ph[ph.length - 1];
  }
  return null;
}
async function hydratePhotos(root = app) {
  for (const img of root.querySelectorAll('img[data-photo]')) {
    const url = await photoURL(img.dataset.photo);
    if (url) { img.src = url; img.closest('.cover')?.classList.add('has-photo'); }
  }
}
function setActiveTab() {
  document.querySelectorAll('.tabs button').forEach((b) => {
    const on = b.dataset.view === view.name || (view.name === 'build' && b.dataset.view === 'hangar');
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

// ---------- 라우팅 (일반 쿼리스트링 — 링크 공유 가능) ----------
function go(name, kitId = null, push = true) {
  view = { name, kitId };
  if (push) {
    const q = name === 'hangar' ? location.pathname : `?view=${name}${kitId ? `&kit=${kitId}` : ''}`;
    history.pushState(view, '', q);
  }
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
window.addEventListener('popstate', () => { readURL(); render(); });
function readURL() {
  const p = new URLSearchParams(location.search);
  const name = p.get('view') || 'hangar';
  const kitId = p.get('kit');
  view = (name === 'build' && kitById(kitId)) ? { name, kitId } : { name: ['showcase', 'tools'].includes(name) ? name : 'hangar', kitId: null };
}

function render() {
  setActiveTab();
  if (view.name === 'build') renderBuild();
  else if (view.name === 'showcase') renderShowcase();
  else if (view.name === 'tools') renderTools();
  else renderHangar();
  renderLiveTimer();
  hydratePhotos();
  $('.rail-step.current')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---------- 격납고 ----------
function kitCard(k, i) {
  const p = kitProgress(k);
  const step = k.steps[k.current];
  const photo = coverPhotoId(k);
  return `<article class="kit-card hud" style="--g:${GRADES[k.grade].color}">
    <div class="cover">${photo ? `<img data-photo="${esc(photo)}" alt="">` : ''}<span class="bay">BAY-${String(i + 1).padStart(2, '0')}</span></div>
    <div class="kit-body">
      <div class="kit-head">${gradeBadge(k.grade)}<h3>${esc(k.name)}</h3></div>
      ${k.series ? `<p class="muted small">${esc(k.series)}</p>` : ''}
      <div class="kit-meta">
        <div class="ring-wrap">${ring(p)}</div>
        <dl>
          <div><dt>현재 단계</dt><dd>${esc(step?.title ?? '-')}</dd></div>
          <div><dt>작업 시간</dt><dd>${formatDuration(k.totalMs)}</dd></div>
          <div><dt>남은 예상</dt><dd>약 ${formatDuration(estimateRemainingMs(k))}</dd></div>
        </dl>
      </div>
      <div class="kit-actions">
        <button class="btn btn-primary" data-action="open" data-kit="${k.id}">이어서 조립 →</button>
        <button class="btn btn-ghost icon" data-action="delete-kit" data-kit="${k.id}" aria-label="${esc(k.name)} 삭제">✕</button>
      </div>
    </div>
  </article>`;
}

function renderHangar() {
  const building = state.kits.filter((k) => !k.completedAt);
  const s = summary(state.kits);
  const focus = state.active ? kitById(state.active.kitId) : building[0];
  app.innerHTML = `
  <section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">MOBILE SUIT BUILD LOG</p>
      <h1>${building.length ? '오늘도 한 단계,<br>출격 준비 완료.' : '첫 기체를<br>격납고에 들여 볼까요?'}</h1>
      <p class="lead">러너 체크부터 완성 사진까지. 조립하는 시간 자체가 기록이 됩니다.</p>
      <div class="hero-cta">
        ${focus && !focus.completedAt ? `<button class="btn btn-primary btn-lg" data-action="open" data-kit="${focus.id}">${esc(focus.name)} 이어서 조립</button>` : `<button class="btn btn-primary btn-lg" data-action="new-kit">＋ 첫 키트 입고하기</button>`}
        ${state.kits.length ? '' : '<button class="btn btn-ghost btn-lg" data-action="demo">샘플 키트로 둘러보기</button>'}
      </div>
    </div>
    ${runnerArt()}
  </section>

  <section class="stats" aria-label="조립 현황">
    <div class="stat hud"><span class="stat-label">조립 중</span><b>${s.building}</b><small>기</small></div>
    <div class="stat hud"><span class="stat-label">완성</span><b>${s.completed}</b><small>기</small></div>
    <div class="stat hud"><span class="stat-label">누적 작업</span><b class="mono">${formatDuration(s.totalMs)}</b></div>
    <div class="stat hud accent"><span class="stat-label">연속 출격</span><b>${s.streak}</b><small>일</small></div>
  </section>

  <section class="section">
    <div class="section-head"><h2>격납고 <span class="count">${building.length}</span></h2><span class="stripe" aria-hidden="true"></span></div>
    ${building.length ? `<div class="kit-grid">${building.map(kitCard).join('')}</div>`
      : `<div class="empty hud"><p>격납고가 비어 있어요.</p><p class="muted">키트 이름과 등급만 넣으면 등급에 맞는 조립 단계가 자동으로 만들어져요.</p><button class="btn btn-primary" data-action="new-kit">＋ 키트 입고</button></div>`}
  </section>`;
}

function runnerArt() {
  // 오리지널 러너(프레임) 일러스트 — 특정 기체가 아닌 범용 부품 형태
  return `<svg class="runner-art" viewBox="0 0 360 260" aria-hidden="true">
    <defs><linearGradient id="pl" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e9eef7"/><stop offset="1" stop-color="#aab6c9"/></linearGradient></defs>
    <rect x="10" y="10" width="340" height="240" rx="14" fill="none" stroke="url(#pl)" stroke-width="8"/>
    <path d="M10 95H350M10 175H350M120 10V250M240 10V250" stroke="url(#pl)" stroke-width="5"/>
    <g class="parts">
      <path d="M40 30h50l12 20-12 20H40l-12-20z" fill="#3d7bff"/>
      <path d="M150 28h60v40h-60z" fill="#f4f6fb"/><path d="M160 38h40v20h-40z" fill="#3d7bff" opacity=".35"/>
      <path d="M270 30l40 10v30l-40 10z" fill="#ff4d3d"/>
      <circle cx="65" cy="135" r="22" fill="#f4f6fb"/><circle cx="65" cy="135" r="9" fill="#9aa8bd"/>
      <path d="M140 115h80l-10 40h-60z" fill="#ffd23f"/>
      <path d="M265 115h60v40h-60z" fill="#3d7bff"/><path d="M275 125h40v4h-40zM275 137h40v4h-40z" fill="#0b0f17" opacity=".35"/>
      <path d="M35 195h60v12H35zM35 215h60v12H35z" fill="#f4f6fb"/>
      <path d="M150 192l30-6 30 6v40l-30 6-30-6z" fill="#f4f6fb"/>
      <path d="M270 195h45l10 20-10 20h-45z" fill="#ff4d3d"/>
    </g>
    <g class="gates" stroke="url(#pl)" stroke-width="3">
      <path d="M28 50H10M102 50h18M150 48h-30M210 48h30M310 55h40M65 113V95M65 157v18M180 115V95M295 115V95M65 195v-20M180 186v-11M297 195v-20"/>
    </g>
    <text x="22" y="244" class="tag">A</text>
  </svg>`;
}

// ---------- 조립 베이 ----------
function renderBuild() {
  const k = kitById(view.kitId);
  if (!k) return go('hangar');
  const i = Math.min(k.current, k.steps.length - 1);
  const step = k.steps[i];
  const p = kitProgress(k);
  const active = state.active?.kitId === k.id;
  const done = stepDone(step);
  app.innerHTML = `
  <section class="build" style="--g:${GRADES[k.grade].color}">
    <div class="build-head hud">
      <button class="btn btn-ghost icon" data-action="go" data-view="hangar" aria-label="격납고로">←</button>
      <div class="build-title">
        <div class="kit-head">${gradeBadge(k.grade)}<h1>${esc(k.name)}</h1></div>
        <div class="bar" role="progressbar" aria-valuenow="${Math.round(p * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="전체 진행률"><span style="width:${p * 100}%"></span></div>
        <p class="muted small mono">${Math.round(p * 100)}% · 작업 ${formatDuration(k.totalMs)} · 남은 예상 약 ${formatDuration(estimateRemainingMs(k))}</p>
      </div>
      <div class="build-controls">
        <button class="btn ${active ? 'btn-live' : 'btn-primary'}" data-action="timer" data-kit="${k.id}">${active ? '■ 작업 종료' : '▶ 작업 시작'}</button>
        <button class="btn btn-ghost" data-action="wake" aria-pressed="${wakeLock ? 'true' : 'false'}" title="조립 중 화면이 꺼지지 않게">${wakeLock ? '☀ 화면 유지 중' : '☾ 화면 유지'}</button>
      </div>
    </div>

    <ol class="rail" aria-label="조립 단계">
      ${k.steps.map((s, n) => `<li><button class="rail-step ${n === i ? 'current' : ''} ${stepDone(s) ? 'done' : ''}" data-action="step" data-index="${n}" ${n === i ? 'aria-current="step"' : ''}>
        <span class="mono">${String(n + 1).padStart(2, '0')}</span>${esc(s.title)}${s.page ? `<small class="rail-page">${esc(s.page)}</small>` : ''}</button></li>`).join('')}
    </ol>

    <div class="build-grid">
      <article class="step-card hud ${done ? 'is-done' : ''}">
        <p class="eyebrow mono">STEP ${String(i + 1).padStart(2, '0')} / ${String(k.steps.length).padStart(2, '0')}</p>
        <h2>${esc(step.title)}</h2>
        ${guideBlock(k, step)}
        <ul class="tasks">
          ${step.tasks.map((t) => `<li><label class="task ${t.done ? 'checked' : ''}">
            <input type="checkbox" data-action="task" data-task="${t.id}" ${t.done ? 'checked' : ''}>
            <span class="check" aria-hidden="true"></span><span>${esc(t.text)}</span></label></li>`).join('')}
        </ul>
        <form class="add-task" data-action="add-task">
          <input name="text" maxlength="60" placeholder="할 일 추가 (예: B3 부품 방향 주의)" aria-label="할 일 추가">
          <button class="btn btn-ghost">추가</button>
        </form>
        <label class="note-label">메모
          <textarea data-action="note" rows="3" placeholder="부품 번호, 헷갈린 부분, 다음에 할 일">${esc(step.note)}</textarea>
        </label>
        <div class="photos">
          ${step.photos.map((id) => `<figure class="thumb"><img data-photo="${esc(id)}" alt="${esc(step.title)} 진행 사진"><button class="thumb-del" data-action="del-photo" data-photo-id="${esc(id)}" aria-label="사진 삭제">✕</button></figure>`).join('')}
          <label class="thumb add-photo"><input type="file" accept="image/*" capture="environment" data-action="photo" hidden><span>＋<small>진행 사진</small></span></label>
        </div>
      </article>

      <aside class="side">
        <div class="panel hud">
          <div class="panel-head"><h3>러너 트래커</h3><span class="muted small">${k.runners.filter((r) => r.used).length}/${k.runners.length}</span></div>
          ${k.runners.length ? `<div class="runners">${k.runners.map((r, n) => `<button class="runner ${r.used ? 'used' : ''}" data-action="runner" data-index="${n}" aria-pressed="${r.used}">${esc(r.letter)}</button>`).join('')}</div>
          <p class="muted small">다 쓴 러너를 눌러 표시하세요.</p>`
          : `<p class="muted small">입고할 때 러너 개수를 넣으면 A, B, C… 칩이 생겨요.</p><button class="btn btn-ghost" data-action="add-runners">러너 개수 입력</button>`}
        </div>
        <div class="panel hud">
          <div class="panel-head"><h3>조립 팁</h3></div>
          ${(() => { const [t, d] = TIPS[i % TIPS.length]; return `<p><b>${esc(t)}</b><br><span class="muted">${esc(d)}</span></p>`; })()}
        </div>
      </aside>
    </div>

    <div class="dock">
      <button class="btn btn-ghost" data-action="prev" ${i === 0 ? 'disabled' : ''}>◀ 이전</button>
      <button class="btn btn-primary dock-main" data-action="complete-step">${!done ? '✓ 단계 완료' : isComplete(k) ? (k.completedAt ? '쇼케이스 보기' : '★ 완성 등록') : '다음 단계 →'}</button>
      <button class="btn btn-ghost" data-action="next" ${i === k.steps.length - 1 ? 'disabled' : ''}>다음 ▶</button>
    </div>
  </section>`;
}

function guideBlock(k, step) {
  const part = partOf(step);
  const tab = guideTab === 'manual' ? 'manual' : 'map';
  return `<div class="guide-grid">
    <div class="guide-view">
      <div class="seg" role="tablist" aria-label="도면 보기 방식">
        <button role="tab" aria-selected="${tab === 'map'}" data-action="guide-tab" data-tab="map">조립 도면</button>
        <button role="tab" aria-selected="${tab === 'manual'}" data-action="guide-tab" data-tab="manual">내 설명서 ${step.manualPhotos.length ? `<span class="pill">${step.manualPhotos.length}</span>` : ''}</button>
      </div>
      ${tab === 'map' ? `<div class="bp-wrap">${blueprint(part)}</div>`
        : `<div class="manual-view">
          ${step.manualPhotos.map((id) => `<figure class="manual-page"><button class="manual-open" data-action="zoom" data-photo-id="${esc(id)}" aria-label="설명서 사진 크게 보기"><img data-photo="${esc(id)}" alt="내 설명서 사진"></button><button class="thumb-del" data-action="del-manual" data-photo-id="${esc(id)}" aria-label="설명서 사진 삭제">✕</button></figure>`).join('')}
          <label class="manual-add"><input type="file" accept="image/*" capture="environment" data-action="manual-photo" hidden><span>＋ 이 단계 설명서 페이지 찍어 두기</span></label>
          <p class="muted small">내가 가진 설명서를 찍어 두는 개인용 기능이에요. 사진은 이 기기에만 저장돼요.</p>
        </div>`}
    </div>
    <div class="guide-text">
      <p class="eyebrow mono">BUILD GUIDE · ${PART_LABEL[part]}</p>
      <ul class="tips">${PART_GUIDE[part].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <label class="page-field"><span>설명서 페이지</span><input data-action="page" maxlength="20" value="${esc(step.page)}" placeholder="예: p.6~8"></label>
      <a class="btn btn-ghost manual-link" href="${esc(k.manualUrl || MANUAL_SITE)}" target="_blank" rel="noopener">${k.manualUrl ? '이 키트 공식 설명서 ↗' : '반다이 공식 WEB 설명서 찾기 ↗'}</a>
    </div>
  </div>`;
}

// ---------- 쇼케이스 ----------
function renderShowcase() {
  const done = state.kits.filter((k) => k.completedAt).sort((a, b) => b.completedAt - a.completedAt);
  app.innerHTML = `
  <section class="section">
    <p class="eyebrow">SHOWCASE</p>
    <div class="section-head"><h1>완성 쇼케이스 <span class="count">${done.length}</span></h1><span class="stripe" aria-hidden="true"></span></div>
    ${done.length ? `<div class="show-grid">${done.map((k) => {
      const photo = coverPhotoId(k);
      return `<article class="show-card hud" style="--g:${GRADES[k.grade].color}">
        <div class="cover tall">${photo ? `<img data-photo="${esc(photo)}" alt="${esc(k.name)} 완성 사진">` : `<span class="no-photo">NO IMAGE</span>`}<span class="stamp">COMPLETE</span></div>
        <div class="kit-body">
          <div class="kit-head">${gradeBadge(k.grade)}<h3>${esc(k.name)}</h3></div>
          <p class="muted small mono">${new Date(k.completedAt).toLocaleDateString('ko-KR')} · ${formatDuration(k.totalMs)} · ${'★'.repeat(k.rating)}${'☆'.repeat(5 - k.rating)}</p>
          <div class="kit-actions"><button class="btn btn-ghost" data-action="open" data-kit="${k.id}">기록 보기</button></div>
        </div>
      </article>`;
    }).join('')}</div>`
      : `<div class="empty hud"><p>아직 완성한 기체가 없어요.</p><p class="muted">모든 단계를 체크하면 여기로 옮겨져요.</p></div>`}
  </section>`;
}

// ---------- 공구함 ----------
function renderTools() {
  const have = TOOLS.filter(([id]) => state.tools[id]).length;
  app.innerHTML = `
  <section class="section">
    <p class="eyebrow">TOOLBOX</p>
    <div class="section-head"><h1>공구함 <span class="count">${have}/${TOOLS.length}</span></h1><span class="stripe" aria-hidden="true"></span></div>
    <div class="tool-grid">
      ${TOOLS.map(([id, name, desc]) => `<label class="tool hud ${state.tools[id] ? 'checked' : ''}">
        <input type="checkbox" data-action="tool" data-tool="${id}" ${state.tools[id] ? 'checked' : ''}>
        <span class="check" aria-hidden="true"></span><span><b>${esc(name)}</b><br><span class="muted small">${esc(desc)}</span></span></label>`).join('')}
    </div>
    <div class="section-head"><h2>조립 팁</h2><span class="stripe" aria-hidden="true"></span></div>
    <div class="tip-grid">${TIPS.map(([t, d]) => `<div class="panel hud"><h3>${esc(t)}</h3><p class="muted">${esc(d)}</p></div>`).join('')}</div>
    <div class="section-head"><h2>등급 가이드</h2><span class="stripe" aria-hidden="true"></span></div>
    <div class="table-wrap"><table class="grades">
      <thead><tr><th>등급</th><th>스케일</th><th>난이도</th><th>예상 조립 시간</th></tr></thead>
      <tbody>${Object.values(GRADES).map((g) => `<tr><td>${gradeBadge(g.label)} <span class="muted small">${esc(g.name)}</span></td><td class="mono">${g.scale}</td><td>${difficultyDots(g.difficulty)}</td><td class="mono">약 ${g.hours}시간</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="muted small">예상 시간은 처음 조립하는 사람 기준의 대략적인 값이에요. 키트마다 크게 다를 수 있어요.</p>
  </section>`;
}

// ---------- 다이얼로그 ----------
function openNewKit() {
  const opts = Object.keys(GRADES);
  dlg.innerHTML = `<form method="dialog" class="dlg-body" data-action="create-kit">
    <p class="eyebrow">NEW ARRIVAL</p>
    <h2>키트 입고</h2>
    <label>키트 이름<input name="name" required maxlength="60" placeholder="예: RX-78-2 / 자쿠 II" autocomplete="off"></label>
    <fieldset class="grade-pick"><legend>등급</legend>
      ${opts.map((g, n) => `<label class="grade-opt" style="--g:${GRADES[g].color}"><input type="radio" name="grade" value="${g}" ${n === 2 ? 'checked' : ''}>
        <span><b>${g}</b><small>${GRADES[g].scale}</small></span></label>`).join('')}
    </fieldset>
    <p class="grade-info muted small" aria-live="polite"></p>
    <div class="row">
      <label>시리즈 <span class="muted small">(선택)</span><input name="series" maxlength="40" placeholder="예: 기동전사 건담"></label>
      <label>러너 개수 <span class="muted small">(선택)</span><input name="runners" type="number" min="0" max="60" inputmode="numeric" placeholder="예: 8"></label>
    </div>
    <label>공식 설명서 링크 <span class="muted small">(선택)</span><input name="manualUrl" type="url" placeholder="https://manual.bandai-hobby.net/menus/detail/…"></label>
    <p class="muted small hint">반다이 공식 <a href="${MANUAL_SITE}" target="_blank" rel="noopener">WEB 설명서 ↗</a>에서 키트를 검색해 주소를 붙여 넣으면, 조립 중에 바로 열 수 있어요.</p>
    <div class="dlg-actions"><button type="button" class="btn btn-ghost" data-action="close">취소</button><button class="btn btn-primary">입고하기</button></div>
  </form>`;
  const info = () => {
    const g = GRADES[dlg.querySelector('input[name=grade]:checked').value];
    dlg.querySelector('.grade-info').innerHTML = `${esc(g.name)} · 난이도 ${difficultyDots(g.difficulty)} · 예상 약 ${g.hours}시간`;
  };
  dlg.querySelectorAll('input[name=grade]').forEach((r) => r.addEventListener('change', info));
  info();
  dlg.showModal();
  dlg.querySelector('input[name=name]').focus();
}

function openComplete(k) {
  dlg.innerHTML = `<form method="dialog" class="dlg-body center" data-action="finish">
    <div class="burst" aria-hidden="true">${Array.from({ length: 18 }, (_, n) => `<i style="--a:${n * 20}deg;--d:${(n % 3) * 0.08}s"></i>`).join('')}</div>
    <p class="eyebrow">MISSION COMPLETE</p>
    <h2>${esc(k.name)} 완성!</h2>
    <p class="muted mono">총 작업 ${formatDuration(k.totalMs)} · ${k.steps.length}단계</p>
    <fieldset class="stars"><legend>만족도</legend>
      ${[5, 4, 3, 2, 1].map((n) => `<label><input type="radio" name="rating" value="${n}" ${n === 5 ? 'checked' : ''}><span aria-hidden="true">★</span><span class="sr">${n}점</span></label>`).join('')}
    </fieldset>
    <input type="hidden" name="kit" value="${k.id}">
    <div class="dlg-actions"><button type="button" class="btn btn-ghost" data-action="close">조금 더 손볼래요</button><button class="btn btn-primary">쇼케이스에 올리기</button></div>
  </form>`;
  dlg.showModal();
}

// ---------- 타이머 / 화면 유지 ----------
function stopTimer() {
  if (!state.active) return;
  const k = kitById(state.active.kitId);
  if (k) addSession(k, state.active.start, Date.now());
  state.active = null;
  persist();
}
function renderLiveTimer() {
  const el = $('#live-timer');
  const k = state.active && kitById(state.active.kitId);
  if (!k) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<button data-action="open" data-kit="${k.id}"><span class="pulse" aria-hidden="true"></span><span class="mono" id="clock">${formatClock(Date.now() - state.active.start)}</span><span class="small">${esc(k.name)}</span></button>`;
}
setInterval(() => {
  const c = $('#clock');
  if (c && state.active) c.textContent = formatClock(Date.now() - state.active.start);
}, 1000);

async function toggleWake() {
  try {
    if (wakeLock) { await wakeLock.release(); wakeLock = null; toast('화면 유지를 껐어요.'); }
    else if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
      toast('조립하는 동안 화면이 꺼지지 않아요.');
    } else toast('이 브라우저는 화면 유지를 지원하지 않아요.');
  } catch { toast('화면 유지를 켤 수 없어요.'); }
  render();
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && view.name === 'build' && wakeLock === null && toggleWake.wanted) {
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch { /* 무시 */ }
  }
});

// ---------- 이벤트 ----------
function currentKit() { return view.name === 'build' ? kitById(view.kitId) : null; }

function afterStepChange(k) {
  if (isComplete(k) && !k.completedAt) { persist(); render(); openComplete(k); return; }
  persist();
  render();
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'FORM' || el.type === 'checkbox' || el.type === 'file') return;
  const a = el.dataset.action;
  const k = currentKit();
  switch (a) {
    case 'go': go(el.dataset.view); break;
    case 'new-kit': openNewKit(); break;
    case 'close': dlg.close(); break;
    case 'open': {
      const kit = kitById(el.dataset.kit);
      if (kit) { const n = nextIncomplete(kit, kit.current); if (n >= 0 && stepDone(kit.steps[kit.current])) kit.current = n; go('build', kit.id); }
      break;
    }
    case 'delete-kit': {
      const kit = kitById(el.dataset.kit);
      if (kit && confirm(`'${kit.name}' 기록을 삭제할까요? 사진도 함께 지워지고 되돌릴 수 없어요.`)) {
        kit.steps.flatMap((s) => [...s.photos, ...s.manualPhotos]).forEach((id) => deletePhoto(id).catch(() => {}));
        if (state.active?.kitId === kit.id) state.active = null;
        state.kits = state.kits.filter((x) => x !== kit);
        persist(); render();
      }
      break;
    }
    case 'demo': {
      const kit = createKit({ name: '샘플 기체 (HG)', grade: 'HG', series: '둘러보기용 예시', runners: 7 });
      setStepDone(kit, 0); setStepDone(kit, 1); kit.current = 2; kit.runners[0].used = true;
      addSession(kit, Date.now() - 3 * 3600000, Date.now() - 3 * 3600000 + 52 * 60000);
      state.kits.push(kit); persist(); go('build', kit.id);
      break;
    }
    case 'timer': {
      if (state.active?.kitId === el.dataset.kit) { stopTimer(); toast('작업 시간을 기록했어요.'); }
      else { stopTimer(); state.active = { kitId: el.dataset.kit, start: Date.now() }; persist(); toast('작업 시작! 타이머가 돌아가요.'); }
      render();
      break;
    }
    case 'wake': toggleWake.wanted = !wakeLock; toggleWake(); break;
    case 'step': if (k) { k.current = Number(el.dataset.index); persist(); render(); } break;
    case 'prev': if (k && k.current > 0) { k.current -= 1; persist(); render(); } break;
    case 'next': if (k && k.current < k.steps.length - 1) { k.current += 1; persist(); render(); } break;
    case 'complete-step': {
      if (!k) break;
      if (!stepDone(k.steps[k.current])) { setStepDone(k, k.current, true); navigator.vibrate?.(30); }
      if (isComplete(k)) {
        if (k.completedAt) { go('showcase'); break; }
        afterStepChange(k);
        break;
      }
      const n = nextIncomplete(k, k.current);
      if (n >= 0) { k.current = n; toast(`다음 단계: ${k.steps[n].title}`); }
      afterStepChange(k);
      break;
    }
    case 'runner': if (k) { const r = k.runners[Number(el.dataset.index)]; r.used = !r.used; persist(); render(); } break;
    case 'add-runners': {
      if (!k) break;
      const n = Number(prompt('러너 개수 (예: 8)', '8'));
      if (n > 0) { const { runnerLetters } = await import('./logic.js'); k.runners = runnerLetters(n).map((letter) => ({ letter, used: false })); persist(); render(); }
      break;
    }
    case 'del-photo': {
      if (!k) break;
      const step = k.steps[k.current];
      step.photos = step.photos.filter((id) => id !== el.dataset.photoId);
      deletePhoto(el.dataset.photoId).catch(() => {});
      persist(); render();
      break;
    }
    case 'guide-tab': guideTab = el.dataset.tab; render(); break;
    case 'del-manual': {
      if (!k) break;
      const step = k.steps[k.current];
      step.manualPhotos = step.manualPhotos.filter((id) => id !== el.dataset.photoId);
      deletePhoto(el.dataset.photoId).catch(() => {});
      persist(); render();
      break;
    }
    case 'zoom': {
      const url = await photoURL(el.dataset.photoId);
      if (!url) break;
      dlg.innerHTML = `<div class="dlg-body zoom-body"><div class="zoom-scroll"><img src="${url}" alt="설명서 사진 확대"></div><div class="dlg-actions"><button type="button" class="btn btn-ghost" data-action="zoom-toggle">확대/축소</button><button type="button" class="btn btn-primary" data-action="close">닫기</button></div></div>`;
      dlg.classList.add('wide');
      dlg.addEventListener('close', () => dlg.classList.remove('wide'), { once: true });
      dlg.showModal();
      break;
    }
    case 'zoom-toggle': dlg.querySelector('.zoom-scroll')?.classList.toggle('zoomed'); break;
    case 'export': exportState(state); break;
    default: break;
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  const a = el.dataset?.action;
  const k = currentKit();
  if (a === 'task' && k) {
    toggleTask(k, k.current, el.dataset.task);
    if (!isComplete(k) && k.completedAt) k.completedAt = null; // 체크를 풀면 다시 조립 중으로
    afterStepChange(k);
    if (stepDone(k.steps[k.current]) && !isComplete(k)) toast('이 단계 끝! 아래 "다음 단계 →"로 넘어가세요.');
  }
  if (a === 'tool') { state.tools[el.dataset.tool] = el.checked; persist(); render(); }
  if (a === 'photo' && k && el.files[0]) {
    try {
      const blob = await resizeImage(el.files[0]);
      const id = uid('ph');
      await putPhoto(id, blob);
      k.steps[k.current].photos.push(id);
      persist(); render(); toast('진행 사진을 저장했어요.');
    } catch { toast('사진을 저장하지 못했어요.'); }
  }
  if (a === 'manual-photo' && k && el.files[0]) {
    try {
      const blob = await resizeImage(el.files[0], 2000);
      const id = uid('mp');
      await putPhoto(id, blob);
      k.steps[k.current].manualPhotos.push(id);
      persist(); render(); toast('설명서 페이지를 이 단계에 붙였어요.');
    } catch { toast('사진을 저장하지 못했어요.'); }
  }
  if (a === 'import' && el.files[0]) {
    try {
      if (!confirm('지금 기록을 백업 파일 내용으로 바꿀까요? 현재 기록은 사라져요.')) return;
      state = await importFile(el.files[0]); persist(); go('hangar'); toast('백업을 불러왔어요. (사진은 백업에 포함되지 않아요)');
    } catch (err) { toast(err.message || '불러오기에 실패했어요.'); }
    el.value = '';
  }
});

document.addEventListener('input', (e) => {
  const k = currentKit();
  if (e.target.dataset?.action === 'page' && k) {
    k.steps[k.current].page = e.target.value.slice(0, 20);
    clearTimeout(persist.t); persist.t = setTimeout(persist, 400);
  }
  if (e.target.dataset?.action === 'note' && k) {
    k.steps[k.current].note = e.target.value;
    clearTimeout(persist.t); persist.t = setTimeout(persist, 400);
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  const a = f.dataset.action;
  if (a === 'create-kit') {
    const d = new FormData(f);
    const kit = createKit({ name: d.get('name'), grade: d.get('grade'), series: d.get('series'), runners: d.get('runners'), manualUrl: d.get('manualUrl') });
    state.kits.push(kit); persist(); dlg.close(); go('build', kit.id); toast(`${kit.name} 입고 완료! ${kit.steps.length}단계가 준비됐어요.`);
  }
  if (a === 'finish') {
    const d = new FormData(f);
    const kit = kitById(d.get('kit'));
    if (kit) {
      if (state.active?.kitId === kit.id) stopTimer();
      kit.completedAt = Date.now(); kit.rating = Number(d.get('rating')) || 5; persist(); dlg.close(); go('showcase');
    }
  }
  if (a === 'add-task') {
    e.preventDefault();
    const k = currentKit();
    const text = new FormData(f).get('text').trim();
    if (k && text) { k.steps[k.current].tasks.push({ id: uid('tk'), text, done: false }); if (k.completedAt) k.completedAt = null; persist(); render(); $('.add-task input')?.focus(); }
  }
});

document.addEventListener('keydown', (e) => {
  if (view.name !== 'build' || dlg.open || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight') $('[data-action=next]')?.click();
  if (e.key === 'ArrowLeft') $('[data-action=prev]')?.click();
});

// ---------- 시작 ----------
readURL();
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
