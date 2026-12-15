// 탭 악보 그림
import type { Kind } from './diagram';

export interface TabNote {
  s: number; // 줄 1~6
  f: number; // 프렛
  at: number; // 전체 칸 위치 (마디 * slotsPerBar + 박 안 위치)
  k?: Kind; // 코드톤이면 색칠
  tech?: 'h' | 'p' | 's' | 'b' | 'v';
}

export interface Lick {
  title: string;
  key: string; // 곡의 키 (중심 음)
  caption: string;
  slotsPerBar: 4 | 8 | 16;
  bars: number;
  chords: [number, string][]; // [at, 코드 이름]
  notes: TabNote[];
}

const COLOR: Partial<Record<Kind, string>> = {
  R: '#3c4043',
  '3': '#1a73e8',
  m3: '#1a73e8',
  '5': '#188038',
  b7: '#9334e6',
  M7: '#d01884',
};

let uid = 0;

const slotWidth = (l: Lick) => (l.slotsPerBar === 4 ? 58 : l.slotsPerBar === 8 ? 36 : 24);
const TAB_X0 = 50;
const TAB_PAD = 12;

const OPEN = [64, 59, 55, 50, 45, 40]; // 1번줄 ~ 6번줄
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DEGREE = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

function rootPc(chord: string) {
  let pc = LETTER_PC[chord[0]];
  if (chord[1] === '♯' || chord[1] === '#') pc++;
  if (chord[1] === '♭' || chord[1] === 'b') pc--;
  return (pc + 12) % 12;
}

/** 그 순간 울리는 코드 기준 도수 */
export function degreeOf(l: Lick, n: TabNote) {
  const chord = l.chords.filter(([at]) => at <= n.at).sort((a, b) => b[0] - a[0])[0]?.[1];
  if (!chord) return '';
  return DEGREE[(((OPEN[n.s - 1] + n.f - rootPc(chord)) % 12) + 12) % 12];
}

