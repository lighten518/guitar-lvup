// 화면: 왼쪽에 장(章)별 레슨 목록, 위에서 아래로 한 줄
import { boardSVG, kindStyle, KIND_LABEL, type Board, type Kind } from './diagram';
import { tabLines } from './tab';
import { CHAPTERS, findLesson, FOLLOW, FOLLOW_DEFAULT, LEGACY_MAP, type Feel, type Jam, type Lesson, type Track } from './data';
import { KEYS, getKey, setKey, transLesson, familyTable, tx } from './key';
import * as jam from './jam';
import { followSVG, lessonShapes, type Shapes } from './follow';
import type { Lick } from './tab';

type L = Lesson & { track: Track };

/* ---------------- 저장 ---------------- */

const loadJSON = <T,>(key: string, def: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? def;
  } catch {
    return def;
  }
};
const save = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

const CHECK_KEY = 'lvup.checks2';
const checks: Record<string, boolean[]> = loadJSON(CHECK_KEY, {});

// 예전 단계 구조의 체크 기록을 한 번만 옮긴다
if (!localStorage.getItem(CHECK_KEY)) {
  const old = loadJSON<Record<string, boolean[]>>('lvup.checks', {});
  for (const [sid, arr] of Object.entries(old)) {
    const l = LEGACY_MAP[sid] && findLesson(LEGACY_MAP[sid]);
    if (l) checks[l.id] = arr.slice(0, l.checks.length);
  }
  save(CHECK_KEY, checks);
}

let collapsed = localStorage.getItem('lvup.collapsed') === '1';
let hideDeg = localStorage.getItem('lvup.hideDeg') === '1';

/* ---------------- 순서 · 진행 상태 ---------------- */

const ORDER: L[] = CHAPTERS.flatMap((c) => c.lessons.map((id) => findLesson(id)!));
const chapterOf = (id: string) => CHAPTERS.findIndex((c) => c.lessons.includes(id));

const allChecks = (l: Lesson) => (l.mission ? [...l.checks, `🎙 졸업 녹음: ${l.mission}`] : l.checks);
const isDone = (l: Lesson) => allChecks(l).every((_, i) => checks[l.id]?.[i]);
const current = () => ORDER.find((l) => !isDone(l)) ?? ORDER[ORDER.length - 1];

/** 앞에서 끝낸 핵심 레슨 중 오늘 복습할 하나 (날마다 돌아간다) */
function review(pos: number) {
  const pool = ORDER.slice(0, pos).filter((l) => l.stages && isDone(l));
  if (!pool.length) return undefined;
  return pool[Math.floor(Date.now() / 86400000) % pool.length];
}

let selected = location.hash.slice(1);
if (!ORDER.some((l) => l.id === selected)) selected = current().id;
const openChapters = new Set<number>([chapterOf(selected), chapterOf(current().id)]);

/* ---------------- 왼쪽 메뉴 ---------------- */

