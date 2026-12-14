// 키 바꾸기: A 키로 만든 그림·탭·글을 고른 키로 옮긴다
import type { Board } from './diagram';
import type { Lick } from './tab';
import type { Lesson } from './data';

export const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const FLAT_KEYS = new Set(['F', 'B♭', 'E♭', 'A♭', 'D♭']);
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const OPEN: Record<number, number> = { 1: 4, 2: 11, 3: 7, 4: 2, 5: 9, 6: 4 };
const BASE = 9; // 원본 데이터는 A 키
const MAX_FRET = 20;

let key = localStorage.getItem('lvup.key') ?? 'A';
if (!KEYS.includes(key)) key = 'A';
export const getKey = () => key;
export function setKey(k: string) {
  key = k;
  localStorage.setItem('lvup.key', k);
}

const pcOf = (name: string) => {
  let pc = LETTER[name[0]];
  if (name[1] === '♯' || name[1] === '#') pc++;
  if (name[1] === '♭') pc--;
  return (pc + 12) % 12;
};
const nameOf = (pc: number) => (FLAT_KEYS.has(key) ? FLAT : SHARP)[((pc % 12) + 12) % 12];
export const keyPc = () => pcOf(key);
export const noteName = (pc: number) => nameOf(pc);
const diff = () => (pcOf(key) - BASE + 12) % 12;

