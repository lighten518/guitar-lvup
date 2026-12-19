// 지판 그림: 필요한 프렛 구간만 크게 그린다 (위가 1번줄, 아래가 6번줄)

export type Kind = 'R' | '3' | 'm3' | '5' | 'b7' | 'M7' | 'p' | 'n';

export interface Pt {
  s: number; // 줄 번호 1~6
  f: number; // 프렛
  k: Kind;
  t: string; // 점 안의 글자
  tag?: string; // 점 오른쪽 위 작은 글자 (순서 등)
  ghost?: boolean; // 다음에 갈 자리 (점선 테두리)
  ring?: boolean; // ghost인데 이미 점이 있는 자리: 바깥 고리만
  hi?: boolean; // 지금 소리 나는 자리 (빛나는 고리)
}

export interface Board {
  title?: string;
  caption?: string;
  from: number;
  to: number;
  pts: Pt[];
  arrows?: [number, number][]; // pts 인덱스
  big?: boolean; // 작은 그림 모음 속에서도 크게 (화살표가 짧아서 안 보일 때)
  tagTop?: boolean; // 꼬리표를 점 위 가운데에 (옆 칸끼리 겹칠 때)
}

const STYLE: Record<Kind, { fill: string; stroke: string; text: string }> = {
  R: { fill: '#3c4043', stroke: '#3c4043', text: '#fff' },
  '3': { fill: '#1a73e8', stroke: '#1a73e8', text: '#fff' },
  m3: { fill: '#fff', stroke: '#1a73e8', text: '#1a73e8' },
  '5': { fill: '#188038', stroke: '#188038', text: '#fff' },
  b7: { fill: '#9334e6', stroke: '#9334e6', text: '#fff' },
  M7: { fill: '#d01884', stroke: '#d01884', text: '#fff' },
  p: { fill: '#f1f3f4', stroke: '#bdc1c6', text: '#3c4043' },
  n: { fill: '#fff', stroke: '#5f6368', text: '#202124' },
};

export const KIND_LABEL: Partial<Record<Kind, string>> = {
  R: '근음',
  '3': '장3도',
  m3: '단3도',
  '5': '5도',
  b7: '♭7도',
  M7: '장7도',
  p: '펜타토닉',
};

export const kindStyle = (k: Kind) => STYLE[k];

let uid = 0;

