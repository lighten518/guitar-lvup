// 배킹이 도는 동안 "지금 코드에서 어디를 짚나"를 지판에 그린다
import { boardSVG, type Board, type Kind, type Pt } from './diagram';
import { parseChord } from './jam';
import { keyPc } from './key';
import type { Follow, Lesson } from './data';

const OPEN: Record<number, number> = { 1: 4, 2: 11, 3: 7, 4: 2, 5: 9, 6: 4 };
const MAX = 20;
const DEG: Record<number, [Kind, string]> = { 0: ['R', 'R'], 3: ['m3', '♭3'], 4: ['3', '3'], 7: ['5', '5'], 10: ['b7', '♭7'], 11: ['M7', '7'] };
const PENTA = [0, 2, 4, 7, 9];
const EXTRA: Record<number, string> = { 1: '♭2', 2: '2', 5: '4', 6: '♭5', 8: '♭6', 9: '6' };

const chordId = (name: string) => {
  const c = parseChord(name);
  return c ? `${c.root}:${c.ivs.join(',')}` : '';
};

/** 이 자리 음이 코드에서 몇 도인지 */
function degPt(s: number, f: number, root: number): Pt {
  const iv = (pcAt(s, f) - root + 12) % 12;
  if (DEG[iv]) return { s, f, k: DEG[iv][0], t: DEG[iv][1] };
  return { s, f, k: 'n', t: EXTRA[iv] ?? '' };
}

export type Shapes = Map<string, Pt[]>;
const BOX = 'box';