const transName = (n: string) => nameOf(pcOf(n) + diff());
const ROOT = /^([A-G][♯♭#]?)(.*)$/;
export const transChord = (c: string) => c.replace(ROOT, (_, r, suf) => transName(r) + suf);

/** 글 속 {A}, {F♯m} 같은 표시를 고른 키로 */
export const tx = (s: string) => s.replace(/\{([A-G][♯♭#]?)([^}]*)\}/g, (_, r: string, suf: string) => transName(r) + suf);

/** 모든 프렛이 지판 안에 들어오는 이동량 (가능하면 개방현 없이, 낮은 자리) */
function pickShift(frets: number[]): number | null {
  const d = diff();
  const ok = [d, d - 12].filter((s) => frets.every((f) => f + s >= 0 && f + s <= MAX_FRET));
  if (!ok.length) return null;
  // 낮은 자리를 선호하되, 개방현이 섞이면 6프렛만큼 불이익
  const score = (s: number) => Math.max(...frets) + s + (Math.min(...frets) + s >= 1 ? 0 : 6);
  return ok.sort((a, b) => score(a) - score(b))[0];
}
const wrap = (f: number) => (f > MAX_FRET ? f - 12 : f < 0 ? f + 12 : f);
const moveAll = (frets: number[]) => {
  const s = pickShift(frets);
  return (f: number) => (s === null ? wrap(f + diff()) : f + s);
};

const NOTE = /^[A-G][♯♭]?$/;

/** 한 번에 못 옮기면 근음마다 끊어서 자리별로 옮긴다 (모양은 유지) */
function boardMover(b: Board) {
  const all = b.pts.map((p) => p.f);
  if (pickShift(all) !== null) return () => moveAll(all);
  const groupOf: number[] = [];
  let g = -1;
  b.pts.forEach((p, i) => {
    if (p.k === 'R' || g < 0) g = i;
    groupOf.push(g);
  });
  return (i: number) => moveAll(b.pts.filter((_, j) => groupOf[j] === groupOf[i]).map((p) => p.f));
}

/** shift가 있으면 레슨 전체가 같은 만큼 움직인다 (그림끼리 자리가 어긋나지 않게) */
function transBoard(b: Board, shift: number | null = null): Board {
  const mover = shift !== null ? () => (f: number) => f + shift : boardMover(b);
  const pts = b.pts.map((p, i) => {
    const f = mover(i)(p.f);
    return {
      ...p,
      f,
      t: NOTE.test(p.t) ? nameOf(OPEN[p.s] + f) : p.t,
      tag: p.tag?.replace(/[A-G][♯♭]?/, transName),
    };
  });
  const lo = Math.min(...pts.map((p) => p.f));
  const hi = Math.max(...pts.map((p) => p.f));
  const pad = Math.min(...b.pts.map((p) => p.f)) - b.from; // 원래 왼쪽 여백 유지
  const from = Math.max(0, lo - pad);
  const to = Math.max(hi + 1, from + (b.to - b.from));
  return { ...b, title: b.title && tx(b.title), caption: b.caption && tx(b.caption), from, to, pts };
}

function transLick(l: Lick, shift: number | null = null): Lick {
  const all = l.notes.map((n) => n.f);
  const bar = (at: number) => Math.floor(at / l.slotsPerBar);
  // 한 번에 못 옮기면 마디마다 따로 (옥타브를 마디 경계에서만 바꾼다)
  const barMove = (at: number) => moveAll(l.notes.filter((x) => bar(x.at) === bar(at)).map((x) => x.f));
  const whole = shift !== null ? (f: number) => f + shift : pickShift(all) !== null ? moveAll(all) : null;
  return {
    ...l,
    key,
    title: tx(l.title),
    caption: tx(l.caption),
    chords: l.chords.map(([at, c]) => [at, transChord(c)] as [number, string]),
    notes: l.notes.map((n) => ({ ...n, f: whole ? whole(n.f) : barMove(n.at)(n.f) })),
  };
}

export function transLesson<T extends Lesson>(l: T): T {
  if (l.fixed) return l;
  // 그림과 릭을 한꺼번에 옮길 수 있으면 같은 만큼 (한 레슨 안의 자리 관계를 지킨다)
  const boards = l.visuals.filter((v): v is Board => typeof v !== 'string');
  if (l.reveal?.board) boards.push(l.reveal.board);
  const frets = boards.flatMap((b) => b.pts.map((p) => p.f));
  const lickFrets = [l.lick, ...(l.more ?? [])].flatMap((k) => (k ? k.notes.map((n) => n.f) : []));
  const both = pickShift([...frets, ...lickFrets]);
  const boardShift = both ?? (frets.length ? pickShift(frets) : null);
  return {
    ...l,
    title: tx(l.title),
    goal: tx(l.goal),
    why: l.why && tx(l.why),
    reveal: l.reveal && {
      ...l.reveal,
      q: tx(l.reveal.q),
      a: l.reveal.a && tx(l.reveal.a),
      board: l.reveal.board && transBoard(l.reveal.board, boardShift),
      items: l.reveal.items.map((it) => ({ label: tx(it.label), steps: it.steps.map((st) => ({ ...st, c: st.c && tx(st.c) })) })),
    },
    visuals: l.visuals.map((v) => (typeof v === 'string' ? tx(v) : transBoard(v, boardShift))),
    lick: l.lick && transLick(l.lick, both),
    more: l.more?.map((k) => transLick(k, both)),
    routine: l.routine.map(([m, s]) => [m, tx(s)] as [number, string]),
    jams: l.jams?.map((j) => ({ ...j, chords: tx(j.chords) })),
    checks: l.checks.map(tx),
    stages: l.stages?.map((s) => ({ ...s, todo: s.todo.map(tx), check: tx(s.check) })),
    mission: l.mission && tx(l.mission),
    aha: tx(l.aha),
  };
}

/** 12키 코드 가족 표. 고른 키 줄을 강조 */
export function familyTable() {
  const QUAL = ['', 'm', 'm', '', '', 'm'];
  const STEP = [0, 2, 4, 5, 7, 9];
  const rows = KEYS.map((k) => {
    const names = FLAT_KEYS.has(k) ? FLAT : SHARP;
    const cells = STEP.map((st, i) => `<td>${names[(pcOf(k) + st) % 12]}${QUAL[i]}</td>`).join('');
    return `<tr class="${k === key ? 'on' : ''}"><th>${k}</th>${cells}</tr>`;
  }).join('');
  return `<table class="fam"><thead><tr><th>키</th><th>1</th><th>2m</th><th>3m</th><th>4</th><th>5</th><th>6m</th></tr></thead><tbody>${rows}</tbody></table>`;
}