export function boardSVG(b: Board, compact = false): string {
  const a = b.from === 0 ? 0 : b.from - 1; // 첫 프렛 왼쪽 선
  // 프렛 수가 적을수록 크게
  const W = compact ? Math.round(Math.max(44, Math.min(60, 340 / (b.to - a)))) : Math.round(Math.max(60, Math.min(84, 520 / (b.to - a))));
  const GAP = compact ? 30 : Math.round(Math.max(32, Math.min(40, W * 0.5)));
  const R = W >= 76 ? 17 : 14;
  const X0 = b.from === 0 ? 80 : 34;
  const Y0 = 20;
  const right = X0 + (b.to - a) * W;
  const width = right + 12;
  const height = Y0 + 5 * GAP + 44;
  const x = (f: number) => (f === 0 ? X0 - 28 : X0 + (f - a - 0.5) * W);
  const y = (s: number) => Y0 + (s - 1) * GAP;
  const id = `ah${uid++}`;

  let s = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#5f6368"/></marker></defs>`;

  // 포지션 마크
  const mid = Y0 + 2.5 * GAP;
  for (let f = Math.max(1, b.from); f <= b.to; f++) {
    if ([3, 5, 7, 9, 15].includes(f)) s += `<circle cx="${x(f)}" cy="${mid}" r="5" fill="#e8eaed"/>`;
    if (f === 12) {
      s += `<circle cx="${x(f)}" cy="${Y0 + 1.5 * GAP}" r="5" fill="#e8eaed"/>`;
      s += `<circle cx="${x(f)}" cy="${Y0 + 3.5 * GAP}" r="5" fill="#e8eaed"/>`;
    }
  }

  // 프렛 선
  for (let k = a; k <= b.to; k++) {
    const fx = X0 + (k - a) * W;
    const nut = k === 0;
    s += `<line x1="${fx}" y1="${Y0}" x2="${fx}" y2="${Y0 + 5 * GAP}" stroke="${nut ? '#3c4043' : '#dadce0'}" stroke-width="${nut ? 6 : 2}"/>`;
  }

  // 줄
  for (let st = 1; st <= 6; st++) {
    s += `<line x1="${b.from === 0 ? X0 - 52 : X0}" y1="${y(st)}" x2="${right}" y2="${y(st)}" stroke="#9aa0a6" stroke-width="${1 + (st - 1) * 0.35}"/>`;
    s += `<text x="10" y="${y(st) + 4}" font-size="11" fill="#9aa0a6">${st}</text>`;
  }

  // 프렛 번호
  for (let f = b.from; f <= b.to; f++) {
    s += `<text x="${x(f)}" y="${Y0 + 5 * GAP + 34}" text-anchor="middle" font-size="12" fill="#5f6368">${f}</text>`;
  }

  // 화살표
  for (const [i, j] of b.arrows ?? []) {
    const p = b.pts[i];
    const q = b.pts[j];
    const x1 = x(p.f), y1 = y(p.s), x2 = x(q.f), y2 = y(q.s);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    // 진행 방향의 왼쪽(위쪽)으로 휘게 해서 다른 점을 피한다. 바로 위아래 칸이면 왼쪽(꼬리표 반대편)으로 크게 돌린다
    const short = Math.abs(ux) < 0.01; // 같은 프렛 위아래
    const bend = short ? R * 4 : Math.min(26, len * 0.25);
    let nx = uy, ny = -ux;
    if (short) (nx = -1), (ny = 0);
    else if (ny > 0) (nx = -nx), (ny = -ny);
    const cx = (x1 + x2) / 2 + nx * bend, cy = (y1 + y2) / 2 + ny * bend;
    // 시작·끝은 점 테두리에서, 곡선이 나가는 방향으로
    const edge = (px: number, py: number, pad: number) => {
      const d = Math.hypot(cx - px, cy - py) || 1;
      return [px + ((cx - px) / d) * pad, py + ((cy - py) / d) * pad];
    };
    const [sx, sy] = edge(x1, y1, R + 3);
    const [ex, ey] = edge(x2, y2, R + 5);
    s += `<path d="M${sx},${sy} Q${cx},${cy} ${ex},${ey}" fill="none" stroke="#5f6368" stroke-width="2" marker-end="url(#${id})"/>`;
  }

  // 점
  for (const p of b.pts) {
    const st = STYLE[p.k];
    const fs = (p.t.length > 2 ? 10 : 12) + (R > 14 ? 2 : 0);
    if (p.hi) s += `<circle cx="${x(p.f)}" cy="${y(p.s)}" r="${R + 7}" fill="#fde293" stroke="#f9ab00" stroke-width="3"/>`;
    if (p.ghost && p.ring) {
      s += `<circle cx="${x(p.f)}" cy="${y(p.s)}" r="${R + 5}" fill="none" stroke="${st.stroke}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      continue;
    }
    if (p.ghost) {
      s += `<circle cx="${x(p.f)}" cy="${y(p.s)}" r="${R}" fill="#fff" stroke="${st.stroke === '#bdc1c6' ? '#5f6368' : st.stroke}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
      s += `<text x="${x(p.f)}" y="${y(p.s) + fs / 2.6}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${st.stroke}">${p.t}</text>`;
      continue;
    }
    s += `<circle cx="${x(p.f)}" cy="${y(p.s)}" r="${R}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>`;
    s += `<text x="${x(p.f)}" y="${y(p.s) + fs / 2.6}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${st.text}">${p.t}</text>`;
    if (p.tag)
      s += b.tagTop
        ? `<text x="${x(p.f)}" y="${y(p.s) - R - 5}" text-anchor="middle" font-size="12" font-weight="700" fill="#1a73e8" paint-order="stroke" stroke="#fff" stroke-width="4">${p.tag}</text>`
        : `<text x="${x(p.f) + R + 3}" y="${y(p.s) - R + 4}" font-size="12" font-weight="700" fill="#1a73e8" paint-order="stroke" stroke="#fff" stroke-width="4">${p.tag}</text>`;
  }

  return s + '</svg>';
}