/** 레슨 그림(제목이 코드 이름으로 시작)과 릭에 나온 자리를 코드별로 모은다 */
export function lessonShapes(l: Lesson): Shapes {
  const m: Shapes = new Map();
  const add = (name: string, pts: { s: number; f: number }[]) => {
    const c = parseChord(name);
    if (!c) return;
    const id = chordId(name);
    const arr = m.get(id) ?? [];
    for (const p of pts) if (!arr.some((q) => q.s === p.s && q.f === p.f)) arr.push(degPt(p.s, p.f, c.root));
    m.set(id, arr);
  };
  for (const v of l.visuals) {
    if (typeof v === 'string' || !v.title) continue;
    // 레슨이 보여준 펜타 박스: 따라가기 지판도 이 자리만 쓴다
    if (/펜타|로 볼 때/.test(v.title)) {
      const box = m.get(BOX) ?? [];
      for (const p of v.pts) if (!box.some((q) => q.s === p.s && q.f === p.f)) box.push({ s: p.s, f: p.f, k: 'p', t: '' });
      m.set(BOX, box);
    }
    const mm = v.title.match(/^([A-G][♯♭#]?(?:maj7|m7|m|7|sus4|sus2|add9)?)(?=[\s·,(의])(?!\s*키)/);
    if (mm) add(mm[1], v.pts);
  }
  for (const lk of [l.lick, ...(l.more ?? [])]) {
    if (!lk) continue;
    const cs = [...lk.chords].sort((a, b) => a[0] - b[0]);
    for (const n of lk.notes) {
      const c = [...cs].reverse().find(([at]) => at <= n.at);
      if (c) add(c[1], [n]);
    }
  }
  return m;
}

/** 키에 맞춰 옮긴 프렛 구간 */
export function fretWindow(f: Follow) {
  const r6 = (keyPc() - 4 + 12) % 12;
  let from = r6 + f.a;
  let to = r6 + f.b;
  if (from < -2) (from += 12), (to += 12); // 조금 넘치면 개방현 쪽으로, 많이 넘치면 한 옥타브 위로
  if (to > MAX) (from -= 12), (to -= 12);
  return { from: Math.max(0, from), to };
}

const pcAt = (s: number, f: number) => (OPEN[s] + f) % 12;

function tonePt(s: number, f: number, root: number, ivs: number[]): Pt | undefined {
  const iv = (pcAt(s, f) - root + 12) % 12;
  if (!ivs.includes(iv) || !DEG[iv]) return undefined;
  const [k, t] = DEG[iv];
  return { s, f, k, t };
}

/** R-3-5 모양 하나: 6·5번줄 근음 중 구간 가운데에 가까운 것 */
function shape(root: number, ivs: number[], from: number, to: number): Pt[] {
  const mid = (from + to) / 2;
  let best: [number, number] | undefined;
  for (const s of [6, 5])
    for (let f = 0; f <= MAX; f++)
      if (pcAt(s, f) === root && (!best || Math.abs(f - mid) < Math.abs(best[1] - mid) - 0.01)) best = [s, f];
  const [s, f] = best!;
  // 3도 자리 (sus면 4도·2도)
  const [d, k, t]: [number, Kind, string] = ivs.includes(3) ? [-2, 'm3', '♭3'] : ivs.includes(4) ? [-1, '3', '3'] : ivs.includes(5) ? [0, 'n', '4'] : [-3, 'n', '2'];
  const pts: Pt[] = [
    { s, f, k: 'R', t: 'R' },
    { s: s - 1, f: f + d, k, t },
    { s: s - 1, f: f + 2, k: '5', t: '5' },
  ];
  if (ivs.includes(10)) pts.push({ s: s - 2, f, k: 'b7', t: '♭7' });
  if (ivs.includes(11)) pts.push({ s: s - 2, f: f + 1, k: 'M7', t: '7' });
  return pts.filter((p) => p.f >= 0);
}

function chordPts(name: string, f: Follow, from: number, to: number, shapes: Shapes): Pt[] {
  const c = parseChord(name);
  if (!c) return [];
  // 레슨에서 이 코드를 친 자리가 있으면 그대로
  if (f.mode === 'penta') {
    // 박스 안의 코드톤 + 레슨에서 이 코드 위에 실제로 짚은 코드톤(박스 밖 3도 등)
    const box = shapes.get(BOX);
    if (box?.length) {
      const pts: Pt[] = [];
      const add = (s: number, fr: number) => {
        const p = tonePt(s, fr, c.root, c.ivs);
        if (p && !pts.some((q) => q.s === s && q.f === fr)) pts.push(p);
      };
      for (const p of box) add(p.s, p.f);
      for (const p of shapes.get(chordId(name)) ?? []) if (p.f >= from && p.f <= to) add(p.s, p.f);
      return pts;
    }
  }
  const own = f.mode === 'penta' ? undefined : shapes.get(chordId(name));
  if (own?.length) return f.mode === 'third' ? own.filter((p) => ['R', '3', 'm3'].includes(p.k)) : own;
  if (f.mode === 'shape') return shape(c.root, c.ivs, from, to);
  if (f.mode === 'root') {
    // 베이스 따라가기: 6·5번줄 근음만
    // 점 안 글자는 키 기준 코드 번호 (1, 4, 5, 6…)
    const NUM: Record<number, string> = { 0: '1', 2: '2', 4: '3', 5: '4', 7: '5', 9: '6', 11: '7' };
    const t = NUM[(c.root - keyPc() + 12) % 12] ?? 'R';
    const rs: Pt[] = [];
    for (const st of [6, 5]) for (let fr = from; fr <= to; fr++) if (pcAt(st, fr) === c.root) rs.push({ s: st, f: fr, k: 'R', t });
    return rs;
  }
  const pts: Pt[] = [];
  for (let s = 1; s <= 6; s++)
    for (let fr = from; fr <= to; fr++) {
      const p = tonePt(s, fr, c.root, c.ivs);
      if (!p) continue;
      if (f.mode === 'third' && !['R', '3', 'm3'].includes(p.k)) continue;
      pts.push(p);
    }
  return pts;
}

/** 다음 코드로 갈 때 노릴 자리: 3도 (모양 모드면 모양 전체) */
const target = (pts: Pt[], f: Follow) => (f.mode === 'shape' || f.mode === 'root' ? pts : pts.filter((p) => p.k === '3' || p.k === 'm3'));

export function followSVG(f: Follow, shapes: Shapes, chords: string[], chord: string, next: string | undefined) {
  const w = fretWindow(f);
  // 진행 전체가 들어가는 구간으로 고정 (코드마다 그림 폭이 바뀌지 않게)
  const all = chords.flatMap((c) => chordPts(c, f, w.from, w.to, shapes));
  const lo = Math.min(w.from, ...all.map((p) => p.f));
  const hi = Math.max(w.to, ...all.map((p) => p.f));
  let pts = chordPts(chord, f, w.from, w.to, shapes);
  if (f.mode === 'penta') {
    const k = keyPc();
    const scale: Pt[] = [];
    const box = shapes.get(BOX);
    if (box?.length) for (const p of box) { if (!pts.some((q) => q.s === p.s && q.f === p.f)) scale.push(p); }
    else for (let s = 1; s <= 6; s++)
      for (let fr = w.from; fr <= w.to; fr++)
        if (PENTA.includes((pcAt(s, fr) - k + 12) % 12) && !pts.some((p) => p.s === s && p.f === fr)) scale.push({ s, f: fr, k: 'p', t: '' });
    pts = [...scale, ...pts];
  }
  if (next) {
    const ghosts = target(chordPts(next, f, w.from, w.to, shapes), f).map((p) => ({ ...p, ghost: true }));
    // 이미 점이 있는 자리면 바깥 고리로, 펜타 점 자리면 그 점을 바꿔서
    const same = (a: Pt, b: Pt) => a.s === b.s && a.f === b.f;
    const marked = ghosts.map((g) => (pts.some((q) => same(q, g) && q.k !== 'p') ? { ...g, ring: true } : g));
    pts = [...pts.filter((p) => !(p.k === 'p' && marked.some((g) => !g.ring && same(g, p)))), ...marked];
  }
  const b: Board = { from: Math.max(0, lo), to: hi, pts };
  return boardSVG(b, true);
}