function sidebar() {
  const cur = current();
  return `<aside class="side">
    <div class="side-head">
      <h1>Guitar LvUp</h1>
      <label class="keysel">키 <select data-key>${KEYS.map((k) => `<option ${k === getKey() ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <button class="collapse" data-collapse title="${collapsed ? '메뉴 펴기' : '메뉴 접기'}">${collapsed ? '›' : '‹'}</button>
    </div>
    <nav>
      ${CHAPTERS.map((c, ci) => {
        const ls = c.lessons.map((id) => findLesson(id)!);
        const done = ls.filter(isDone).length;
        const open = openChapters.has(ci);
        const state = done === ls.length ? 'done' : ls.includes(cur) ? 'cur' : '';
        return `<div class="grp ${open ? 'open' : ''}">
          <button class="grp-head ${state} ${chapterOf(selected) === ci ? 'active' : ''}" data-ch="${ci}" title="${ci + 1}장 · ${c.title}">
            <span class="dot"></span>
            <span class="txt"><b>${c.title}</b><small>${c.payoff}</small></span>
          </button>
          ${
            open
              ? `<div class="grp-items">${ls
                  .map((l) => {
                    const cls = [l.stages ? 'core' : '', isDone(l) ? 'done' : '', l === cur ? 'cur' : '', l.id === selected ? 'sel' : ''].join(' ');
                    return `<button class="item sub ${cls}" data-go="${l.id}" title="${tx(l.title)}">
                      <span class="txt"><b>${tx(l.title)}</b></span>
                    </button>`;
                  })
                  .join('')}</div>`
              : ''
          }
        </div>`;
      }).join('')}
    </nav>
  </aside>`;
}

/* ---------------- 레슨 ---------------- */

/* ---------------- 발견: 질문 → 소리 비교 → 답 ---------------- */

const OPEN_MIDI: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
const heard: Record<string, number[]> = loadJSON('lvup.heard', {});
let rvPlaying: { lesson: string; item: number; pts: number[] } | undefined;

/** 릭의 집: 마이너 장은 메이저 키의 6m */
const lickHome = (l: L) => (l.track.id === 'minor' ? tx('{F♯m}') : l.lick!.key);

function revealBoard(l: Lesson) {
  const b = l.reveal!.board!;
  const on = rvPlaying?.lesson === l.id ? rvPlaying.pts : [];
  return boardSVG({ ...b, pts: b.pts.map((pt, i) => ({ ...pt, hi: on.includes(i) })) });
}

function revealCard(l: Lesson) {
  const r = l.reveal!;
  const got = heard[l.id] ?? [];
  const open = r.items.every((_, i) => got.includes(i));
  return `<div class="reveal">
    <div class="rv-q">${r.q}</div>
    <div class="rv-items">${r.items
      .map((it, i) => `<button data-rv="${i}" class="${rvPlaying?.lesson === l.id && rvPlaying.item === i ? 'on' : ''} ${got.includes(i) ? 'seen' : ''}">▶ ${it.label}</button>`)
      .join('')}</div>
    ${r.board ? `<div class="rv-board">${revealBoard(l)}</div>` : ''}
    <div class="rv-a ${open ? 'open' : ''}">${open ? `<b>그래서</b>${r.a ?? l.aha}` : '모두 들어 보면 답이 열립니다'}</div>
  </div>`;
}

function revealPlay(root: HTMLElement, i: number) {
  const l = transLesson(findLesson(selected)!);
  const r = l.reveal!;
  const it = r.items[i];
  const pts = r.board?.pts ?? [];
  const steps = it.steps.map((st) => ({ ...st, m: st.p?.map((k) => OPEN_MIDI[pts[k].s] + pts[k].f) }));
  const id = l.id;
  rvPlaying = { lesson: id, item: i, pts: [] };
  render(root);
  void jam.playSteps(steps, r.bpm ?? 80, r.inst ?? 'clean', (k) => {
    if (rvPlaying?.lesson !== id || rvPlaying.item !== i) return;
    if (k < 0) {
      rvPlaying = undefined;
      const got = (heard[id] ??= []);
      if (!got.includes(i)) got.push(i);
      save('lvup.heard', heard);
      return render(root);
    }
    rvPlaying.pts = it.steps[k].p ?? rvPlaying.pts;
    const bd = root.querySelector('.rv-board');
    if (bd) bd.innerHTML = revealBoard(l);
  });
}

/* ---------------- 배킹 · 메트로놈 ---------------- */

const FEELS: [Feel, string][] = [['rock', '록'], ['pop', '팝'], ['shuffle', '셔플'], ['ballad', '발라드'], ['sixteen', '16비트']];
let jamMode: jam.Mode = localStorage.getItem('lvup.jamMode') === 'click' ? 'click' : 'backing';
let jamBars: 1 | 2 = localStorage.getItem('lvup.jamBars') === '2' ? 2 : 1;
let jamUI: { lesson: string; preset: number; custom?: string[]; bpm: number; feel: Feel } | undefined;
let jamState: jam.JamState | undefined;
let jamFollow = FOLLOW_DEFAULT;
let jamShapes: Shapes = new Map();
let now = { chord: 0, barIn: 0, beat: -1, countIn: true }; // 마지막으로 보인 박
let shownBoard = '';

const HINT = { shape: 'R-3-5 모양', third: '3도로 착지', penta: '펜타 속 코드톤', tones: '코드톤', root: '근음 (베이스)' };

/** 지금 박에서 보여 줄 지판: 코드가 바뀌기 직전 박엔 다음 코드 자리를 점선으로 */
function nowView() {
  const cs = jamState!.chords;
  const next = cs[(now.chord + 1) % cs.length];
  const soon = !now.countIn && now.barIn === jamState!.barsPer - 1 && now.beat === 3 && cs.length > 1;
  return { chord: cs[now.chord], next, soon, key: `${now.chord}|${soon}|${now.countIn}|${cs.join(' ')}` };
}

function nowHTML() {
  const v = nowView();
  shownBoard = v.key;
  const loopBars = jamState!.chords.length * jamState!.barsPer;
  const barNo = now.countIn ? 0 : now.chord * jamState!.barsPer + now.barIn + 1;
  return `<div class="jam-say">
      <small>${now.countIn ? '준비' : '지금'}</small>
      <b>${v.chord}</b>
      <span class="hint">${jamFollow.hint ?? HINT[jamFollow.mode]}</span>
      ${jamState!.chords.length > 1 ? `<span class="next ${v.soon ? 'soon' : ''}">다음 → <b>${v.next}</b></span>` : ''}
      <span class="barno">${now.countIn ? '카운트' : `${barNo} / ${loopBars} 마디`}</span>
    </div>
    <div class="jam-board">${followSVG(jamFollow, jamShapes, jamState!.chords, v.chord, v.soon ? v.next : undefined)}</div>`;
}

const presetsOf = (l: Lesson): Jam[] => (l.jams?.length ? l.jams : [{ chords: tx('{A}'), bpm: 70, feel: 'ballad' }]);

function jamBar(l: Lesson) {
  const presets = presetsOf(l);
  if (!jamUI || jamUI.lesson !== l.id) {
    jam.stop();
    jamUI = { lesson: l.id, preset: 0, bpm: presets[0].bpm, feel: presets[0].feel };
  }
  const chords = jamUI.custom ?? presets[jamUI.preset].chords.split(/\s+/);
  jamState = { chords, bpm: jamUI.bpm, feel: jamUI.feel, mode: jamMode, barsPer: jamBars };
  jamFollow = FOLLOW[l.id] ?? FOLLOW_DEFAULT;
  jamShapes = lessonShapes(l);
  if (now.chord >= chords.length) now = { chord: 0, barIn: 0, beat: -1, countIn: true };
  const live = jam.isPlaying() || jam.isPending();
  const seg = (items: [string, string][], cur: string) =>
    `<div class="seg">${items.map(([v, t]) => `<button data-jam="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  return `<div class="jam ${live ? 'live' : ''}">
    ${live ? `<div class="jam-now">${nowHTML()}</div>` : ''}
    <div class="jam-main">
      <button class="jam-play" data-jam="toggle" title="재생 / 멈춤">${jam.isPending() ? '…' : live ? '■' : '▶'}</button>
      <div class="jam-chords">${chords.map((c, i) => `<span data-jc="${i}" class="${jam.parseChord(c) ? '' : 'bad'}">${c}</span>`).join('')}
        <button class="jam-edit" data-jam="edit" title="코드 직접 입력">✎</button></div>
      <div class="jam-beats">${'<i></i>'.repeat(4)}</div>
      <div class="jam-bpm"><button data-jam="bpm:-5">−</button><b>${jamUI.bpm}</b><small>BPM</small><button data-jam="bpm:5">+</button></div>
    </div>
    <div class="jam-opts">
      ${
        presets.length > 1 || jamUI.custom
          ? `<div class="seg">${presets
              .map((p, i) => `<button data-jam="preset:${i}" class="${!jamUI!.custom && i === jamUI!.preset ? 'on' : ''}">${p.chords.split(/\s+/).join('–')}</button>`)
              .join('')}${jamUI.custom ? '<button class="on">직접 입력</button>' : ''}</div>`
          : ''
      }
      ${seg(FEELS.map(([f, t]) => [`feel:${f}`, t]), `feel:${jamUI.feel}`)}
      ${seg([['mode:backing', '배킹'], ['mode:click', '메트로놈']], `mode:${jamMode}`)}
      ${seg([['bars:1', '코드당 1마디'], ['bars:2', '2마디']], `bars:${jamBars}`)}
      ${gtrHTML()}
    </div>
  </div>`;
}

/* 내 기타 소리 듣기 */
let gtrInfo = '';
function gtrHTML() {
  if (!jam.guitarOn())
    return `<div class="seg gtr"><button data-gtr="on">🎸 내 기타 듣기</button></div>${gtrInfo ? `<span class="gtr-info err">${gtrInfo}</span>` : ''}`;
  return `<div class="seg gtr"><button class="on" data-gtr="off">🎸 내 기타 켜짐</button><button data-gtr="vol:-0.25">−</button><button>${Math.round(jam.guitarVol() * 100)}%</button><button data-gtr="vol:0.25">+</button></div><span class="gtr-info">${gtrInfo}</span>`;
}
async function gtrAction(root: HTMLElement, a: string) {
  const [k, v] = a.split(':');
  if (k === 'on') {
    try {
      const { ms, name } = await jam.startGuitar();
      gtrInfo = `${name} · 지연 약 ${ms}ms (+ 무선 헤드셋)`;
    } catch (e) {
      gtrInfo = (e as Error).name === 'NotAllowedError' ? '마이크 권한을 허용해 주세요' : '입력 장치를 찾지 못했어요';
    }
  } else if (k === 'off') {
    jam.stopGuitar();
    gtrInfo = '';
  } else if (k === 'vol') jam.setGuitarVol(jam.guitarVol() + Number(v));
  render(root);
}

function jamTick(root: HTMLElement): jam.Tick {
  return (chord, barIn, beat, countIn) => {
    now = { chord, barIn, beat, countIn };
    const bar = root.querySelector('.jam');
    if (!bar) return;
    const box = bar.querySelector('.jam-now');
    if (box && nowView().key !== shownBoard) box.innerHTML = nowHTML();
    else if (box) {
      const bn = box.querySelector('.barno');
      if (bn) bn.textContent = countIn ? '카운트' : `${chord * jamState!.barsPer + barIn + 1} / ${jamState!.chords.length * jamState!.barsPer} 마디`;
    }
    bar.classList.toggle('count', countIn);
    bar.querySelectorAll('[data-jc]').forEach((el, i) => el.classList.toggle('on', !countIn && i === chord));
    bar.querySelectorAll('.jam-beats i').forEach((el, i) => el.classList.toggle('on', i === beat));
  };
}

function jamAction(root: HTMLElement, a: string) {
  const [k, v] = a.split(':');
  const ui = jamUI!;
  const presets = presetsOf(transLesson(findLesson(selected)!));
  if (k === 'toggle') {
    rvPlaying = undefined;
    if (jam.isPlaying() || jam.isPending()) jam.stop();
    else {
      now = { chord: 0, barIn: 0, beat: -1, countIn: true };
      void jam.start(jamState!, jamTick(root), () => render(root));
    }
  } else if (k === 'preset') {
    const p = presets[Number(v)];
    Object.assign(ui, { preset: Number(v), custom: undefined, bpm: p.bpm, feel: p.feel });
  } else if (k === 'edit') {
    const cur = jamState!.chords.join(' ');
    const got = prompt('코드를 마디 순서대로 띄어 써 주세요 (예: A F#m D E)', cur);
    if (got && got.trim()) ui.custom = got.trim().replace(/#/g, '♯').split(/\s+/);
  } else if (k === 'bpm') ui.bpm = Math.min(200, Math.max(40, ui.bpm + Number(v)));
  else if (k === 'feel') ui.feel = v as Feel;
  else if (k === 'mode') localStorage.setItem('lvup.jamMode', (jamMode = v as jam.Mode));
  else if (k === 'bars') localStorage.setItem('lvup.jamBars', String((jamBars = Number(v) as 1 | 2)));
  render(root);
}

function figure(v: Board | string, compact: boolean) {
  if (typeof v === 'string') return v.replace('<!--family-->', familyTable());
  return `<figure>
    ${v.title ? `<div class="pic-title">${v.title}</div>` : ''}
    ${boardSVG(v, compact)}
    ${v.caption ? `<figcaption>${v.caption}</figcaption>` : ''}
  </figure>`;
}

function legend(l: Lesson) {
  const kinds = new Set<Kind>();
  for (const v of l.visuals) if (typeof v !== 'string') v.pts.forEach((pt) => kinds.add(pt.k));
  const items = (['R', '3', 'm3', '5', 'b7', 'M7', 'p'] as Kind[]).filter((k) => kinds.has(k));
  if (!items.length) return '';
  return `<div class="legend">${items
    .map((k) => {
      const st = kindStyle(k);
      return `<span><i style="background:${st.fill};border-color:${st.stroke}"></i>${KIND_LABEL[k]}</span>`;
    })
    .join('')}</div>`;
}

function lessonView(raw: L) {
  const l = transLesson(raw);
  shownLicks = l.lick ? [l.lick, ...(l.more ?? [])] : [];
  const ci = chapterOf(l.id);
  const ch = CHAPTERS[ci];
  const idx = ch.lessons.indexOf(l.id);
  const pos = ORDER.indexOf(raw);
  const done = checks[l.id] ?? [];
  const list = allChecks(l);
  const rev = l.stages ? undefined : review(pos);
  const total = l.routine.reduce((a, [m]) => a + m, 0) + (rev ? 5 : 0);
  const nowStage = l.stages ? l.stages.findIndex((_, i) => !done[i]) : -1;
  const checkBox = (c: string, i: number, cls = '') =>
    `<label class="check ${cls}"><input type="checkbox" data-i="${i}" ${done[i] ? 'checked' : ''}/><span>${c}</span></label>`;
  const boards = l.visuals.filter((v) => typeof v !== 'string').length;
  const tech = l.techRef ? findLesson(l.techRef) : undefined;
  const prev = ORDER[pos - 1];
  const next = ORDER[pos + 1];
  const lastOfChapter = idx === ch.lessons.length - 1;

  return `<section class="stage">
    <div class="kicker">${ch.title}</div>
    <h2>${l.title}</h2>
    <p class="goal">${l.goal}</p>
    ${l.why ? `<p class="why"><b>왜?</b>${l.why}</p>` : ''}
    ${l.reveal ? revealCard(l) : ''}

    <div class="visuals">${l.visuals.map((v) => figure(v, boards > 2 && typeof v !== 'string' && v.to - v.from <= 8)).join('')}</div>
    ${legend(l)}

    ${shownLicks
      .map(
        (lk, i) => `<div class="lick">
            <div class="lick-head"><span class="tag">${i ? `예제 ${i + 1}` : '릭'}</span><b>${lk.title}</b><span class="key">${lickHome(l)} 키</span>
              <button class="deg-toggle" data-deg>${hideDeg ? '도수 보기' : '도수 가리기'}</button></div>
            <div class="tab ${hideDeg ? 'hide-deg' : ''}" data-lick="${i}"></div>
            ${i ? '' : `<p class="tab-hint">탭 위 글자는 그 마디에 울리는 <b>코드</b>, 아래 도수는 그 코드 기준입니다. 곡의 중심(집)은 <b>${lickHome(l)} 키</b>입니다.</p>`}
            <p class="lick-cap">${lk.caption}</p>
            ${!i && tech ? `<div class="tech"><span class="tag gray">테크닉</span><b>${tech.title}</b><span>${tech.how}</span><span class="ok">✔ ${tech.goal}</span></div>` : ''}
          </div>`,
      )
      .join('')}

    ${
      l.stages
        ? `<div class="stages">
            ${l.stages
              .map(
                (st, i) => `<div class="stg ${done[i] ? 'done' : i === nowStage ? 'now' : ''}">
                  <div class="stg-head"><span class="stg-no">${i + 1}</span><b>${st.name}</b><span class="stg-per">${st.period}</span></div>
                  <ul>${st.todo.map((t) => `<li>${t}</li>`).join('')}</ul>
                  ${checkBox(st.check, i)}
                </div>`,
              )
              .join('')}
            ${l.mission ? checkBox(`🎙 졸업 녹음: ${l.mission}`, list.length - 1, 'mission') : ''}
          </div>`
        : `<div class="cols">
            <div class="box">
              <h4>이 레슨 ${total}분</h4>
              ${l.routine.map(([m, s]) => `<div class="step"><span class="min">${m}′</span>${s}</div>`).join('')}
              ${rev ? `<div class="step review"><span class="min">5′</span><span>복습 · <a href="#${rev.id}" data-go="${rev.id}">${transLesson(rev).title}</a> 자유 단계로</span></div>` : ''}
            </div>
            <div class="box">
              <h4>통과 기준</h4>
              ${list.map((c, i) => checkBox(c, i, l.mission && i === list.length - 1 ? 'mission' : '')).join('')}
            </div>
          </div>`
    }

    ${l.reveal ? '' : `<p class="aha">${l.aha}</p>`}

    ${lastOfChapter ? `<div class="payoff">🏁 ${ci + 1}장을 마치면: <b>${ch.payoff}</b></div>` : ''}

    ${jamBar(l)}

    <nav class="pager">
      ${prev ? `<button data-go="${prev.id}">← ${prev.title}</button>` : '<span></span>'}
      ${next ? `<button data-go="${next.id}">${lastOfChapter ? `${ci + 2}장 · ` : ''}${next.title} →</button>` : '<span></span>'}
    </nav>
  </section>`;
}

/* ---------------- 그리기 ---------------- */

let shownLicks: Lick[] = [];

function fillTabs(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>('.tab[data-lick]')) {
    const w = el.clientWidth;
    if (!w || el.dataset.w === String(w)) continue;
    el.dataset.w = String(w);
    const lk = shownLicks[Number(el.dataset.lick)];
    if (lk) el.innerHTML = tabLines(lk, w);
  }
}

function render(root: HTMLElement) {
  root.classList.toggle('collapsed', collapsed);
  root.innerHTML = sidebar() + lessonView(findLesson(selected)!);
  fillTabs(root);
  if (jam.isPlaying() && jamState) jam.update(jamState);

}

function go(root: HTMLElement, id: string) {
  if (!findLesson(id)) return;
  if (rvPlaying) jam.stopSteps();
  rvPlaying = undefined;
  selected = id;
  openChapters.add(chapterOf(id));
  history.replaceState(null, '', `#${id}`);
  render(root);
  window.scrollTo({ top: 0 });
}

export function initApp(root: HTMLElement) {
  root.addEventListener('click', (e) => {
    const el = e.target as HTMLElement;
    const hit = (sel: string) => el.closest<HTMLElement>(sel);

    if (hit('[data-collapse]')) {
      collapsed = !collapsed;
      localStorage.setItem('lvup.collapsed', collapsed ? '1' : '0');
      return render(root);
    }
    const rv = hit('[data-rv]');
    if (rv) return revealPlay(root, Number(rv.dataset.rv));
    const gt = hit('[data-gtr]');
    if (gt) return void gtrAction(root, gt.dataset.gtr!);
    const ja = hit('[data-jam]');
    if (ja) return jamAction(root, ja.dataset.jam!);
    if (hit('[data-deg]')) {
      hideDeg = !hideDeg;
      localStorage.setItem('lvup.hideDeg', hideDeg ? '1' : '0');
      return render(root);
    }
    const chEl = hit('[data-ch]');
    if (chEl) {
      const ci = Number(chEl.dataset.ch);
      const ls = CHAPTERS[ci].lessons.map((id) => findLesson(id)!);
      // 접힌 메뉴·좁은 화면에서는 그 장의 첫 미완료 레슨으로 바로 이동
      if (collapsed || window.innerWidth <= 820) return go(root, (ls.find((l) => !isDone(l)) ?? ls[0]).id);
      openChapters.has(ci) ? openChapters.delete(ci) : openChapters.add(ci);
      return render(root);
    }
    const target = hit('[data-go]');
    if (target) {
      e.preventDefault();
      go(root, target.dataset.go!);
    }
  });

  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.matches('[data-key]')) {
      setKey((t as unknown as HTMLSelectElement).value);
      return render(root);
    }
    if (t.dataset.i === undefined) return;
    (checks[selected] ??= [])[Number(t.dataset.i)] = t.checked;
    save(CHECK_KEY, checks);
    openChapters.add(chapterOf(current().id));
    render(root);
  });

  new ResizeObserver(() => fillTabs(root)).observe(root);
  history.replaceState(null, '', `#${selected}`);
  render(root);
}