export function tabSVG(l: Lick): string {
  const SW = slotWidth(l);
  const X0 = TAB_X0;
  const TOP = 52;
  const GAP = 18;
  const BW = l.slotsPerBar * SW + 16;
  const barX = (b: number) => X0 + b * BW;
  const right = barX(l.bars);
  const width = right + TAB_PAD;
  const height = TOP + 5 * GAP + 50;
  const nx = (at: number) => {
    const b = Math.floor(at / l.slotsPerBar);
    return barX(b) + 8 + ((at % l.slotsPerBar) + 0.5) * SW;
  };
  const y = (s: number) => TOP + (s - 1) * GAP;
  const id = `tb${uid++}`;

  let s = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#5f6368"/></marker></defs>`;

  // 박 번호 + 박 시작 위치의 옅은 세로선
  const perBeat = l.slotsPerBar / 4;
  for (let at = 0; at < l.bars * l.slotsPerBar; at += perBeat) {
    const beat = (at % l.slotsPerBar) / perBeat + 1;
    s += `<line x1="${nx(at)}" y1="${TOP}" x2="${nx(at)}" y2="${TOP + 5 * GAP}" stroke="#eceef1" stroke-width="1"/>`;
    s += `<text x="${nx(at)}" y="${TOP + 5 * GAP + 42}" text-anchor="middle" font-size="10" fill="#9aa0a6">${beat}박</text>`;
  }
  s += `<text x="${X0 - 46}" y="${TOP + 5 * GAP + 42}" font-size="10" fill="#9aa0a6">박</text>`;

  // 줄
  for (let st = 1; st <= 6; st++) s += `<line x1="${X0}" y1="${y(st)}" x2="${right}" y2="${y(st)}" stroke="#bdc1c6"/>`;
  for (let st = 1; st <= 6; st++) s += `<text x="${X0 - 46}" y="${y(st) + 3.5}" font-size="10" fill="#9aa0a6">${st}번줄</text>`;

  // 마디선
  for (let b = 0; b <= l.bars; b++) {
    const bx = barX(b);
    s += `<line x1="${bx}" y1="${TOP}" x2="${bx}" y2="${TOP + 5 * GAP}" stroke="#5f6368" stroke-width="${b === l.bars ? 3 : 1.2}"/>`;
  }

  // 코드 이름
  for (const [at, name] of l.chords) s += `<text x="${nx(at) - SW / 2 + 2}" y="16" font-size="14" font-weight="700" fill="#202124">${name}</text>`;


  // 도수 줄 (같은 칸에 여러 음이면 낮은 줄부터 R/5 식으로)
  s += `<text x="${X0 - 46}" y="${TOP + 5 * GAP + 23}" font-size="10" fill="#9aa0a6">도수</text>`;
  const byAt = new Map<number, TabNote[]>();
  for (const n of l.notes) byAt.set(n.at, [...(byAt.get(n.at) ?? []), n]);
  for (const [at, ns] of byAt) {
    ns.sort((a, b) => b.s - a.s);
    const label = ns.map((n) => degreeOf(l, n)).join('/');
    const k = ns[0].k;
    const color = (k && COLOR[k]) || '#5f6368';
    s += `<text class="deg" x="${nx(at)}" y="${TOP + 5 * GAP + 23}" text-anchor="middle" font-size="${label.length > 3 ? 10 : 12}" font-weight="700" fill="${color}">${label}</text>`;
    s += `<text class="deg-q" x="${nx(at)}" y="${TOP + 5 * GAP + 23}" text-anchor="middle" font-size="12" fill="#dadce0">?</text>`;
  }

  // 테크닉 표시
  for (const n of l.notes) {
    if (!n.tech) continue;
    const cx = nx(n.at);
    const cy = y(n.s);
    if (n.tech === 'h' || n.tech === 'p' || n.tech === 's') {
      const prev = l.notes.filter((m) => m.s === n.s && m.at < n.at).sort((a, b) => b.at - a.at)[0];
      if (!prev) {
        if (n.tech === 's') s += `<line x1="${cx - 26}" y1="${cy + 6}" x2="${cx - 11}" y2="${cy - 2}" stroke="#5f6368" stroke-width="1.6"/>`;
        continue;
      }
      const px = nx(prev.at);
      if (n.tech === 's') {
        const up = n.f > prev.f;
        s += `<line x1="${px + 11}" y1="${cy + (up ? 5 : -5)}" x2="${cx - 11}" y2="${cy + (up ? -5 : 5)}" stroke="#5f6368" stroke-width="1.6"/>`;
        s += `<text x="${(px + cx) / 2}" y="${cy - 12}" text-anchor="middle" font-size="10" fill="#5f6368">sl.</text>`;
      } else {
        s += `<path d="M${px},${cy - 10} Q${(px + cx) / 2},${cy - 26} ${cx},${cy - 10}" fill="none" stroke="#5f6368" stroke-width="1.4"/>`;
        s += `<text x="${(px + cx) / 2}" y="${cy - 22}" text-anchor="middle" font-size="10" font-weight="700" fill="#5f6368">${n.tech.toUpperCase()}</text>`;
      }
    } else if (n.tech === 'b') {
      s += `<path d="M${cx + 9},${cy - 2} Q${cx + 18},${cy - 4} ${cx + 18},${TOP - 12}" fill="none" stroke="#5f6368" stroke-width="1.6" marker-end="url(#${id})"/>`;
      s += `<text x="${cx + 18}" y="${TOP - 20}" text-anchor="middle" font-size="10" font-weight="700" fill="#5f6368">full</text>`;
    } else if (n.tech === 'v') {
      s += `<text x="${cx}" y="${TOP - 10}" text-anchor="middle" font-size="14" fill="#5f6368">∿∿</text>`;
    }
  }

  // 음
  for (const n of l.notes) {
    const cx = nx(n.at);
    const cy = y(n.s);
    const w = n.f >= 10 ? 22 : 16;
    const color = (n.k && COLOR[n.k]) || '#202124';
    s += `<rect x="${cx - w / 2}" y="${cy - 8}" width="${w}" height="16" fill="#fff"/>`;
    s += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="${color}">${n.f}</text>`;
  }

  return s + '</svg>';
}

/** 주어진 폭에 들어가는 만큼 마디를 놓고 줄을 바꿔 그린다 */
export function tabLines(l: Lick, maxWidth: number): string {
  const barW = l.slotsPerBar * slotWidth(l) + 16;
  const fit = Math.max(1, Math.floor((maxWidth - TAB_X0 - TAB_PAD) / barW));
  // 줄 수는 최소로, 줄마다 마디 수는 고르게 (3마디가 2+1이 아니라면 그대로)
  const lines = Math.ceil(l.bars / fit);
  const barsPerLine = Math.ceil(l.bars / lines);
  let out = '';
  for (let start = 0; start < l.bars; start += barsPerLine) {
    const bars = Math.min(barsPerLine, l.bars - start);
    const from = start * l.slotsPerBar;
    const to = from + bars * l.slotsPerBar;
    const chords = l.chords.filter(([at]) => at >= from && at < to).map(([at, c]) => [at - from, c] as [number, string]);
    // 줄 첫머리에 코드가 없으면 이어지는 코드를 다시 적는다
    if (!chords.some(([at]) => at === 0)) {
      const carry = l.chords.filter(([at]) => at < from).sort((a, b) => b[0] - a[0])[0];
      if (carry) chords.unshift([0, carry[1]]);
    }
    const notes = l.notes.filter((n) => n.at >= from && n.at < to).map((n) => ({ ...n, at: n.at - from }));
    out += tabSVG({ ...l, bars, chords, notes });
  }
  return out;
}
