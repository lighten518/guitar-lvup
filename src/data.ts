// 카테고리(트랙)별 레슨 데이터. 트랙끼리는 동시에, 트랙 안에서는 순서대로.
import { kindStyle, type Board, type Kind, type Pt } from './diagram';
import type { Lick, TabNote } from './tab';

export interface Lesson {
  id: string;
  title: string;
  period?: string;
  goal: string;
  why?: string; // 이 레슨을 왜 하는지 한 줄
  reveal?: Reveal; // 발견: 질문 → 소리 비교 → 답
  visuals: (Board | string)[]; // string = HTML 그림
  lick?: Lick;
  techRef?: string; // 이 레슨의 릭에 필요한 테크닉 레슨 id
  routine: [number, string][]; // [분, 할 일]
  jams?: Jam[]; // 연습 배킹 (첫 번째가 기본)
  checks: string[];
  mission?: string; // 졸업 녹음 (통과 기준 맨 끝에 붙는다)
  aha: string;
  prereq?: string[];
  how?: string; // 테크닉 레슨: 하는 법
  fixed?: boolean; // 키를 바꿔도 그대로 두는 레슨
  stages?: Stage[]; // 핵심 레슨: 단계마다 머문다. checks는 단계 체크로 채워진다
}

/** 핵심 레슨의 한 단계 */
export interface Stage {
  name: string;
  period: string;
  todo: string[];
  check: string;
}

const st = (name: string, period: string, todo: string[], check: string): Stage => ({ name, period, todo, check });

export type Feel = 'rock' | 'pop' | 'shuffle' | 'ballad' | 'sixteen';
/** 배킹 한 벌: 코드는 마디마다 띄어 쓴다 */
export interface Jam {
  chords: string;
  bpm: number;
  feel: Feel;
}
const jam = (chords: string, bpm: number, feel: Feel): Jam => ({ chords, bpm, feel });

/** 배킹이 돌 때 지판에 보여 줄 것. a~b = 키 근음(6번줄) 프렛 기준 구간 */
export interface Follow {
  mode: 'shape' | 'third' | 'penta' | 'tones' | 'root';
  a: number;
  b: number;
  hint?: string; // 지판 옆 한 줄 (없으면 보기 방식 이름)
}
const fol = (mode: Follow['mode'], a: number, b: number, hint?: string): Follow => ({ mode, a, b, hint });
export const FOLLOW: Record<string, Follow> = {
  r1: fol('shape', -1, 5, '파워코드 근음'), c1: fol('shape', -3, 3), e1: fol('shape', -1, 5), r2: fol('shape', -1, 5, '부기 모양 R-3-5-6'),
  c2: fol('shape', -1, 5), r4: fol('shape', -1, 5, '반주용 코드 잡기'), e3: fol('root', -4, 3), e4: fol('root', -4, 3),
  c3: fol('third', -4, 5), n1: fol('third', -4, 9),
  l1: fol('penta', -4, 1), e5: fol('penta', -4, 1), n2: fol('penta', -4, 6), n3: fol('penta', 0, 9),
  p1: fol('shape', -1, 5, '위 세 줄'), p2: fol('shape', -1, 5), p3: fol('third', -4, 5, '7th의 3도 → 반 칸 위 다음 근음'),
  j1: fol('penta', -4, 1), j2: fol('shape', -1, 5, '1 e & a'), w1: fol('shape', -1, 5), w2: fol('penta', -4, 1, '코드톤에 착지'), w3: fol('penta', -4, 1),
  m1: fol('shape', -1, 5), m3: fol('shape', -1, 5), m2: fol('penta', -4, 1),
    f2: fol('tones', -4, 9), c4: fol('tones', -4, 3, '7th 코드톤'), r3: fol('tones', -4, 3, '잡는 모양'),
};
export const FOLLOW_DEFAULT = fol('tones', -1, 5);

/** 발견 카드의 한 걸음: 코드 c를 깔고 그림의 점 p(번호)를 친다. d = 박 수 */
export interface RevealStep {
  c?: string;
  p?: number[];
  d: number;
  up?: boolean;
  arp?: boolean;
}
export interface Reveal {
  q: string; // 던지는 질문
  a?: string; // 다 들은 뒤 열리는 답 (없으면 레슨의 aha)
  board?: Board;
  inst?: 'clean' | 'drive' | 'acoustic';
  bpm?: number;
  items: { label: string; steps: RevealStep[] }[];
}
/** 점 번호들을 하나씩 같은 길이로 */
const seq = (d: number, ...ps: number[]): RevealStep[] => ps.map((i) => ({ d, p: [i] }));
/** 스트로크 패턴: D 다운, U 업, . 쉼 */
const pat = (c: string, pattern: string, d: number): RevealStep[] =>
  [...pattern].map((ch) => (ch === '.' ? { d } : { d, c, up: ch === 'U' }));
const chords = (d: number, ...cs: string[]): RevealStep[] => cs.map((c) => ({ d, c }));

export interface Track {
  id: string;
  title: string;
  icon: string;
  minutes: number; // 오늘 연습에서 권장 시간
  lessons: Lesson[];
}

/* ---------------- 그림 도우미 ---------------- */

const p = (s: number, f: number, k: Kind, t: string, tag?: string): Pt => ({ s, f, k, t, tag });
const n = (at: number, s: number, f: number, k?: Kind, tech?: TabNote['tech']): TabNote => ({ at, s, f, k, tech });
const pc = (at: number, s: number, f: number): TabNote[] => [n(at, s, f, 'R'), n(at, s - 1, f + 2, '5')];

const ball = (k: Kind, t: string) => {
  const st = kindStyle(k);
  return `<span class="ball" style="background:${st.fill};border-color:${st.stroke};color:${st.text}">${t}</span>`;
};

/** 순서가 있는 단계 그림 */
const flow = (title: string, steps: [string, string][]) =>
  `<div class="pic"><div class="pic-title">${title}</div><div class="flow">${steps
    .map(([b, t], i) => `<div><span class="flow-n">${i + 1}</span><b>${b}</b><span>${t}</span></div>`)
    .join('<i>→</i>')}</div></div>`;

/** 스트로크 패턴: cells = ↓ ↑ · (· = 팔은 움직이되 줄은 안 침) */
const strum = (title: string, cells: string[], caption: string) => {
  const per = cells.length / 4;
  const label = (i: number) => (i % per === 0 ? String(i / per + 1) : per === 2 ? '&' : ['e', '&', 'a'][(i % per) - 1]);
  return `<div class="pic"><div class="pic-title">${title}</div>
    <div class="strum" style="grid-template-columns:repeat(${cells.length},1fr)">
      ${cells.map((c) => `<span class="cell ${c === '·' ? 'rest' : ''}">${c}</span>`).join('')}
      ${cells.map((_, i) => `<span class="cnt ${i % per === 0 ? 'beat' : ''}">${label(i)}</span>`).join('')}
    </div><div class="cap">${caption}</div></div>`;
};

/** 진행 패턴 카드 */
const prog = (name: string, nums: string, chords: string, note: string, home = '{A}') =>
  `<div class="prog"><b>${name}</b><span class="nums">${nums}</span><span class="chords">${home} 키: ${chords}</span><span class="note">${note}</span></div>`;

const NAT6: [string, number][] = [['E', 0], ['F', 1], ['G', 3], ['A', 5], ['B', 7], ['C', 8], ['D', 10], ['E', 12]];
const NAT5: [string, number][] = [['A', 0], ['B', 2], ['C', 3], ['D', 5], ['E', 7], ['F', 8], ['G', 10], ['A', 12]];

const MAJOR_BOX: Pt[] = [
  p(6, 2, 'p', 'F♯'), p(6, 5, 'R', 'A'), p(5, 2, 'p', 'B'), p(5, 4, 'p', 'C♯'),
  p(4, 2, 'p', 'E'), p(4, 4, 'p', 'F♯'), p(3, 2, 'R', 'A'), p(3, 4, 'p', 'B'),
  p(2, 2, 'p', 'C♯'), p(2, 5, 'p', 'E'), p(1, 2, 'p', 'F♯'), p(1, 5, 'R', 'A'),
];
/** A 메이저 펜타(= F♯ 마이너 펜타) 음을 이름과 함께. A는 근음으로 */
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const OPEN_PC: Record<number, number> = { 1: 4, 2: 11, 3: 7, 4: 2, 5: 9, 6: 4 };
const pentaPt = (s: number, f: number): Pt => {
  const pc = (OPEN_PC[s] + f) % 12;
  return p(s, f, pc === 9 ? 'R' : 'p', NOTE_NAMES[pc]);
};
const box = (rows: [number, number[]][]) => rows.flatMap(([s, fs]) => fs.map((f) => pentaPt(s, f)));
const POS1: [number, number[]][] = [[6, [2, 5]], [5, [2, 4]], [4, [2, 4]], [3, [2, 4]], [2, [2, 5]], [1, [2, 5]]];
const POS2: [number, number[]][] = [[6, [5, 7]], [5, [4, 7]], [4, [4, 7]], [3, [4, 6]], [2, [5, 7]], [1, [5, 7]]];
const POS3: [number, number[]][] = [[6, [7, 9]], [5, [7, 9]], [4, [7, 9]], [3, [6, 9]], [2, [7, 10]], [1, [7, 9]]];
const ALL3 = (() => {
  const seen = new Set<string>();
  return [...POS1, ...POS2, ...POS3].flatMap(([s, fs]) => fs.filter((f) => !seen.has(`${s}/${f}`) && seen.add(`${s}/${f}`)).map((f) => pentaPt(s, f)));
})();

/** 같은 박스, 집만 {F♯}(A 키의 6m)으로 */
const MINOR_BOX: Pt[] = box(POS1).map((q) => ({ ...q, k: (OPEN_PC[q.s] + q.f) % 12 === 6 ? 'R' : 'p' }));

/* ---------------- 트랙 ---------------- */

const USE_NAME: Record<string, string> = {
  r1: '파워 리프', r2: '부기 라인', e1: '3도에서 노래하기', c2: '코드톤 아르페지오', c3: '가이드 톤 멜로디',
  f2: 'A 아르페지오 사다리', l1: '록 솔로 착지 릭', r3: '발라드 아르페지오', j1: '레가토 런',
};

export const TRACKS: Track[] = [
  {
    id: 'fret',
    title: '지판',
    icon: '🗺️',
    minutes: 10,
    lessons: [
      {
        id: 'f1',
        fixed: true,
        title: '근음 지도',
        period: '1주',
        goal: '6번줄·5번줄에서 아무 음이나 2초 안에 찾는다',
        why: '근음 자리를 알아야 모든 모양의 출발점을 찾는다. 이 지판 지도 위에 나머지 레슨이 전부 올라간다.',
        reveal: {
          q: '6번줄 5프렛과 5번줄 개방현, 소리가 같을까?',
          a: '같은 소리다. 줄 사이가 5칸이라 6번줄 5프렛 = 5번줄 개방. 4번줄 7프렛은 정확히 한 옥타브 위. 지판은 같은 음이 반복되는 지도다.',
          board: { from: 0, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 0, 'R', 'A'), p(4, 7, 'R', 'A')] },
          items: [
            { label: '6번줄 5프렛', steps: seq(2, 0) },
            { label: '5번줄 개방', steps: seq(2, 1) },
            { label: '4번줄 7프렛', steps: seq(2, 2) },
          ],
        },
        visuals: [
          {
            title: '6번줄 · 5번줄 자연음',
            from: 0,
            to: 12,
            pts: [...NAT6.map(([nm, f]) => p(6, f, 'n', nm)), ...NAT5.map(([nm, f]) => p(5, f, 'n', nm))],
          },
          {
            title: '같은 음은 5번줄에서 5칸 왼쪽',
            from: 2,
            to: 10,
            pts: [p(6, 8, 'R', 'C'), p(5, 3, 'R', 'C'), p(6, 10, 'R', 'D'), p(5, 5, 'R', 'D')],
            arrows: [[0, 1], [2, 3]],
          },
          {
            title: '옥타브는 두 줄 위, 2칸 오른쪽',
            from: 2,
            to: 6,
            pts: [p(6, 3, 'R', 'G'), p(4, 5, 'R', 'G'), p(5, 3, 'R', 'C'), p(3, 5, 'R', 'C')],
            arrows: [[0, 1], [2, 3]],
          },
        ],
        routine: [
          [3, '6번줄 자연음을 말하면서 왕복'],
          [3, '5번줄 자연음을 말하면서 왕복'],
          [4, '같은 음을 6번줄 ↔ 5번줄, 옥타브까지'],
        ],
        checks: ['6번줄 자연음 암기', '5번줄 자연음 암기', '음 이름 → 두 줄에서 2초 안에', '옥타브 자리까지'],
        aha: '6번줄과 5번줄은 5칸 차이. 두 줄이 5반음 간격으로 조율되어 있어서.',
      },
      {
        id: 'n1',
        title: '한 줄 위의 코드톤',
        period: '1~2주',
        goal: '한 줄 위에서 코드톤을 따라 가로로 움직인다',
        why: '박스(세로)만 쓰면 줄을 건너기만 한다. 한 줄 위에서 가로로 움직이면 노래처럼 미끄러지는 프레이즈가 나온다.',
        reveal: {
          q: '같은 R-3-5, 세로로 칠 때와 한 줄로 칠 때 무엇이 다를까?',
          a: '세로로 치면 끊어진 계단, 한 줄로 치면 미끄러지는 노래. 한 줄 위에선 칸 수가 곧 도수다: 4칸 장3도, 7칸 5도, 12칸 옥타브.',
          board: { from: 1, to: 14, pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E'), p(3, 2, 'R', 'A'), p(3, 6, '3', 'C♯'), p(3, 9, '5', 'E'), p(3, 14, 'R', 'A')] },
          inst: 'clean',
          bpm: 70,
          items: [
            { label: '세로로', steps: [{ d: 1, c: '{A}', p: [0] }, ...seq(1, 1, 2), { d: 1, p: [0] }] },
            { label: '한 줄로', steps: [{ d: 1, c: '{A}', p: [3] }, ...seq(1, 4, 5, 6)] },
          ],
        },
        visuals: [
          {
            title: '한 줄 위의 {A}: 간격이 곧 도수',
            caption: '장3도 4칸 · 단3도 3칸 · 5도 7칸 · 옥타브 12칸',
            from: 1,
            to: 11,
            pts: [p(3, 2, 'R', 'A'), p(3, 6, '3', 'C♯'), p(3, 9, '5', 'E')],
          },
          {
            title: '진행의 3도를 한 줄로 (2번줄)',
            caption: '① → ② → ③ → ④. 손은 가로로만 움직인다',
            tagTop: true,
            from: 6,
            to: 15,
            pts: [p(2, 14, '3', 'C♯', '①A'), p(2, 10, 'm3', 'A', '②F♯m'), p(2, 7, '3', 'F♯', '③D'), p(2, 9, '3', 'G♯', '④E')],
          },
        ],
        lick: {
          key: 'A',
          title: '1번줄 하나로 진행 따라가기',
          caption: '줄은 1번줄 하나. 코드가 바뀔 때마다 손이 가로로 미끄러집니다.',
          slotsPerBar: 4,
          bars: 4,
          chords: [[0, 'A'], [4, 'F♯m'], [8, 'D'], [12, 'E']],
          notes: [
            n(0, 1, 5, 'R'), n(1, 1, 9, '3'), n(2, 1, 12, '5', 's'), n(3, 1, 9, '3'),
            n(4, 1, 9, '5'), n(5, 1, 5, 'm3'), n(6, 1, 2, 'R'), n(7, 1, 5, 'm3'),
            n(8, 1, 2, '3'), n(9, 1, 5, '5'), n(10, 1, 10, 'R', 's'), n(11, 1, 5, '5'),
            n(12, 1, 4, '3'), n(13, 1, 7, '5'), n(14, 1, 12, 'R', 's'), n(15, 1, 7, '5'),
          ],
        },
        techRef: 't5',
        routine: [
          [3, '3번줄에서 {A}의 R-3-5-R 왕복 (칸 수를 말하면서)'],
          [4, '2번줄 3도 라인을 배킹에 맞춰'],
          [3, '1번줄 릭'],
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 70, 'ballad')],
        checks: ['칸 수만 보고 3도·5도를 찾는다', '2번줄 3도 라인을 배킹에 맞춰', '1번줄 릭을 끊기지 않고'],
        mission: '배킹 위에서 한 줄만 써서 즉흥 1분',
        aha: '한 줄 위에서는 도수가 거리다. 4칸이면 장3도, 7칸이면 5도.',
      },
      {
        id: 'f2',
        title: '넥 전체로 넓히기',
        period: '2주',
        goal: '같은 코드를 4곳 이상에서 짚는다',
        why: '한 자리만 알면 솔로가 그 상자에 갇힌다. 같은 코드를 네 곳에서 찾으면 넥 어디서든 이어서 친다.',
        reveal: {
          q: '같은 {A}를 넥 네 곳에서 치면 소리가 어떻게 다를까?',
          a: '6번줄 자리만 낮고, 나머지 세 자리의 근음은 똑같은 높이의 {A}다. 같은 소리를 손 편한 곳에서 골라 치면 된다. 그래서 넥은 넓어도 외울 건 적다.',
          board: {
            from: 1,
            to: 14,
            pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E'), p(5, 12, 'R', 'A'), p(4, 11, '3', 'C♯'), p(4, 14, '5', 'E'), p(4, 7, 'R', 'A'), p(3, 6, '3', 'C♯'), p(3, 9, '5', 'E'), p(3, 2, 'R', 'A'), p(2, 2, '3', 'C♯'), p(2, 5, '5', 'E')],
          },
          inst: 'clean',
          items: [
            { label: '6번줄 근음', steps: seq(0.5, 0, 1, 2, 1) },
            { label: '5번줄 근음', steps: seq(0.5, 3, 4, 5, 4) },
            { label: '4번줄 근음', steps: seq(0.5, 6, 7, 8, 7) },
            { label: '3번줄 근음', steps: seq(0.5, 9, 10, 11, 10) },
          ],
        },
        prereq: ['f1', 'c1'],
        visuals: [
          {
            title: '{A}, 네 자리',
            from: 1,
            to: 14,
            pts: [
              p(3, 2, 'R', 'A'), p(2, 2, '3', 'C♯'), p(2, 5, '5', 'E'),
              p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E'),
              p(4, 7, 'R', 'A'), p(3, 6, '3', 'C♯'), p(3, 9, '5', 'E'),
              p(5, 12, 'R', 'A'), p(4, 11, '3', 'C♯'), p(4, 14, '5', 'E'),
            ],
          },
          {
            title: '3번줄 근음만 예외: B줄에선 1칸 오른쪽',
            caption: '장3도 같은 프렛 · 단3도 1칸 왼쪽 · 5도 3칸 오른쪽',
            from: 3,
            to: 9,
            pts: [p(3, 5, 'R', 'R'), p(2, 4, 'm3', '♭3'), p(2, 5, '3', '3'), p(2, 8, '5', '5')],
          },
          {
            title: '3도 라인을 한 옥타브 위로',
            caption: '3도로 잇기의 라인을 1·2번줄로. B줄 예외로 찾는 자리. ① → ② → ③ → ④, 코드가 바뀌는 1박에',
            from: 4,
            to: 10,
            pts: [p(1, 9, '3', 'C♯', '①A'), p(1, 5, 'm3', 'A', '②F♯m'), p(2, 7, '3', 'F♯', '③D'), p(2, 9, '3', 'G♯', '④E')],
          },
        ],
        lick: {
          key: 'A',
          title: '{A} 아르페지오 사다리',
          caption: '같은 R-3-5를 두 자리로 이어서 올라갔다 내려옵니다.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'A']],
          notes: [
            n(0, 6, 5, 'R'), n(1, 5, 4, '3'), n(2, 5, 7, '5'), n(3, 4, 7, 'R'), n(4, 3, 6, '3'), n(5, 3, 9, '5'), n(6, 2, 10, 'R', 'v'),
            n(8, 2, 10, 'R'), n(9, 3, 9, '5'), n(10, 3, 6, '3'), n(11, 4, 7, 'R'), n(12, 5, 7, '5'), n(13, 5, 4, '3'), n(14, 6, 5, 'R'),
          ],
        },
        techRef: 't6',
        routine: [],
        stages: [
          st('보기', '3~4일', ['배킹 없이 {A} 네 자리를 짚으며 "근음은 몇 번줄" 말하기', '4·3번줄 근음은 옥타브로 찾기', 'B줄 예외 모양 확인'], '{A} 네 자리를 안 보고 찾는다 (B줄 예외 포함)'),
          st('진행 위에서', '1주', ['원코드 {A} 배킹 60 BPM', '사다리 릭 올라갔다 내려오기', '익숙해지면 80 BPM'], '사다리 릭을 끊김 없이'),
          st('변주', '1주', ['{D}, {E}도 네 자리', '{A}–{D}–{E}를 한 자리 안에서 → 다음 자리로 옮겨서'], '{A}·{D}·{E} 각각 4곳'),
          st('자유', '1주', ['원코드 배킹 위에서 네 자리를 오가며 즉흥', '{A}–{F♯m}–{D}–{E} 배킹에서 한 옥타브 위 3도 라인으로 끝내기'], '자리를 두 번 이상 바꿔도 안 끊긴다'),
        ],
        jams: [jam('{A}', 70, 'ballad'), jam('{A} {D} {E}', 70, 'ballad'), jam('{A} {F♯m} {D} {E}', 70, 'ballad')],
        checks: [],
        mission: '원코드 배킹 위에서 {A}를 네 자리 오가는 즉흥 1분',
        aha: '지판은 같은 모양이 대각선으로 반복되는 지도.',
      },
      {
        id: 'n2',
        title: '펜타 박스 잇기',
        period: '2주',
        goal: '메이저 박스 옆의 박스 둘을 더해 세 박스를 하나로 쓴다',
        why: '박스 하나에 머물면 음역이 좁다. 박스를 이으면 같은 소리로 넥 전체를 오간다.',
        reveal: {
          q: '박스 하나 안에서만 치면? 박스를 건너가면?',
          a: '박스 안에서는 제자리를 맴돌고, 박스를 건너면 같은 음들로 한 옥타브 위까지 올라간다. 박스는 따로 외우는 방이 아니라 하나의 복도.',
          board: {
            from: 1,
            to: 11,
            pts: [p(3, 2, 'R', 'A'), p(3, 4, 'p', 'B'), p(2, 2, 'p', 'C♯'), p(2, 5, 'p', 'E'), p(1, 2, 'p', 'F♯'), p(1, 5, 'R', 'A'), p(3, 6, 'p', 'C♯'), p(2, 7, 'p', 'F♯'), p(2, 10, 'R', 'A'), p(1, 9, 'p', 'C♯'), p(1, 7, 'p', 'B')],
          },
          inst: 'clean',
          bpm: 100,
          items: [
            { label: '박스 ① 안에서', steps: [{ d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 2, 3, 4, 5, 4, 3)] },
            { label: '박스를 건너서', steps: [{ d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 6, 3, 7, 8, 10, 9)] },
          ],
        },
        visuals: [
          { title: '박스 ① · {A} 메이저 펜타', caption: '검은 점 {A}가 집. {F♯m} 마이너 펜타와 같은 음이지만, {A} 곡에선 {A}로 돌아온다', from: 1, to: 6, pts: box(POS1) },
          { title: '박스 ② · {A} 메이저 펜타', from: 3, to: 8, pts: box(POS2) },
          { title: '박스 ③ · {A} 메이저 펜타', from: 5, to: 11, pts: box(POS3) },
          { title: '셋을 이으면 (같은 음 = 같은 점)', caption: '옆 박스의 오른쪽 줄이 다음 박스의 왼쪽 줄이 된다', from: 1, to: 11, pts: ALL3 },
        ],
        lick: {
          key: 'A',
          title: '박스를 건너는 라인',
          caption: '줄마다 마지막 음에서 미끄러져 다음 박스로 넘어갑니다. 내려올 땐 그 길을 거꾸로.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'A']],
          notes: [
            n(0, 3, 2, 'R'), n(1, 3, 4), n(2, 3, 6, '3', 's'), n(3, 2, 5, '5'), n(4, 2, 7), n(5, 2, 10, 'R', 's'), n(6, 1, 9, '3'), n(7, 1, 7),
            n(8, 1, 9, '3'), n(9, 2, 10, 'R'), n(10, 2, 7), n(11, 2, 5, '5'), n(12, 3, 6, '3'), n(13, 3, 4), n(14, 3, 2, 'R', 'v'),
          ],
        },
        techRef: 't5',
        routine: [
          [3, '박스 ② · ③을 각각 오르내리기'],
          [4, '박스 ① → ② → ③ 이어서 올라갔다 내려오기'],
          [3, '원코드 배킹 위에서 세 박스를 오가며 즉흥'],
        ],
        jams: [jam('{A}', 80, 'ballad'), jam('{A} {F♯m} {D} {E}', 80, 'ballad')],
        checks: ['박스 ②·③을 안 보고 친다', '세 박스를 끊기지 않고 잇는다', '즉흥 중에 박스를 2번 이상 넘어간다'],
        mission: '원코드 배킹 위에서 세 박스를 오가는 즉흥 1분',
        aha: '박스는 다섯 개의 방이 아니라 하나의 긴 복도. 문만 알면 어디든 간다.',
      },
      {
        id: 'n3',
        title: '대각선 런',
        period: '2주',
        goal: '줄마다 세 음씩 올라가며 넥 아래에서 위까지 한 번에 간다',
        why: '박스를 넘을 때 끊기는 걸 없애는 길. 한 번의 런으로 낮은 음에서 높은 음까지 솔로를 끌어올린다.',
        reveal: {
          q: '넥 아래에서 위까지, 한 번에 갈 수 있을까?',
          board: {
            from: 4,
            to: 15,
            pts: [p(6, 5, 'R', 'A'), p(6, 7, 'p', 'B'), p(6, 9, '3', 'C♯'), p(5, 7, '5', 'E'), p(5, 9, 'p', 'F♯'), p(5, 12, 'R', 'A'), p(4, 9, 'p', 'B'), p(4, 11, '3', 'C♯'), p(4, 14, '5', 'E'), p(3, 11, 'p', 'F♯'), p(3, 14, 'R', 'A'), p(2, 14, '3', 'C♯')],
          },
          inst: 'clean',
          bpm: 110,
          items: [{ label: '대각선 런', steps: [{ d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10), { d: 3, p: [11] }] }],
        },
        visuals: [
          {
            title: '대각선 길: 줄마다 세 음, 한 줄 오를 때 2칸씩 위로',
            caption: '{A}에서 시작해 {C♯}(3도)에 도착',
            from: 4,
            to: 15,
            pts: [
              p(6, 5, 'R', 'A'), p(6, 7, 'p', 'B'), p(6, 9, '3', 'C♯'),
              p(5, 7, '5', 'E'), p(5, 9, 'p', 'F♯'), p(5, 12, 'R', 'A'),
              p(4, 9, 'p', 'B'), p(4, 11, '3', 'C♯'), p(4, 14, '5', 'E'),
              p(3, 11, 'p', 'F♯'), p(3, 14, 'R', 'A'), p(2, 14, '3', 'C♯'),
            ],
          },
        ],
        lick: {
          key: 'A',
          title: '대각선 런',
          caption: '얼터네이트 피킹으로 고르게. 마지막 3도에서 비브라토로 노래합니다.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'A']],
          notes: [
            n(0, 6, 5, 'R'), n(1, 6, 7), n(2, 6, 9, '3'), n(3, 5, 7, '5'), n(4, 5, 9), n(5, 5, 12, 'R'), n(6, 4, 9), n(7, 4, 11, '3'),
            n(8, 4, 14, '5'), n(9, 3, 11), n(10, 3, 14, 'R'), n(12, 2, 14, '3', 'v'),
          ],
        },
        techRef: 't2',
        routine: [
          [3, '대각선 길을 천천히 (손가락 번호 고정)'],
          [4, '메트로놈 60 → 80으로 런'],
          [3, '배킹 위에서 런으로 올라가 즉흥으로 내려오기'],
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 80, 'ballad')],
        checks: ['런을 80 BPM 8분음표로', '내려오는 길도 친다', '런 끝의 3도에서 다른 박스로 이어 간다'],
        mission: '배킹 위에서 넥 아래 → 위 → 아래로 즉흥 1분',
        aha: '대각선으로 가면 한 번의 런으로 넥 전체가 이어진다.',
      },
    ],
  },
  {
    id: 'chord',
    title: '코드톤',
    icon: '🎯',
    minutes: 10,
    lessons: [
      {
        id: 'c1',
        title: 'R-3-5 모양',
        period: '1~2주',
        goal: '근음을 짚으면 3도·5도가 바로 따라 나온다',
        why: '코드 하나를 근음·3도·5도 세 음으로 쪼개 보는 눈. 반주·솔로·멜로디가 전부 이 세 음 위에서 움직인다.',
        reveal: {
          q: '손가락 하나를 한 칸 옮기면 무슨 일이 생길까?',
          board: { from: 2, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 3, 'm3', 'C'), p(5, 7, '5', 'E')] },
          items: [
            { label: '{A}', steps: [{ d: 2, p: [0, 1, 3] }, ...seq(0.5, 0, 1, 3, 1)] },
            { label: '{Am}', steps: [{ d: 2, p: [0, 2, 3] }, ...seq(0.5, 0, 2, 3, 2)] },
          ],
        },
        prereq: ['f1'],
        visuals: [
          {
            title: '외울 모양은 이것 하나',
            caption: '근음 한 줄 아래 → 장3도 1칸 왼쪽 · 단3도 2칸 왼쪽 · 5도 2칸 오른쪽',
            from: 2,
            to: 8,
            pts: [p(6, 5, 'R', 'R'), p(5, 3, 'm3', '♭3'), p(5, 4, '3', '3'), p(5, 7, '5', '5')],
          },
          { title: '{A} · 6번줄 근음', from: 3, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E')] },
          { title: '{D} · 5번줄 근음 (한 줄 위로 그대로)', from: 3, to: 8, pts: [p(5, 5, 'R', 'D'), p(4, 4, '3', 'F♯'), p(4, 7, '5', 'A')] },
          { title: '{E} · 5번줄 근음', from: 5, to: 10, pts: [p(5, 7, 'R', 'E'), p(4, 6, '3', 'G♯'), p(4, 9, '5', 'B')] },
        ],
        routine: [],
        stages: [
          st('보기', '2~3일', ['메트로놈 없이 {A}·{D}·{E}를 짚으며 "근음 · 3도 · 5도" 소리 내 말하기', '6번줄 근음 · 5번줄 근음 두 자리 모두'], '근음을 짚으면 3도·5도 자리가 1초 안에 떠오른다'),
          st('진행 위에서', '1주', ['{A}–{D}–{E} 배킹 60 BPM', '코드마다 R-3-5-3, 4분음표 고정', '익숙해지면 70 BPM'], '{A}–{D}–{E}, 70 BPM 끊김 없이'),
          st('변주', '3~4일', ['순서 바꾸기: 5-3-R, R-5-3-5', '8분음표로', '{Am}–{Dm}–{Em}: 3도만 한 칸 내리기'], '순서·리듬을 바꿔도, 마이너로 바꿔도 안 끊긴다'),
          st('자유', '3~4일', ['같은 배킹 위에서 R·3·5만으로 즉흥', '리듬과 자리는 마음대로'], 'R·3·5만으로 1분이 음악처럼 들린다'),
        ],
        jams: [jam('{A} {D} {E}', 60, 'ballad'), jam('{Am} {Dm} {Em}', 60, 'ballad')],
        checks: [],
        aha: '메이저와 마이너는 3도 한 칸 차이. 손가락 하나로 밝음이 어둠이 된다.',
      },
      {
        id: 'c2',
        title: '한 자리에서 진행 따라가기',
        period: '1~2주',
        goal: '{A}–{F♯m}–{D}–{E}를 한 자리에서 따라간다',
        why: '실제 곡은 코드가 계속 바뀐다. 손을 크게 옮기지 않고 따라가야 반주도 솔로도 끊기지 않는다.',
        reveal: {
          q: '네 코드를 치는데, 손이 거의 안 움직인다?',
          board: {
            from: 1,
            to: 10,
            pts: [p(6, 5, 'n', 'A'), p(5, 4, 'n', 'C♯'), p(5, 7, 'n', 'E'), p(4, 4, 'n', 'F♯'), p(3, 2, 'n', 'A'), p(3, 6, 'n', 'C♯'), p(5, 5, 'n', 'D'), p(4, 7, 'n', 'A'), p(4, 6, 'n', 'G♯'), p(4, 9, 'n', 'B')],
          },
          inst: 'clean',
          items: [
            { label: '코드로', steps: chords(2, '{A}', '{F♯m}', '{D}', '{E}') },
            {
              label: '한 자리에서 펼치기',
              steps: [
                { d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 2, 1),
                { d: 0.5, c: '{F♯m}', p: [3] }, ...seq(0.5, 4, 5, 4),
                { d: 0.5, c: '{D}', p: [6] }, ...seq(0.5, 3, 7, 3),
                { d: 0.5, c: '{E}', p: [2] }, ...seq(0.5, 8, 9, 8),
              ],
            },
          ],
        },
        prereq: ['c1'],
        visuals: [
          { title: '{A} · 6번줄 근음', from: 1, to: 9, pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E')] },
          { title: '{F♯m} · 4번줄 근음 (모양은 같다)', caption: '6번줄 {F♯}의 옥타브 = 두 줄 위, 2칸 오른쪽 (근음 지도에서 배운 자리)', from: 1, to: 9, pts: [p(4, 4, 'R', 'F♯'), p(3, 2, 'm3', 'A'), p(3, 6, '5', 'C♯')] },
          { title: '{D} · 5번줄 근음', from: 1, to: 9, pts: [p(5, 5, 'R', 'D'), p(4, 4, '3', 'F♯'), p(4, 7, '5', 'A')] },
          { title: '{E} · 5번줄 근음', from: 1, to: 9, pts: [p(5, 7, 'R', 'E'), p(4, 6, '3', 'G♯'), p(4, 9, '5', 'B')] },
        ],
        lick: {
          key: 'A',
          title: '코드톤 아르페지오',
          caption: '코드마다 R-3-5-3. 한 자리에서 손이 거의 움직이지 않습니다.',
          slotsPerBar: 4,
          bars: 4,
          chords: [[0, 'A'], [4, 'F♯m'], [8, 'D'], [12, 'E']],
          notes: [
            n(0, 6, 5, 'R'), n(1, 5, 4, '3'), n(2, 5, 7, '5'), n(3, 5, 4, '3'),
            n(4, 4, 4, 'R'), n(5, 3, 2, '3'), n(6, 3, 6, '5'), n(7, 3, 2, '3'),
            n(8, 5, 5, 'R'), n(9, 4, 4, '3'), n(10, 4, 7, '5'), n(11, 4, 4, '3'),
            n(12, 5, 7, 'R'), n(13, 4, 6, '3'), n(14, 4, 9, '5'), n(15, 4, 6, '3'),
          ],
        },
        techRef: 't4',
        routine: [
          [2, '근음 자리부터 확인'],
          [5, '배킹에 맞춰 코드마다 R-3-5-3'],
          [3, '1박엔 근음, 3박엔 3도만'],
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 70, 'ballad'), jam('{A} {E} {F♯m} {D}', 70, 'ballad')],
        checks: ['4바퀴 끊김 없이', '코드를 보면 근음 줄이 바로', '80 BPM'],
        mission: '{A}–{F♯m}–{D}–{E} 배킹 위에서 아르페지오 4바퀴',
        aha: '어디서 잡을지는 내가 고른다. 기준은 "지금 손 근처".',
      },
      {
        id: 'c3',
        title: '3도로 잇기',
        period: '1주',
        goal: '코드가 바뀌는 순간 3도로 착지한다',
        why: '코드가 바뀌는 순간 3도를 짚으면 진행을 "알고 치는" 소리가 난다. 즉흥이 아무 음이 아니라 노래가 되는 핵심.',
        reveal: {
          q: '같은 진행 위에서 한 음씩만 친다. 근음을 이으면? 3도를 이으면?',
          a: '근음만 이으면 베이스처럼 들리고, 3도만 이으면 멜로디가 된다. 코드 진행 안에 멜로디가 이미 숨어 있다.',
          board: {
            from: 1,
            to: 8,
            pts: [p(4, 7, 'R', 'A'), p(3, 6, '3', 'C♯'), p(4, 4, 'n', 'F♯'), p(3, 2, 'm3', 'A'), p(5, 5, 'R', 'D'), p(5, 7, 'R', 'E'), p(4, 6, '3', 'G♯')],
          },
          bpm: 70,
          items: [
            { label: '근음 라인', steps: [{ d: 2, c: '{A}', p: [0] }, { d: 2, c: '{F♯m}', p: [2] }, { d: 2, c: '{D}', p: [4] }, { d: 2, c: '{E}', p: [5] }] },
            { label: '3도 라인', steps: [{ d: 2, c: '{A}', p: [1] }, { d: 2, c: '{F♯m}', p: [3] }, { d: 2, c: '{D}', p: [2] }, { d: 2, c: '{E}', p: [6] }] },
          ],
        },
        prereq: ['c2'],
        visuals: [
          {
            title: '3도 라인',
            caption: '② ③ ④는 진행 따라가기에서 친 R-3-5의 3도 그대로. ①은 6번줄 {A}의 옥타브(두 줄 위, 2칸 오른쪽) 모양의 3도. 코드가 바뀌는 1박에',
            from: 1,
            to: 7,
            pts: [p(3, 6, '3', 'C♯', '①A'), p(3, 2, 'm3', 'A', '②F♯m'), p(4, 4, '3', 'F♯', '③D'), p(4, 6, '3', 'G♯', '④E')],
          },
        ],
        lick: {
          key: 'A',
          title: '가이드 톤 멜로디',
          caption: '3도만 이으면 멜로디가 됩니다. {D}로 갈 때 2칸 아래에서 미끄러져 들어갑니다.',
          slotsPerBar: 4,
          bars: 4,
          chords: [[0, 'A'], [4, 'F♯m'], [8, 'D'], [12, 'E']],
          notes: [n(0, 3, 6, '3', 'v'), n(4, 3, 2, '3'), n(7, 4, 2), n(8, 4, 4, '3', 's'), n(12, 4, 6, '3', 'v')],
        },
        techRef: 't5',
        routine: [],
        stages: [
          st('보기', '2~3일', ['배킹 없이 3도 라인의 네 음을 짚으며 "{A}의 3도 {C♯}"처럼 말하기', '한 음씩 노래로 따라 부르기'], '네 코드의 3도 자리를 안 보고 짚는다'),
          st('진행 위에서', '1주', ['{A}–{F♯m}–{D}–{E} 70 BPM', '코드가 바뀌는 1박에 3도 하나, 길게', '근음 라인과 한 바퀴씩 번갈아'], '네 코드 모두 1박을 놓치지 않는다'),
          st('변주', '1주', ['3도 2박 + 나머지 2박 자유', '3도에 슬라이드·벤딩으로 들어가기', '5도 라인으로 바꿔 쳐보고 소리 비교'], '앞에 다른 음을 붙여도 1박엔 3도'),
          st('자유', '1주', ['즉흥하다가 코드가 바뀔 때만 3도로 착지', '가이드 톤 멜로디를 노래하며 치기'], '즉흥 중 코드가 바뀔 때마다 3도에 착지'),
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 70, 'ballad')],
        checks: [],
        mission: '{A}–{F♯m}–{D}–{E} 위에서 가이드 톤 멜로디 + 즉흥 1분',
        aha: '근음 라인은 베이스, 3도 라인은 노래.',
      },
      {
        id: 'c4',
        title: '7th 코드 색깔 (왕도 진행)',
        period: '2주',
        goal: '{Dmaj7}–{E7}–{C♯m7}–{F♯m7}을 아르페지오로 그린다',
        why: '발라드·J-pop의 촉촉한 색은 7th 코드에서 나온다. R-3-5에 한 음만 더하면 그 색이 난다.',
        reveal: {
          q: '코드에 음 하나만 더하면 무엇이 달라질까?',
          inst: 'acoustic',
          bpm: 70,
          items: [
            { label: '{D} → {Dmaj7}', steps: chords(3, '{D}', '{Dmaj7}') },
            { label: '{E} → {E7}', steps: chords(3, '{E}', '{E7}') },
            { label: '{E7} 다음엔?', steps: chords(3, '{E7}', '{A}') },
          ],
          a: '장7도는 아련하고, ♭7은 다음 코드로 가고 싶어 한다. {E7} 다음에 {A}가 나오면 "도착"한 느낌. 발라드의 촉촉한 색과 진행의 끌림이 이 한 음에서 나온다.',
        },
        prereq: ['c2'],
        visuals: [
          {
            title: '{Dmaj7} · 4',
            caption: '장7도 = 근음에서 두 줄 아래, 1칸 오른쪽 (♭7보다 반음 위)',
            from: 3,
            to: 8,
            pts: [p(5, 5, 'R', 'D'), p(4, 4, '3', 'F♯'), p(4, 7, '5', 'A'), p(3, 6, 'M7', 'C♯')],
          },
          {
            title: '{E7} · 5',
            caption: '♭7 = 근음에서 두 줄 아래, 같은 프렛',
            from: 5,
            to: 10,
            pts: [p(5, 7, 'R', 'E'), p(4, 6, '3', 'G♯'), p(4, 9, '5', 'B'), p(3, 7, 'b7', 'D')],
          },
          { title: '{C♯m7} · 3m', from: 1, to: 7, pts: [p(5, 4, 'R', 'C♯'), p(4, 2, 'm3', 'E'), p(4, 6, '5', 'G♯'), p(3, 4, 'b7', 'B')] },
          { title: '{F♯m7} · 6m', from: 0, to: 5, pts: [p(6, 2, 'R', 'F♯'), p(5, 0, 'm3', 'A'), p(5, 4, '5', 'C♯'), p(4, 2, 'b7', 'E')] },
        ],
        routine: [
          [5, '네 코드의 R-3-5-7 오르내리기'],
          [3, '왕도 진행 배킹에서 코드마다 아르페지오'],
          [2, '7도에 착지해 보고 3도와 느낌 비교'],
        ],
        jams: [jam('{Dmaj7} {E7} {C♯m7} {F♯m7}', 70, 'ballad')],
        checks: ['네 코드를 끊기지 않고', '배킹 한 바퀴를 아르페지오로', '장7도와 ♭7의 차이를 귀로'],
        aha: '장7도는 아련하고, ♭7은 다음 코드로 가고 싶어한다.',
      },
    ],
  },
  {
    id: 'ear',
    title: '귀',
    icon: '👂',
    minutes: 5,
    lessons: [
      {
        id: 'e1',
        title: '근음·3도·5도의 느낌',
        period: '3~4일',
        goal: '근음·3도·5도를 소리로 구분한다',
        why: '모양을 알아도 소리를 모르면 고를 수 없다. 세 음의 역할이 귀에 들어와야 나중에 "어디에 착지할지"를 고른다.',
        reveal: {
          q: '똑같은 음 하나, 아래 코드만 바꾸면?',
          a: '음은 혼자서는 뜻이 없다. 아래 코드가 역할을 정한다. {A} 위에선 노래하는 3도, {F♯m} 위에선 받쳐 주는 5도, {D} 위에선 아련한 7도.',
          board: { from: 9, to: 14, pts: [p(4, 11, 'n', 'C♯')] },
          bpm: 70,
          items: [
            { label: '{A} 위의 {C♯}', steps: [{ d: 4, c: '{A}', p: [0] }] },
            { label: '{F♯m} 위의 {C♯}', steps: [{ d: 4, c: '{F♯m}', p: [0] }] },
            { label: '{D} 위의 {C♯}', steps: [{ d: 4, c: '{D}', p: [0] }] },
          ],
        },
        visuals: [
          `<div class="pic">
            <div class="pic-title">각 음의 느낌</div>
            <div class="feel">
              <div>${ball('R', 'R')}<b>근음</b><span>쉰다</span></div>
              <div>${ball('3', '3')}<b>3도</b><span>노래한다</span></div>
              <div>${ball('5', '5')}<b>5도</b><span>받쳐준다</span></div>
            </div>
          </div>`,
          `<div class="pic">
            <div class="pic-title">같은 {C♯}, 다른 역할 ({A} 키)</div>
            <div class="same">
              ${ball('n', '{C♯}')}
              <span class="arrow">→</span>
              <div><span class="chord">{A}</span>${ball('3', '3도')}</div>
              <div><span class="chord">{F♯m}</span>${ball('5', '5도')}</div>
              <div><span class="chord">{C♯m}</span>${ball('R', '근음')}</div>
            </div>
          </div>`,
        ],
        lick: {
          key: 'A',
          title: '3도에서 노래하기',
          caption: 'R-3-5 레슨의 5번줄 근음 모양을 한 옥타브 위 {A}로 옮긴 자리. 3도({C♯})에 비브라토를 걸어 노래하고, 근음({A})에서 쉽니다.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'A']],
          notes: [
            n(0, 4, 14, '5'), n(2, 4, 12), n(4, 4, 11, '3', 'v'),
            n(8, 4, 14, '5'), n(9, 4, 12), n(10, 4, 11, '3'), n(12, 5, 12, 'R', 'v'),
          ],
        },
        techRef: 't3',
        routine: [
          [3, '원코드 배킹 위에서 R·3·5를 4마디씩 길게'],
          [2, '{A} ↔ {F♯m} 배킹에서 {C♯}만 계속'],
        ],
        jams: [jam('{A}', 60, 'ballad'), jam('{A} {F♯m}', 60, 'ballad')],
        checks: ['3도와 5도의 차이를 말로', '{A}와 {F♯m} 위의 {C♯}이 다르게 들림', '근음 → 3도를 노래로'],
        aha: '근음은 쉬고, 3도는 노래하고, 5도는 받친다.',
      },
      {
        id: 'e2',
        fixed: true,
        title: '귀로 키 찾기',
        period: '1~2주',
        goal: '노래를 듣고 키(집 음)를 찾는다',
        why: '곡을 치려면 키부터 알아야 한다. 키를 찾아 키 칸만 맞추면 이 사이트의 모든 그림이 그 곡에 맞춰진다.',
        reveal: {
          q: '같은 진행, 마지막 코드만 다르게. 어디서 "끝났다"고 느껴질까?',
          a: 'A로 끝날 때만 집에 돌아온 느낌이 난다. 그 "집"이 키다. 귀는 이미 키를 알고 있었다.',
          bpm: 90,
          items: [
            { label: '…→ A', steps: chords(2, 'A', 'E', 'F♯m', 'D', 'E').concat(chords(4, 'A')) },
            { label: '…→ E', steps: chords(2, 'A', 'E', 'F♯m', 'D', 'A').concat(chords(4, 'E')) },
            { label: '…→ D', steps: chords(2, 'A', 'E', 'F♯m', 'A', 'E').concat(chords(4, 'D')) },
          ],
        },
        prereq: ['f1'],
        visuals: [
          flow('귀로 찾기', [
            ['노래 틀기', '후렴 끝부분'],
            ['집 음 흥얼거리기', '가장 "끝난" 느낌의 음'],
            ['6번줄에서 찾기', '흥얼거린 음과 같은 음'],
            ['밝음 / 어두움', '메이저인지 마이너인지'],
          ]),
          `<div class="pic"><div class="pic-title">악보로 확인하기: 코드 가족</div>
            <!--family-->
            <div class="cap">첫·끝 코드 → 이 표의 한 줄에 다 들어가는지 → 끝에 7이 붙은 코드(E7)는 집으로 가고 싶은 코드 → 그 다음 코드가 집 (E7 → A)</div></div>`,
          flow('찾은 키로 치기', [
            ['키 찾기', '마이너 곡이면 그 줄의 6m이 집'],
            ['왼쪽 위 키 칸', '찾은 키(메이저 쪽)를 고른다'],
            ['모든 레슨이 그 키로', '그림·탭·진행이 바뀐다'],
            ['곡 위에서 치기', '배킹 한 번, 솔로 한 번'],
          ]),
        ],
        routine: [
          [3, '좋아하는 곡 1곡: 집 음 흥얼거리고 6번줄에서 찾기'],
          [2, '코드 악보로 확인하고, 키 칸을 그 키로 맞추기'],
        ],
        checks: ['3곡의 키를 귀로 찾았다', '찾은 키를 악보로 확인했다', '마이너 곡이면 짝꿍 메이저 키를 찾는다 (F♯m → A)', '키 칸을 맞추고 그 곡 위에서 R-3-5를 쳤다'],
        aha: '곡이 끝나는 마지막 음이 대부분 집이다.',
      },
      {
        id: 'e3',
        title: '베이스 따라가기',
        period: '1~2주',
        goal: '노래의 베이스(근음) 움직임을 6·5번줄로 따라 친다',
        why: '진행을 알아듣는 가장 쉬운 길은 베이스. 베이스만 따라가도 코드가 어디로 가는지 들린다.',
        reveal: {
          q: '코드 진행이 안 들릴 때, 무엇부터 들어야 할까?',
          board: { from: 1, to: 8, pts: [p(6, 5, 'R', 'A'), p(6, 2, 'R', 'F♯'), p(5, 5, 'R', 'D'), p(5, 7, 'R', 'E')] },
          inst: 'clean',
          items: [
            { label: '코드 전체', steps: chords(2, '{A}', '{F♯m}', '{D}', '{E}') },
            { label: '베이스만', steps: seq(2, 0, 1, 2, 3) },
          ],
        },
        prereq: ['e2'],
        visuals: [
          {
            title: '{A} 키 근음 지도 (번호 = 코드 번호)',
            caption: '노래를 들으며 이 중 어디로 움직이는지 따라간다',
            from: 1,
            to: 8,
            pts: [
              p(6, 5, 'R', 'A', '1'), p(5, 2, 'R', 'B', '2m'), p(5, 4, 'R', 'C♯', '3m'),
              p(5, 5, 'R', 'D', '4'), p(5, 7, 'R', 'E', '5'), p(6, 2, 'R', 'F♯', '6m'),
            ],
          },
        ],
        routine: [
          [3, '코드가 바뀌는 순간 베이스 음 하나만 따라가기'],
          [2, '따라 친 근음을 번호(1, 4, 5…)로 말하기'],
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 70, 'ballad'), jam('{A} {D} {A} {E}', 70, 'ballad')],
        checks: ['한 곡의 벌스를 베이스로 따라 쳤다', '근음을 번호로 말할 수 있다'],
        aha: '코드 진행을 알아듣는 건 결국 베이스의 움직임을 듣는 것.',
      },
      {
        id: 'e4',
        title: '진행 패턴 알아듣기',
        period: '2주',
        goal: '자주 쓰는 진행 네 가지를 귀로 구분한다',
        why: '대부분의 곡이 몇 가지 진행을 돌려 쓴다. 패턴이 귀에 익으면 처음 듣는 곡도 바로 따라간다.',
        reveal: {
          q: '이 진행들, 어디서 많이 들어 보지 않았나?',
          a: '1–5–6m–4는 Let It Be를 비롯해 셀 수 없이 많은 곡의 진행이고, 4–5–3m–6m(왕도 진행)은 J-pop·애니송의 단골이다. 패턴 몇 개만 알아도 처음 듣는 곡의 절반이 들린다.',
          bpm: 90,
          items: [
            { label: '1–5–6m–4', steps: chords(2, '{A}', '{E}', '{F♯m}', '{D}', '{A}', '{E}', '{F♯m}', '{D}') },
            { label: '6m–4–1–5', steps: chords(2, '{F♯m}', '{D}', '{A}', '{E}', '{F♯m}', '{D}', '{A}', '{E}') },
            { label: '4–5–3m–6m', steps: chords(2, '{D}', '{E}', '{C♯m}', '{F♯m}', '{D}', '{E}', '{C♯m}', '{F♯m}') },
          ],
        },
        prereq: ['e3'],
        visuals: [
          `<div class="pic"><div class="pic-title">자주 쓰는 진행</div><div class="progs">
            ${prog('팝 기본', '1 – 5 – 6m – 4', '{A} – {E} – {F♯m} – {D}', '가장 흔한 팝 진행')}
            ${prog('감성 시작', '6m – 4 – 1 – 5', '{F♯m} – {D} – {A} – {E}', '어둡게 시작해 밝아진다')}
            ${prog('왕도 진행', '4 – 5 – 3m – 6m', '{D} – {E} – {C♯m} – {F♯m}', 'J-pop, 애니송, 발라드')}
            ${prog('록 기본', '1 – 4 – 5', '{A} – {D} – {E}', '록, 블루스')}
          </div></div>`,
        ],
        routine: [
          [3, '배킹 트랙을 들으며 진행 이름 맞히기'],
          [2, '좋아하는 곡의 후렴이 어떤 패턴인지 찾기'],
        ],
        jams: [jam('{A} {E} {F♯m} {D}', 80, 'ballad'), jam('{F♯m} {D} {A} {E}', 80, 'ballad'), jam('{D} {E} {C♯m} {F♯m}', 80, 'ballad')],
        checks: ['네 패턴을 귀로 구분한다', '좋아하는 곡 2곡의 진행 패턴을 찾았다'],
        aha: '수많은 곡이 몇 가지 진행을 돌려 쓴다. 패턴이 들리면 처음 듣는 곡도 따라갈 수 있다.',
      },
      {
        id: 'e5',
        title: '멜로디 따기',
        period: '2주 이상',
        goal: '노래 후렴 멜로디를 귀로만 따서 친다',
        why: '"듣고 바로 친다"의 마지막 조각. 들은 멜로디를 손으로 옮길 수 있으면 곡을 외우지 않고 듣고 친다.',
        reveal: {
          q: '이 멜로디가 뭔지 들어 보고, 박스 어디에 있는지 보자.',
          a: '"반짝반짝 작은 별"의 첫 소절. 전부 펜타 박스 안의 음이다. 익숙한 멜로디 대부분이 박스와 코드톤 위에 있다.',
          board: { from: 1, to: 6, pts: [p(3, 2, 'R', 'A'), p(2, 5, '5', 'E'), p(1, 2, 'p', 'F♯')] },
          inst: 'clean',
          bpm: 100,
          items: [
            {
              label: '이 멜로디는?',
              steps: [{ d: 1, c: '{A}', p: [0] }, ...seq(1, 0, 1, 1), { d: 1, c: '{D}', p: [2] }, { d: 1, p: [2] }, { d: 2, c: '{A}', p: [1] }],
            },
          ],
        },
        prereq: ['e2', 'l1'],
        visuals: [
          flow('한 구절씩', [
            ['2~4초만 반복', '짧게 끊어 듣기'],
            ['따라 부르기', '입으로 먼저'],
            ['첫 음 찾기', '집 음과 비교해 위·아래'],
            ['다음 음은?', '올라가나 내려가나'],
          ]),
          { title: '멜로디는 대부분 이 안에 ({A} 메이저 펜타)', from: 1, to: 6, pts: MAJOR_BOX },
        ],
        routine: [],
        stages: [
          st('듣기', '2~3일', ['곡 하나를 골라 키 칸을 그 곡의 키로', '후렴 첫 구절을 10번 듣고 따라 부르기', '집 음({A})을 짚고 노래와 비교'], '첫 구절을 흥얼거리고, 첫 음이 집 음보다 높은지 낮은지 안다'),
          st('원곡 위에서', '1주', ['한 구절씩: 따라 부르기 → 첫 음 → 다음 음', '딴 구절을 원곡과 함께 쳐보기'], '한 구절을 귀로 따서 원곡과 맞췄다'),
          st('변주', '1주', ['후렴 전체로', '리듬까지 그대로', '한 옥타브 위 · 다른 자리에서'], '후렴 전체를 땄고, 다른 자리에서도 친다'),
          st('자유', '1주 이상', ['다른 곡으로 반복', '딴 멜로디로 시작해 펜타 즉흥으로 이어 가기'], '멜로디로 시작해 즉흥으로 넘어간다'),
        ],
        checks: [],
        aha: '멜로디는 대부분 펜타 박스 안과 코드톤 위에 있다.',
      },
    ],
  },
  {
    id: 'lead',
    title: '솔로',
    icon: '🎸',
    minutes: 10,
    lessons: [
      {
        id: 'l1',
        title: '메이저 펜타 + 착지',
        period: '2~3주',
        goal: '팝·록 진행 위에서 펜타로 치다가 코드가 바뀌면 3도로 착지한다',
        why: '펜타는 틀리지 않는 음들. 여기에 3도 착지를 더하면 "안전한 솔로"가 "코드를 따라가는 솔로"가 된다.',
        reveal: {
          q: '같은 {E} 코드 위, 마지막 음 하나만 다르게 끝내 보면?',
          a: '{A}로 끝나면 공중에 뜬 소리, {G♯}(3도)으로 끝나면 내려앉는 소리. 펜타 밖의 음이라도 3도를 짚으면 "코드를 알고 친다"는 소리가 난다.',
          board: { from: 0, to: 5, pts: [p(3, 4, 'n', 'B'), p(3, 2, 'n', 'A'), p(3, 1, '3', 'G♯')] },
          bpm: 80,
          items: [
            { label: '{A}로 끝내기', steps: [{ d: 1, c: '{E}', p: [0] }, { d: 3, p: [1] }] },
            { label: '{G♯}로 끝내기', steps: [{ d: 1, c: '{E}', p: [0] }, { d: 3, p: [2] }] },
          ],
        },
        prereq: ['c1'],
        visuals: [
          { title: '팝·록용: 메이저 박스 ({A} 메이저 펜타)', caption: '밝은 소리. {A} 키 팝·록 곡에 쓴다', from: 1, to: 6, pts: MAJOR_BOX },
          {
            title: '착지점: 코드마다 3도',
            caption: '{E}의 3도 {G♯}은 펜타에 없는 음. 일부러 짚어야 코드가 산다',
            from: 1,
            to: 5,
            pts: [p(2, 2, '3', 'C♯', '①A'), p(3, 2, 'm3', 'A', '②F♯m'), p(4, 4, '3', 'F♯', '③D'), p(3, 1, '3', 'G♯', '④E')],
          },
        ],
        lick: {
          key: 'A',
          title: '록 솔로 착지 릭',
          caption: '코드가 바뀌는 1박마다 3도. 마지막 {E} 마디에서 {B}를 밀어 올리면 다음 바퀴 {A}의 3도 {C♯}으로 이어집니다.',
          slotsPerBar: 8,
          bars: 4,
          chords: [[0, 'A'], [8, 'F♯m'], [16, 'D'], [24, 'E']],
          notes: [
            n(0, 2, 2, '3', 'v'), n(4, 2, 5, '5'), n(6, 3, 4),
            n(8, 3, 2, '3'), n(10, 3, 4), n(12, 2, 2, '5'), n(14, 3, 4),
            n(16, 4, 4, '3'), n(18, 4, 2), n(20, 3, 2, '5'), n(22, 4, 4, '3'),
            n(24, 3, 1, '3', 'v'), n(28, 3, 2), n(30, 3, 4, undefined, 'b'),
          ],
        },
        techRef: 't7',
        routine: [],
        stages: [
          st('보기', '3~4일', ['메이저 박스를 천천히 오르내리며 R 자리를 말하기', '착지점 네 개를 박스 안에서 짚기', '{G♯}은 박스 밖이라는 것 확인'], '박스를 안 보고, 착지점 네 개를 바로 짚는다'),
          st('진행 위에서', '1주', ['{A}–{F♯m}–{D}–{E} 70 BPM', '착지 릭 따라 치기', '코드마다 3도 하나만 길게'], '착지 릭을 끊기지 않고'),
          st('변주', '1주', ['릭의 리듬 바꾸기', '착지 앞 음 바꾸기', '{E}에서 {G♯} 일부러 짚기'], '{E}에서 {G♯}으로 착지한다'),
          st('자유', '1~2주', ['팝·록 배킹 위에서 즉흥', '펜타로 치다가 코드가 바뀌면 3도'], '코드마다 3도에 착지하며 1분'),
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 80, 'ballad'), jam('{A} {E} {F♯m} {D}', 80, 'ballad')],
        checks: [],
        mission: '좋아하는 곡과 비슷한 팝·록 배킹 위에서 즉흥 1분 (착지 포함)',
        aha: '펜타는 안전한 길, 3도는 코드를 알고 친다는 증거.',
      },
    ],
  },
  {
    id: 'rhythm',
    title: '배킹',
    icon: '🥁',
    minutes: 10,
    lessons: [
      {
        id: 'r1',
        title: '파워 리프',
        period: '1주',
        goal: '파워코드 리프를 팜뮤트로 단단하게 친다',
        why: '가장 빨리 "록을 친다"는 손맛이 난다. 파워코드는 근음+5도라서 다음 장 코드톤의 절반을 미리 손에 넣는다.',
        reveal: {
          q: '록 기타는 왜 코드를 다 안 잡고 두세 음만 칠까?',
          a: '근음+5도는 찌그러뜨려도 깨끗하게 뭉친다. 3도까지 넣으면 드라이브에서 탁해진다. 그래서 록 리프는 파워코드.',
          board: { from: 3, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 7, '5', 'E'), p(4, 7, 'R', 'A'), p(3, 6, '3', 'C♯')] },
          inst: 'drive',
          items: [
            { label: '근음 하나', steps: [{ d: 3, p: [0] }] },
            { label: '근음 + 5도', steps: [{ d: 3, p: [0, 1] }] },
            { label: '+ 옥타브', steps: [{ d: 3, p: [0, 1, 2] }] },
            { label: '3도까지 넣으면?', steps: [{ d: 3, p: [0, 1, 2, 3] }] },
          ],
        },
        prereq: ['f1'],
        visuals: [
          {
            title: '파워코드 = 근음 + 5도',
            caption: '근음 바로 아래 줄 2칸 오른쪽. 6번줄 근음이든 5번줄 근음이든 같다',
            from: 2,
            to: 8,
            pts: [p(6, 5, 'R', 'A'), p(5, 7, '5', 'E'), p(5, 5, 'R', 'D'), p(4, 7, '5', 'A')],
          },
        ],
        lick: {
          key: 'A',
          title: '파워 리프',
          caption: '근음 자리를 말하면서 치세요 ({A}, {A}, {C}, {D}…). 익숙해지면 근음을 바꿔 칩니다.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'A5'], [3, 'C5'], [5, 'D5'], [8, 'A5'], [11, 'C5'], [13, 'G5'], [14, 'A5']],
          notes: [
            ...pc(0, 6, 5), ...pc(1, 6, 5), ...pc(3, 6, 8), ...pc(5, 5, 5),
            ...pc(8, 6, 5), ...pc(9, 6, 5), ...pc(11, 6, 8), ...pc(13, 6, 3), ...pc(14, 6, 5),
          ],
        },
        techRef: 't1',
        routine: [
          [5, '파워 리프 (음 이름 말하면서)'],
          [5, '근음을 바꿔서: {E5}–{G5}–{A5}, 5번줄로 옮겨 {D5}–{F5}–{G5}'],
        ],
        jams: [jam('{A}', 90, 'rock')],
        checks: ['리프를 끊기지 않고', '다른 근음으로 옮겨 친다'],
        mission: '{A} 록 배킹 위에서 파워 리프 1분',
        aha: '파워코드의 위쪽 음이 바로 5도. 코드톤 모양의 절반을 이미 쓰고 있다.',
      },
      {
        id: 'r2',
        title: '부기 라인',
        period: '1~2주',
        goal: 'R-3-5-6 베이스 라인으로 1–4–5를 굴린다',
        why: '부기 라인은 R-3-5에 6도를 더해 오르내리는 로큰롤·록의 고전 베이스 라인. 외운 R-3-5가 처음으로 "움직이는 음악"이 되고, 기타 하나로도 코드 진행이 들리는 반주를 만든다.',
        reveal: {
          q: '기타 한 대로 베이스와 리듬을 동시에 낼 수 있을까?',
          board: { from: 3, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E'), p(4, 4, 'n', 'F♯')] },
          inst: 'clean',
          bpm: 110,
          items: [
            { label: '코드만 긁기', steps: pat('{A}', 'D.D.D.D.', 0.5) },
            { label: '부기 라인', steps: seq(0.5, 0, 1, 2, 3, 2, 1, 0, 1) },
          ],
          a: 'R-3-5에 6도 하나를 더해 굴리면 베이스와 리듬이 한 번에 들린다. 로큰롤 반주가 이렇게 생겼다.',
        },
        prereq: ['c1'],
        visuals: [
          {
            title: '{A}의 부기 모양 (R-3-5-6)',
            caption: '6도는 5도 옆이 아니라 3도 바로 위 줄, 같은 프렛. 검지 4 · 중지 5 · 새끼 7로 손이 안 움직인다. {D}와 {E}는 같은 모양이 한 줄 위로',
            from: 3,
            to: 8,
            pts: [p(6, 5, 'R', 'A'), p(5, 4, '3', 'C♯'), p(5, 7, '5', 'E'), p(4, 4, 'n', 'F♯', '6도')],
          },
        ],
        lick: {
          key: 'A',
          title: '부기 라인',
          caption: 'R-3-5에 6도를 더한 베이스 라인. {D}와 {E}는 {A} 모양이 한 줄 위로 옮겨 간 것입니다.',
          slotsPerBar: 8,
          bars: 3,
          chords: [[0, 'A'], [8, 'D'], [16, 'E']],
          notes: [
            n(0, 6, 5, 'R'), n(1, 5, 4, '3'), n(2, 5, 7, '5'), n(3, 4, 4), n(4, 5, 7, '5'), n(5, 5, 4, '3'), n(6, 6, 5, 'R'), n(7, 5, 4, '3'),
            n(8, 5, 5, 'R'), n(9, 4, 4, '3'), n(10, 4, 7, '5'), n(11, 3, 4), n(12, 4, 7, '5'), n(13, 4, 4, '3'), n(14, 5, 5, 'R'), n(15, 4, 4, '3'),
            n(16, 5, 7, 'R'), n(17, 4, 6, '3'), n(18, 4, 9, '5'), n(19, 3, 6), n(20, 4, 9, '5'), n(21, 4, 6, '3'), n(22, 5, 7, 'R'), n(23, 4, 6, '3'),
          ],
        },
        techRef: 't2',
        routine: [
          [5, '{A} 마디만 반복'],
          [5, '{A}–{D}–{E} 배킹 위에서 전체'],
        ],
        jams: [jam('{A} {D} {E}', 80, 'rock')],
        checks: ['세 마디를 끊기지 않고', '셔플 리듬으로도 친다'],
        mission: '{A}–{D}–{E} 배킹 위에서 부기 라인 1분',
        aha: '코드톤만으로도 배킹이 된다. 근음·3도·5도는 베이스 라인의 재료.',
      },
      {
        id: 'r3',
        title: '발라드 아르페지오',
        period: '1~2주',
        goal: '코드를 잡은 채 한 줄씩 펼쳐서 발라드 반주를 한다',
        why: '느린 곡은 긁지 않고 펼친다. 코드를 누른 채 한 줄씩 치면 반주가 멜로디를 품는다.',
        reveal: {
          q: '같은 코드, 긁지 않고 한 줄씩 펼치면?',
          board: { from: 3, to: 8, pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 6, 'M7', 'C♯'), p(2, 7, '3', 'F♯')] },
          inst: 'acoustic',
          bpm: 70,
          items: [
            { label: '긁기', steps: [{ d: 4, p: [0, 1, 2, 3] }] },
            { label: '펼치기', steps: seq(0.5, 0, 1, 2, 3, 2, 1, 2, 3) },
          ],
        },
        prereq: ['c4'],
        visuals: [
          {
            title: '{Dmaj7} 잡는 모양',
            caption: '이 네 음을 동시에 누른 채 한 줄씩 친다',
            from: 3,
            to: 8,
            pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 6, 'M7', 'C♯'), p(2, 7, '3', 'F♯')],
          },
          {
            title: '{E7} 잡는 모양',
            caption: '{Dmaj7} 모양에서 2칸 오른쪽, 3번줄만 한 칸 덜',
            from: 5,
            to: 10,
            pts: [p(5, 7, 'R', 'E'), p(4, 9, '5', 'B'), p(3, 7, 'b7', 'D'), p(2, 9, '3', 'G♯')],
          },
          {
            title: '{C♯m7} 잡는 모양',
            caption: '{E7} 모양에서 3칸 왼쪽, 2번줄(3도)만 한 칸 더 왼쪽 = ♭3',
            from: 2,
            to: 7,
            pts: [p(5, 4, 'R', 'C♯'), p(4, 6, '5', 'G♯'), p(3, 4, 'b7', 'B'), p(2, 5, 'm3', 'E')],
          },
          {
            title: '{F♯m7} 잡는 모양',
            caption: '근음은 6번줄. 4·3·2번줄은 근음과 같은 프렛을 검지 하나로 (5번줄은 치지 않는다)',
            from: 1,
            to: 6,
            pts: [p(6, 2, 'R', 'F♯'), p(4, 2, 'b7', 'E'), p(3, 2, 'm3', 'A'), p(2, 2, '5', 'C♯')],
          },
        ],
        lick: {
          key: 'A',
          title: '발라드 아르페지오',
          caption: '코드를 누른 채 한 줄씩 펼칩니다. 맨 위 음(3도)이 멜로디처럼 들립니다.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'Dmaj7'], [8, 'E7']],
          notes: [
            n(0, 5, 5, 'R'), n(1, 4, 7, '5'), n(2, 3, 6, 'M7'), n(3, 2, 7, '3'), n(4, 3, 6, 'M7'), n(5, 4, 7, '5'), n(6, 3, 6, 'M7'), n(7, 2, 7, '3'),
            n(8, 5, 7, 'R'), n(9, 4, 9, '5'), n(10, 3, 7, 'b7'), n(11, 2, 9, '3'), n(12, 3, 7, 'b7'), n(13, 4, 9, '5'), n(14, 3, 7, 'b7'), n(15, 2, 9, '3'),
          ],
        },
        techRef: 't9',
        routine: [
          [5, '{Dmaj7} ↔ {E7} 아르페지오'],
          [5, '왕도 진행 배킹 위에서 반주'],
        ],
        jams: [jam('{Dmaj7} {E7} {C♯m7} {F♯m7}', 60, 'ballad'), jam('{Dmaj7} {E7}', 60, 'ballad')],
        checks: ['음이 겹쳐 울리게', '코드 바꿀 때 끊기지 않게'],
        mission: '왕도 진행 배킹 위에서 발라드 아르페지오 1분',
        aha: '반주의 맨 위 음이 멜로디가 된다. 3도를 위에 두면 노래하는 반주가 된다.',
      },
      {
        id: 'r4',
        title: '스트로크 패턴',
        period: '2주',
        goal: '8비트·16비트 스트로크로 노래를 반주한다',
        why: '노래 반주의 대부분은 스트로크. 왼손이 맞아도 오른팔 리듬이 흔들리면 반주로 안 들린다.',
        reveal: {
          q: '같은 코드, 오른팔만 바꾸면?',
          a: '왼손은 하나도 안 바뀌었다. 곡의 느낌은 왼손이 아니라 오른팔이 정한다.',
          inst: 'acoustic',
          bpm: 80,
          items: [
            { label: '다운만', steps: [...pat('{A}', 'DDDDDDDD', 0.5), ...pat('{F♯m}', 'DDDDDDDD', 0.5)] },
            { label: '팝 8비트', steps: [...pat('{A}', 'D.DU.UDU', 0.5), ...pat('{F♯m}', 'D.DU.UDU', 0.5)] },
            { label: '발라드 16비트', steps: [...pat('{A}', 'D..D.D.UD..D.D.U', 0.25), ...pat('{F♯m}', 'D..D.D.UD..D.D.U', 0.25)] },
          ],
        },
        prereq: ['c2'],
        visuals: [
          {
            title: '{A} · 반주용 코드 = R-3-5 + 옥타브 근음',
            caption: '아는 R-3-5 모양에 옥타브 근음 하나를 더하면 코드. 이 네 줄만 긁는다',
            from: 3,
            to: 8,
            pts: [p(6, 5, 'R', 'A'), p(5, 7, '5', 'E'), p(4, 7, 'R', 'A'), p(3, 6, '3', 'C♯')],
          },
          { title: '{F♯m} · 같은 모양, 3도만 한 칸 왼쪽', from: 1, to: 6, pts: [p(6, 2, 'R', 'F♯'), p(5, 4, '5', 'C♯'), p(4, 4, 'R', 'F♯'), p(3, 2, 'm3', 'A')] },
          {
            title: '{D} · 5번줄 근음',
            caption: '한 줄 위로 옮기면 3도가 2번줄(B줄)로 가서 2칸 오른쪽',
            from: 3,
            to: 8,
            pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 7, 'R', 'D'), p(2, 7, '3', 'F♯')],
          },
          { title: '{E} · {D}에서 2칸 오른쪽', from: 5, to: 10, pts: [p(5, 7, 'R', 'E'), p(4, 9, '5', 'B'), p(3, 9, 'R', 'E'), p(2, 9, '3', 'G♯')] },
          strum('팝 8비트 (가장 많이 쓰는 패턴)', ['↓', '·', '↓', '↑', '·', '↑', '↓', '↑'], '↓ ↓↑ ↑↓↑ · 빈칸에서도 팔은 계속 움직인다'),
          strum('록 8비트', ['↓', '↓', '↓', '↓', '↓', '↓', '↓', '↓'], '전부 다운 + 팜뮤트. 파워 리프와 같은 느낌'),
          strum('발라드 16비트', ['↓', '·', '·', '↓', '·', '↓', '·', '↑', '↓', '·', '·', '↓', '·', '↓', '·', '↑'], '한 박을 4칸으로. 느린 곡에서 부드럽게'),
        ],
        routine: [
          [2, '코드 네 개를 잡고 바꾸기 (소리 없이 왼손만)'],
          [2, '메트로놈 70에 맞춰 팔을 멈추지 않고 ↓↑ 왕복'],
          [4, '팝 8비트로 {A}–{F♯m}–{D}–{E} 반주'],
          [2, '좋아하는 곡에 맞는 패턴 고르기'],
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 80, 'ballad')],
        checks: ['팔이 멈추지 않고 일정하다', '팝 8비트로 코드 4개 반주', '노래에 맞는 패턴을 골라 반주', '코드 네 개를 1박 안에 바꿔 잡는다'],
        mission: '좋아하는 곡 후렴을 스트로크로 반주 1분',
        aha: '오른팔은 시계추. 치든 안 치든 계속 내려가고 올라간다.',
      },
    ],
  },
  {
    id: 'minor',
    title: '마이너',
    icon: '🌙',
    minutes: 10,
    lessons: [
      {
        id: 'm1',
        title: '집을 {F♯m}으로',
        period: '1주',
        goal: '같은 코드 여섯 개, 집만 {F♯m}으로 옮기면 마이너 키',
        why: '슬픈 발라드, 벅찬 J-rock 후렴의 상당수가 마이너 키. 새로 외울 코드는 거의 없다. 집만 바뀐다.',
        reveal: {
          q: '똑같은 두 코드 뒤에, 마지막 코드만 바꾸면?',
          a: '{A}로 끝나면 환하게 "집에 왔다", {F♯m}으로 끝나면 쓸쓸하게 "집에 왔다". 둘 다 같은 가족 코드다. 집을 어디에 두느냐, 그게 메이저 키와 마이너 키의 차이. 진행 패턴 알아듣기의 6m–4–1–5가 어둡게 들린 것도 6m에서 시작해서다.',
          inst: 'acoustic',
          bpm: 80,
          items: [
            { label: '…→ {A}', steps: [...chords(2, '{D}', '{E}'), { d: 4, c: '{A}' }] },
            { label: '…→ {F♯m}', steps: [...chords(2, '{D}', '{E}'), { d: 4, c: '{F♯m}' }] },
          ],
        },
        prereq: ['e4', 'r4'],
        visuals: [
          `<div class="pic"><div class="pic-title">같은 여섯 코드, 번호만 다시</div>
            <table class="fam"><thead><tr><th></th><th>{A}</th><th>{Bm}</th><th>{C♯m}</th><th>{D}</th><th>{E}</th><th>{F♯m}</th></tr></thead>
            <tbody><tr><th>{A} 키</th><td>1</td><td>2m</td><td>3m</td><td>4</td><td>5</td><td>6m</td></tr>
            <tr class="on"><th>{F♯m} 키</th><td>3</td><td>4m</td><td>5m</td><td>6</td><td>7</td><td>1m</td></tr></tbody></table>
            <div class="cap">메이저 키의 6m이 마이너 키의 집(1m). 코드는 그대로, 번호만 다시 센다</div></div>`,
          flow('마이너 키인지 알아내기', [
            ['끝 코드', '곡이 {F♯m}에서 끝난다'],
            ['후렴 첫 코드', '{F♯m}에서 시작하는 일이 많다'],
            ['끝난 느낌', '안정되는데 쓸쓸하다'],
          ]),
          `<div class="pic"><div class="pic-title">마이너 키에서 자주 쓰는 진행</div><div class="progs">
            ${prog('마이너 기본', '1m – 6 – 7', '{F♯m} – {D} – {E}', '발라드·록 어디든', '{F♯m}')}
            ${prog('벅찬 끝', '6 – 7 – 1m', '{D} – {E} – {F♯m}', 'J-rock 후렴의 마무리', '{F♯m}')}
            ${prog('슬픈 발라드', '1m – 4m – 7 – 3', '{F♯m} – {Bm} – {E} – {A}', '가라앉았다가 밝게 풀린다', '{F♯m}')}
            ${prog('감성 시작', '1m – 6 – 3 – 7', '{F♯m} – {D} – {A} – {E}', '6m–4–1–5와 같은 코드, 집만 {F♯m}', '{F♯m}')}
          </div></div>`,
          { title: '{F♯m} · 6번줄 근음', caption: '반주 레슨에서 잡은 그 모양', from: 1, to: 6, pts: [p(6, 2, 'R', 'F♯'), p(5, 4, '5', 'C♯'), p(4, 4, 'R', 'F♯'), p(3, 2, 'm3', 'A')] },
          { title: '{Bm} · 5번줄 근음 (새 모양)', caption: '반주 레슨의 {D} 모양(5번줄 근음)에서 2번줄만 한 칸 내리면 마이너. 그걸 5번줄 {B} 자리로', from: 1, to: 6, pts: [p(5, 2, 'R', 'B'), p(4, 4, '5', 'F♯'), p(3, 4, 'R', 'B'), p(2, 3, 'm3', 'D')] },
        ],
        routine: [
          [3, '{F♯m}–{D}–{E}–{F♯m} 배킹에 맞춰 코드 치기'],
          [2, '{Bm} 모양 잡았다 놓기'],
          [3, '좋아하는 발라드 끝 코드 듣고 메이저/마이너 맞히기'],
        ],
        jams: [jam('{F♯m} {D} {E} {F♯m}', 70, 'ballad'), jam('{F♯m} {Bm} {E} {A}', 70, 'ballad'), jam('{D} {E} {F♯m} {F♯m}', 90, 'rock')],
        checks: ['{D}–{E}–{A}와 {D}–{E}–{F♯m}을 듣고 어느 쪽이 마이너 키인지 안다', '{F♯m}–{Bm}–{E}–{A}를 1박 안에 바꿔 잡는다', '좋아하는 곡 2곡이 메이저인지 마이너인지 맞혔다'],
        aha: '마이너 키는 새 코드가 아니라 새 집. 메이저 키의 6m이 집이 된다.',
      },
      {
        id: 'm2',
        title: '마이너 펜타',
        period: '3~4주',
        goal: '손에 익은 박스 그대로, 집을 {F♯}에 두고 솔로한다',
        why: '록·발라드 솔로의 기본 소리는 마이너 펜타. 박스는 이미 손에 있다. 새로 익힐 건 집 {F♯}의 세 자리뿐.',
        reveal: {
          q: '손에 익은 그 박스. 같은 세 음 뒤에 끝음만 바꾸면?',
          a: '음은 하나도 안 바뀌었다. {A} 위에서 {A}로 끝나면 밝은 메이저 펜타, {F♯m} 위에서 {F♯}로 끝나면 쓸쓸한 마이너 펜타. 박스는 하나, 집이 둘이다.',
          board: { from: 1, to: 6, pts: [p(2, 5, 'p', 'E'), p(2, 2, 'p', 'C♯'), p(3, 4, 'p', 'B'), p(3, 2, 'n', 'A'), p(4, 4, 'n', 'F♯')] },
          inst: 'clean',
          bpm: 80,
          items: [
            { label: '{A} 위에서 → {A}', steps: [{ d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 2), { d: 2.5, p: [3] }] },
            { label: '{F♯m} 위에서 → {F♯}', steps: [{ d: 0.5, c: '{F♯m}', p: [0] }, ...seq(0.5, 1, 2), { d: 2.5, p: [4] }] },
          ],
        },
        prereq: ['m1', 'l1'],
        visuals: [
          { title: '메이저로 볼 때 · 집 {A}', from: 1, to: 6, pts: MAJOR_BOX },
          { title: '마이너로 볼 때 · 집 {F♯}', caption: '자리는 한 칸도 안 바뀐다. 검은 점(집)만 {F♯}로', from: 1, to: 6, pts: MINOR_BOX },
          {
            title: '착지점',
            caption: '{F♯}은 {F♯m}(1m)의 근음이면서 {D}(6)의 3도 → 두 코드 모두 여기서 착지. {E}(7)에서만 박스 밖 {G♯}(3도)',
            from: 1,
            to: 6,
            pts: [p(4, 4, 'R', 'F♯', '1m·6'), p(1, 2, 'R', 'F♯'), p(3, 1, '3', 'G♯', '7')],
          },
        ],
        lick: {
          key: 'A',
          title: '마이너 착지 릭',
          caption: '높은 {F♯}에서 내려와 {D}에서 {F♯}, {E}에서 {G♯}, 끝은 다시 집 {F♯}.',
          slotsPerBar: 8,
          bars: 4,
          chords: [[0, 'F♯m'], [8, 'D'], [16, 'E'], [24, 'F♯m']],
          notes: [
            n(0, 1, 2, 'R', 'v'), n(4, 2, 5), n(6, 2, 2, '5'),
            n(8, 3, 4), n(10, 3, 2, '5'), n(12, 4, 4, '3', 'v'),
            n(16, 4, 2, 'R'), n(18, 3, 2), n(20, 3, 1, '3', 'v'),
            n(24, 3, 2, 'm3'), n(26, 4, 2), n(28, 4, 4, 'R', 'v'),
          ],
        },
        techRef: 't3',
        routine: [],
        stages: [
          st('보기', '3~4일', ['박스를 오르내리며 {F♯} 세 자리(6·4·1번줄)에서 멈추기', '같은 박스를 {A} 배킹 위, {F♯m} 배킹 위에서 번갈아 쳐 보기'], '박스 안 {F♯} 세 자리를 안 보고 바로 짚는다'),
          st('진행 위에서', '1주', ['{F♯m}–{D}–{E}–{F♯m} 70 BPM', '마이너 착지 릭 따라 치기', '마디 끝 음을 길게 + 비브라토'], '착지 릭을 끊기지 않고'),
          st('변주', '1주', ['릭 앞부분 리듬 바꾸기', '{F♯m}·{D}에서는 {F♯}, {E}에서는 {G♯}으로 끝내기'], '코드마다 착지음을 골라 끝낸다'),
          st('자유', '1~2주', ['마이너 배킹 위에서 즉흥', '록 배킹으로 바꿔서도'], '마이너 진행 위에서 1분, 마지막은 {F♯}'),
        ],
        jams: [jam('{F♯m} {D} {E} {F♯m}', 70, 'ballad'), jam('{F♯m} {Bm} {E} {A}', 70, 'ballad'), jam('{F♯m} {D} {E} {E}', 90, 'rock')],
        checks: [],
        mission: '좋아하는 마이너 곡과 비슷한 배킹 위에서 즉흥 1분, {F♯}로 끝내기',
        aha: '박스는 하나, 집이 둘. 끝음이 {A}면 밝고 {F♯}면 쓸쓸하다.',
      },
      {
        id: 'm3',
        title: '집으로 끌어당기는 {C♯7}',
        period: '1~2주',
        goal: '{C♯m} 자리에 {C♯7}을 넣어 {F♯m}으로 확실하게 돌아온다',
        why: '마이너 키 가족의 5번 코드 {C♯m}은 집으로 끄는 힘이 약하다. 그래서 발라드·J-rock은 3도 하나를 올려 {C♯7}로 친다. 7th 코드 색깔에서 들은 {E7}→{A}와 같은 원리.',
        reveal: {
          q: '집에 돌아오기 직전 코드, 음 하나만 반 칸 올리면?',
          a: '{C♯7}의 3도는 집 {F♯} 바로 반 칸 아래. 그 음이 반 칸 올라가며 집에 닿으니 "돌아왔다"가 확실해진다. 마이너 곡 후렴 끝에서 거의 늘 들리는 소리.',
          board: { from: 3, to: 8, pts: [p(5, 4, 'R', 'C♯'), p(2, 5, 'm3', 'E'), p(2, 6, '3', 'F'), p(2, 7, 'R', 'F♯')] },
          inst: 'clean',
          bpm: 70,
          items: [
            { label: '{C♯m} → {F♯m}', steps: [{ d: 2, c: '{C♯m}', p: [1] }, { d: 4, c: '{F♯m}', p: [3] }] },
            { label: '{C♯7} → {F♯m}', steps: [{ d: 2, c: '{C♯7}', p: [2] }, { d: 4, c: '{F♯m}', p: [3] }] },
          ],
        },
        prereq: ['m1', 'c4'],
        visuals: [
          { title: '{C♯7} · 5번줄 근음', caption: '{C♯m}이면 2번줄이 한 칸 아래. 그 음을 한 칸 올린 게 3도', from: 3, to: 8, pts: [p(5, 4, 'R', 'C♯'), p(4, 6, '5', 'G♯'), p(3, 4, 'b7', 'B'), p(2, 6, '3', 'F')] },
          { title: '{F♯m} · 4번줄 근음', caption: '{C♯7}의 2번줄 3도 → 한 칸 위 {F♯}. 반 칸 올라가며 도착', from: 3, to: 8, pts: [p(4, 4, 'R', 'F♯'), p(3, 6, '5', 'C♯'), p(2, 7, 'R', 'F♯'), p(1, 5, 'm3', 'A')] },
          `<div class="pic"><div class="pic-title">{C♯7}이 들어가는 자리</div><div class="progs">
            ${prog('슬픈 발라드', '1m – 4m – 5 – 1m', '{F♯m} – {Bm} – {C♯7} – {F♯m}', '가장 정석적인 마이너 마무리', '{F♯m}')}
            ${prog('벅찬 끝', '6 – 7 – 5 – 1m', '{D} – {E} – {C♯7} – {F♯m}', 'J-rock 후렴 끝 직전', '{F♯m}')}
          </div></div>`,
        ],
        lick: {
          key: 'A',
          title: '집으로 끌어당기는 아르페지오',
          caption: '{C♯7}을 펼치다 마지막 3도에서 반 칸 위 {F♯}로.',
          slotsPerBar: 8,
          bars: 2,
          chords: [[0, 'C♯7'], [8, 'F♯m']],
          notes: [n(0, 5, 4, 'R'), n(2, 4, 6, '5'), n(4, 3, 4, 'b7'), n(6, 2, 6, '3'), n(8, 2, 7, 'R', 'v')],
        },
        routine: [
          [3, '{C♯m}과 {C♯7}을 번갈아 잡으며 2번줄 소리 듣기'],
          [3, '{C♯7} → {F♯m} 바꿔 잡기 (2번줄이 한 칸 올라가는 소리 듣기)'],
          [2, '배킹 위에서 아르페지오, {F♯m}에서 길게'],
        ],
        jams: [jam('{F♯m} {Bm} {C♯7} {F♯m}', 70, 'ballad'), jam('{D} {E} {C♯7} {F♯m}', 70, 'ballad'), jam('{D} {E} {C♯7} {F♯m}', 100, 'rock')],
        checks: ['{C♯m}→{F♯m}과 {C♯7}→{F♯m}을 귀로 구분한다', '{C♯7}에서 {F♯m}으로 1박 안에 바꿔 잡는다', '좋아하는 마이너 곡에서 {C♯7} 같은 끌어당김을 찾았다'],
        aha: '반 칸 아래에서 올라오는 음이 "도착"을 만든다.',
      },
    ],
  },
  {
    id: 'color',
    title: '팝 색깔',
    icon: '🎨',
    minutes: 10,
    lessons: [
      {
        id: 'p1',
        title: '위 세 줄 트라이어드',
        period: '3~4주',
        goal: '코드를 위 세 줄의 작은 모양으로 잡아 노래 위에 얹는다',
        why: '밴드에서 기타가 여섯 줄을 꽉 잡으면 노래·베이스와 부딪힌다. K-pop·J-pop 기타는 위 세 줄 트라이어드로 반짝이게 얹는다.',
        reveal: {
          q: '같은 진행, 여섯 줄을 다 칠 때와 위 세 줄만 칠 때',
          a: '꽉 잡은 코드는 두껍게 깔리고, 위 세 줄은 반짝이며 노래 위로 뜬다. 게다가 {A}→{F♯m}은 손가락 하나, {F♯m}→{D}도 하나만 움직인다. K-pop 기타가 가볍게 들리는 이유.',
          board: {
            from: 3,
            to: 8,
            pts: [p(3, 6, 'n', 'C♯'), p(2, 5, 'n', 'E'), p(1, 5, 'n', 'A'), p(2, 7, 'n', 'F♯'), p(3, 7, 'n', 'D'), p(3, 4, 'n', 'B'), p(1, 4, 'n', 'G♯')],
          },
          inst: 'clean',
          bpm: 80,
          items: [
            { label: '여섯 줄 꽉', steps: chords(2, '{A}', '{F♯m}', '{D}', '{E}') },
            { label: '위 세 줄만', steps: [{ d: 2, p: [0, 1, 2] }, { d: 2, p: [0, 3, 2] }, { d: 2, p: [4, 3, 2] }, { d: 2, p: [5, 1, 6] }] },
          ],
        },
        prereq: ['r4'],
        visuals: [
          flow('트라이어드 = 코드의 세 음만', [
            ['바레 코드', '여섯 줄 꽉, 두껍다'],
            ['위 세 줄', '같은 R·3·5를 작게'],
            ['얹기', '노래·베이스와 안 부딪힌다'],
          ]),
          { title: '{A} · 위 세 줄', caption: '반주용 {A}의 높은 쪽 세 음과 같은 음들', from: 3, to: 8, pts: [p(3, 6, '3', 'C♯'), p(2, 5, '5', 'E'), p(1, 5, 'R', 'A')] },
          { title: '{F♯m} · 위 세 줄', caption: '{A}에서 2번줄만 두 칸 위', from: 3, to: 8, pts: [p(3, 6, '5', 'C♯'), p(2, 7, 'R', 'F♯'), p(1, 5, 'm3', 'A')] },
          { title: '{D} · 위 세 줄', caption: '{F♯m}에서 3번줄만 한 칸 위', from: 3, to: 8, pts: [p(3, 7, 'R', 'D'), p(2, 7, '3', 'F♯'), p(1, 5, '5', 'A')] },
          { title: '{E} · 위 세 줄', caption: '세 줄 모두 조금씩 아래로', from: 3, to: 8, pts: [p(3, 4, '5', 'B'), p(2, 5, 'R', 'E'), p(1, 4, '3', 'G♯')] },
        ],
        lick: {
          key: 'A',
          title: 'K-pop 트라이어드 컷',
          caption: '1박, 2박 반, 4박에 짧게. 사이에는 왼손 힘을 살짝 풀어 소리를 끊습니다.',
          slotsPerBar: 8,
          bars: 4,
          chords: [[0, 'A'], [8, 'F♯m'], [16, 'D'], [24, 'E']],
          notes: (
            [
              [[3, 6, '3'], [2, 5, '5'], [1, 5, 'R']],
              [[3, 6, '5'], [2, 7, 'R'], [1, 5, 'm3']],
              [[3, 7, 'R'], [2, 7, '3'], [1, 5, '5']],
              [[3, 4, '5'], [2, 5, 'R'], [1, 4, '3']],
            ] as [number, number, Kind][][]
          ).flatMap((ch, b) => [0, 3, 6].flatMap((o) => ch.map(([s, f, k]) => n(b * 8 + o, s, f, k)))),
        },
        routine: [],
        stages: [
          st('보기', '3~4일', ['네 모양을 잡고 R·3·5 말하기', '같은 코드를 바레로, 위 세 줄로 번갈아 치며 소리 비교'], '네 모양을 1초 안에 잡는다'),
          st('진행 위에서', '1주', ['{A}–{F♯m}–{D}–{E} 70 BPM, 마디마다 한 번 길게', '움직이는 손가락만 움직이기'], '손가락 하나씩만 움직여 네 코드를 잇는다'),
          st('변주', '1주', ['트라이어드 컷 릭', '{A}–{E}–{F♯m}–{D} 순서로도'], '컷 릭을 끊기지 않고'),
          st('자유', '1~2주', ['좋아하는 K-pop·J-pop 곡을 들으며 위 세 줄로만 반주'], '곡 위에 트라이어드로 1분, 노래를 덮지 않는다'),
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 75, 'ballad'), jam('{A} {E} {F♯m} {D}', 95, 'pop')],
        checks: [],
        mission: '좋아하는 K-pop 곡 후렴을 위 세 줄 트라이어드로 반주 녹음',
        aha: '코드는 크게 잡을수록 좋은 게 아니다. 세 음만 얹으면 노래가 산다.',
      },
      {
        id: 'p2',
        title: 'sus4 · sus2',
        period: '1~2주',
        goal: '잡은 코드에서 손가락 하나로 sus4·sus2 색을 낸다',
        why: '발라드 인트로의 아련함, J-rock 아르페지오의 반짝임은 대부분 이 두 색. 새 모양이 아니라 이미 잡은 코드에서 손가락 하나다.',
        reveal: {
          q: '{D} 코드에서 2번줄 손가락 하나만 옮기면?',
          a: 'sus4는 "아직…" 하고 끌다가 3도로 풀리며 안도하고, sus2는 맑고 아련하다. 3도가 빠지면 밝은지 어두운지 정해지지 않은 채 떠 있다. 발라드 인트로와 J-rock 아르페지오에서 계속 들리던 그 소리.',
          board: { from: 3, to: 9, pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 7, 'R', 'D'), p(2, 7, '3', 'F♯'), p(2, 8, 'n', 'G', '4'), p(2, 5, 'n', 'E', '2')] },
          inst: 'clean',
          bpm: 70,
          items: [
            { label: '{D} 그대로', steps: [{ d: 5, c: '{D}', p: [3] }] },
            { label: '{Dsus4} → {D}', steps: [{ d: 2, c: '{Dsus4}', p: [4] }, { d: 3, c: '{D}', p: [3] }] },
            { label: '{Dsus2} → {D}', steps: [{ d: 2, c: '{Dsus2}', p: [5] }, { d: 3, c: '{D}', p: [3] }] },
          ],
        },
        prereq: ['p1'],
        visuals: [
          { title: '{D} · 5번줄 근음', caption: '반주 레슨에서 잡은 모양. 2번줄이 3도', from: 3, to: 9, pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 7, 'R', 'D'), p(2, 7, '3', 'F♯')] },
          { title: '{Dsus4} · 3도를 한 칸 위로', from: 3, to: 9, pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 7, 'R', 'D'), p(2, 8, 'n', 'G', '4')] },
          { title: '{Dsus2} · 3도를 두 칸 아래로', from: 3, to: 9, pts: [p(5, 5, 'R', 'D'), p(4, 7, '5', 'A'), p(3, 7, 'R', 'D'), p(2, 5, 'n', 'E', '2')] },
          { title: '{Esus4} → {E}', caption: '같은 모양을 두 칸 위로. sus4로 끌고 → 3도로 풀고 → {A}로 도착', from: 3, to: 11, pts: [p(5, 7, 'R', 'E'), p(4, 9, '5', 'B'), p(3, 9, 'R', 'E'), p(2, 9, '3', 'G♯'), p(2, 10, 'n', 'A', '4')] },
          flow('어디에 쓰나', [
            ['인트로', '{Dsus2}–{D}로 아련하게'],
            ['끝맺기', '{Esus4}–{E}–{A}로 한 번 더 끌고 도착'],
            ['아르페지오', 'sus 음을 섞으면 반짝인다'],
          ]),
        ],
        routine: [
          [3, '{D}–{Dsus4}–{D}, {D}–{Dsus2}–{D}: 2번줄만 움직이기'],
          [3, '{Esus4}–{E}–{A} 끝맺기'],
          [2, '배킹 위에서 코드마다 sus 한 번씩 섞기'],
        ],
        jams: [jam('{Dsus2} {D} {Esus4} {E}', 70, 'ballad'), jam('{A} {Dsus2} {Esus4} {A}', 70, 'ballad')],
        checks: ['sus4와 sus2를 귀로 구분한다', '잡은 코드에서 손가락 하나로 sus4·sus2를 오간다', '좋아하는 곡에서 sus 소리를 찾았다'],
        aha: '3도를 잠깐 비우면 아련해지고, 돌아오면 안도한다.',
      },
      {
        id: 'p3',
        title: '다음 코드를 끌어당기는 7',
        period: '2주',
        goal: '어떤 코드든 그 앞에 "5도 위 7th"를 넣어 끌어당긴다',
        why: 'K-pop 발라드의 "울컥"하는 순간은 대개 여기. 키에 없는 7th 코드 하나가 다음 코드를 끌어당긴다. {E7}→{A}, {C♯7}→{F♯m}에서 들은 힘을 어느 코드에든 쓰는 것.',
        reveal: {
          q: '{A}에서 {F♯m}으로 가는 길, 사이에 코드 하나만 끼우면?',
          a: '끼운 7th 코드의 3도가 다음 코드 근음의 반 칸 아래에 있다. 그 음이 반 칸 올라가 닿으면서 "간다… 도착!"이 생긴다. 규칙은 하나: 가고 싶은 코드의 5도 위 근음에 7.',
          board: { from: 4, to: 9, pts: [p(2, 6, '3', 'F'), p(2, 7, 'R', 'F♯'), p(3, 6, '3', 'C♯'), p(3, 7, 'R', 'D')] },
          inst: 'clean',
          bpm: 75,
          items: [
            { label: '{A} → {F♯m}', steps: [{ d: 4, c: '{A}' }, { d: 4, c: '{F♯m}' }] },
            { label: '{A} → {C♯7} → {F♯m}', steps: [{ d: 2, c: '{A}' }, { d: 2, c: '{C♯7}', p: [0] }, { d: 4, c: '{F♯m}', p: [1] }] },
            { label: '{A} → {A7} → {D}', steps: [{ d: 2, c: '{A}' }, { d: 2, c: '{A7}', p: [2] }, { d: 4, c: '{D}', p: [3] }] },
          ],
        },
        prereq: ['p1', 'm3'],
        visuals: [
          flow('앞에 넣을 7th 찾기', [
            ['가고 싶은 코드', '예: {F♯m}'],
            ['근음에서 5도 위', '{F♯} → {C♯}'],
            ['7을 붙인다', '{C♯7}'],
          ]),
          `<div class="pic"><div class="pic-title">{A} 키에서 바로 쓰는 표</div>
            <table class="fam"><thead><tr><th>가고 싶은 코드</th><th>{D}</th><th>{E}</th><th>{F♯m}</th><th>{Bm}</th><th>{C♯m}</th></tr></thead>
            <tbody><tr class="on"><th>앞에 넣을 7th</th><td>{A7}</td><td>{B7}</td><td>{C♯7}</td><td>{F♯7}</td><td>{G♯7}</td></tr></tbody></table></div>`,
          { title: '{A7} · 6번줄 근음', caption: '반주용 {A}에서 4번줄 옥타브 근음을 두 칸 아래로 (♭7)', from: 1, to: 8, pts: [p(6, 5, 'R', 'A'), p(5, 7, '5', 'E'), p(4, 5, 'b7', 'G'), p(3, 6, '3', 'C♯')] },
          { title: '{B7} · 5번줄 근음', caption: '마이너 장의 {C♯7} 모양을 두 칸 아래로', from: 1, to: 8, pts: [p(5, 2, 'R', 'B'), p(4, 4, '5', 'F♯'), p(3, 2, 'b7', 'A'), p(2, 4, '3', 'D♯')] },
          { title: '{F♯7} · 6번줄 근음', caption: '{A7}과 같은 모양을 6번줄 {F♯}에서', from: 1, to: 8, pts: [p(6, 2, 'R', 'F♯'), p(5, 4, '5', 'C♯'), p(4, 2, 'b7', 'E'), p(3, 3, '3', 'A♯')] },
          `<div class="pic"><div class="pic-title">자주 나오는 자리</div><div class="progs">
            ${prog('울컥 발라드', '1 – 3(7) – 6m – 4', '{A} – {C♯7} – {F♯m} – {D}', 'K-pop 발라드 단골')}
            ${prog('왕도 진행 +', '4 – 5 – 3(7) – 6m', '{D} – {E} – {C♯7} – {F♯m}', '왕도 진행의 3m을 7로')}
            ${prog('한 걸음 더', '1 – 1(7) – 4', '{A} – {A7} – {D}', '4로 가기 전 살짝 당기기')}
            ${prog('끝 직전', '2(7) – 5 – 1', '{B7} – {E} – {A}', '후렴 끝을 더 길게 끌기')}
          </div></div>`,
        ],
        routine: [
          [3, '{A7}·{B7}·{F♯7} 모양 잡기'],
          [3, '{A}–{C♯7}–{F♯m}–{D}: 7th 코드의 3도가 반 칸 올라가는 소리 듣기'],
          [2, '좋아하는 진행에서 코드 하나 앞에 7th 끼워 보기'],
        ],
        jams: [jam('{A} {C♯7} {F♯m} {D}', 70, 'ballad'), jam('{D} {E} {C♯7} {F♯m}', 75, 'ballad'), jam('{A} {A7} {D} {B7} {E}', 75, 'ballad')],
        checks: ['{A}→{F♯m}과 {A}→{C♯7}→{F♯m}을 귀로 구분한다', '가고 싶은 코드를 말하면 앞에 넣을 7th를 바로 찾는다', '좋아하는 곡에서 키에 없는 7th 코드를 찾았다'],
        aha: '가고 싶은 코드의 5도 위에 7. 반 칸 아래에서 끌어당긴다.',
      },
    ],
  },
  {
    id: 'jrock',
    title: 'J-rock 솔로',
    icon: '⚡',
    minutes: 10,
    lessons: [
      {
        id: 'j1',
        title: '레가토 런',
        period: '3~4주',
        goal: '해머온·풀오프로 피킹 없이 음을 이어 빠른 런을 만든다',
        why: 'J-rock 솔로가 빠른데도 부드럽게 들리는 건 모든 음을 피킹하지 않아서. 왼손이 음을 만들면 빠르기가 공짜로 생긴다.',
        reveal: {
          q: '화려한 빠른 런, 천천히 쪼개 들으면?',
          a: '빠를 땐 화려한 한 줄기, 천천히 들으면 "세 음 묶음"을 한 칸씩 밀어 내려가는 것뿐이다. 묶음마다 피킹은 한 번, 나머지는 풀오프. 패턴 하나와 왼손이 빠르기를 만든다.',
          board: { from: 1, to: 6, pts: [p(1, 5, 'R', 'A'), p(1, 2, 'p', 'F♯'), p(2, 5, 'p', 'E'), p(2, 2, 'p', 'C♯'), p(3, 4, 'p', 'B'), p(3, 2, 'R', 'A')] },
          inst: 'drive',
          bpm: 90,
          items: [
            { label: '빠르게', steps: [{ d: 0.25, c: '{A}', p: [0] }, ...seq(0.25, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4), { d: 2, p: [5] }] },
            {
              label: '천천히 묶음으로',
              steps: [{ d: 0.5, c: '{A}', p: [0] }, ...seq(0.5, 1, 2), { d: 0.5 }, ...seq(0.5, 1, 2, 3), { d: 0.5 }, ...seq(0.5, 2, 3, 4), { d: 0.5 }, ...seq(0.5, 3, 4), { d: 2, p: [5] }],
            },
          ],
        },
        prereq: ['l1', 'n2'],
        visuals: [
          flow('세 음 묶음', [
            ['{A} {F♯} {E}', '피킹 · 풀오프 · 피킹'],
            ['{F♯} {E} {C♯}', '피킹 · 피킹 · 풀오프'],
            ['{E} {C♯} {B}', '피킹 · 풀오프 · 피킹'],
            ['{C♯} {B} {A}', '피킹 · 피킹 · 풀오프'],
          ]),
          { title: '런이 지나가는 자리', caption: '박스 안 위 세 줄. 같은 줄 두 음은 위 음을 피킹하고 아래 음은 풀오프', from: 1, to: 6, pts: [p(1, 5, 'R', 'A'), p(1, 2, 'p', 'F♯'), p(2, 5, 'p', 'E'), p(2, 2, 'p', 'C♯'), p(3, 4, 'p', 'B'), p(3, 2, 'R', 'A')] },
        ],
        lick: {
          key: 'A',
          title: '레가토 런',
          caption: '1마디는 세 음 묶음을 풀오프로 내려오고, 2마디 {E}에서는 해머온으로 올라가 {B}를 밀어 올립니다.',
          slotsPerBar: 16,
          bars: 2,
          chords: [[0, 'A'], [16, 'E']],
          notes: [
            n(0, 1, 5, 'R'), n(1, 1, 2, undefined, 'p'), n(2, 2, 5, '5'),
            n(3, 1, 2), n(4, 2, 5), n(5, 2, 2, '3', 'p'),
            n(6, 2, 5), n(7, 2, 2, undefined, 'p'), n(8, 3, 4),
            n(9, 2, 2), n(10, 3, 4), n(11, 3, 2, 'R', 'p'),
            n(16, 4, 2, 'R'), n(17, 4, 4, undefined, 'h'), n(18, 3, 1, '3'), n(19, 3, 2, undefined, 'h'), n(20, 3, 4, '5', 'h'), n(24, 3, 4, '5', 'b'),
          ],
        },
        techRef: 't10',
        routine: [],
        stages: [
          st('보기', '3~4일', ['세 음 묶음 하나만 피킹 한 번 + 풀오프로', '네 묶음을 메트로놈 없이 천천히'], '풀오프한 음이 피킹한 음만큼 크게 들린다'),
          st('진행 위에서', '1주', ['{A}–{E} 배킹 70 BPM, 8분음표로 런', '익숙해지면 16분음표로'], '레가토 런을 70 BPM 16분음표로'),
          st('변주', '1주', ['묶음 순서를 거꾸로 (올라가며 해머온)', '런 끝을 코드마다 3도로'], '올라가는 런도 끊기지 않고'),
          st('자유', '1~2주', ['록 배킹 위에서 즉흥, 마디 끝에 런 하나씩'], '즉흥 1분에 런을 세 번 이상 넣고 착지'),
        ],
        jams: [jam('{A} {E}', 70, 'ballad'), jam('{F♯m} {D} {E} {F♯m}', 100, 'rock')],
        checks: [],
        mission: '좋아하는 J-rock 곡 느낌의 배킹 위에서 레가토 런이 들어간 즉흥 1분',
        aha: '빠른 런은 패턴 하나를 밀어 가는 것. 피킹은 묶음마다 한 번.',
      },
      {
        id: 'j2',
        title: '16비트',
        period: '2주',
        goal: '한 박을 넷으로 쪼개 16분음표 리듬으로 반주한다',
        why: 'J-rock·K-pop 대부분이 16비트 곡. 8분음표로만 치면 곡보다 느긋하게 들린다. 쪼개는 귀가 생기면 빠른 곡에 안 밀린다.',
        reveal: {
          q: '같은 코드, 한 박을 몇 개로 쪼개느냐만 다르게 하면?',
          a: '8비트는 걷고 16비트는 달린다. 코드는 그대로인데 오른팔은 한 박에 네 번 오가고, 그중 몇 번만 줄을 친다. 빈 칸이 생기는 자리가 곡의 그루브다.',
          inst: 'acoustic',
          bpm: 85,
          items: [
            { label: '8비트', steps: [...pat('{A}', 'DUDUDUDU', 0.5), ...pat('{A}', 'DUDUDUDU', 0.5)] },
            { label: '16비트', steps: [...pat('{A}', 'D.DU.UD.D.DU.UDU', 0.25), ...pat('{A}', 'D.DU.UD.D.DU.UDU', 0.25)] },
          ],
        },
        prereq: ['r4'],
        visuals: [
          strum('8비트: 한 박에 둘', ['↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑'], '반주 레슨에서 치던 것'),
          strum('16비트: 한 박에 넷, 팔은 쉬지 않는다', ['↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑', '↓', '↑'], '"1 e & a"로 세며 팔은 계속 ↓↑'),
          strum('16비트 패턴', [...'D.DU.UD.D.DU.UDU'].map((c) => (c === 'D' ? '↓' : c === 'U' ? '↑' : '·')), '· 자리에서도 팔은 움직이고 줄만 안 친다. 빈 자리가 그루브'),
        ],
        routine: [
          [2, '코드 없이 줄을 뮤트하고 "1 e & a" 세며 16분 ↓↑'],
          [3, '16비트 패턴을 {A} 하나로'],
          [3, '배킹 위에서 코드 바꾸며 (팔은 멈추지 않기)'],
        ],
        jams: [jam('{A} {E} {F♯m} {D}', 85, 'sixteen'), jam('{D} {E} {C♯m} {F♯m}', 85, 'sixteen'), jam('{A} {E} {F♯m} {D}', 75, 'ballad')],
        checks: ['8비트와 16비트를 귀로 구분한다', '16비트 패턴을 85 BPM에서 코드를 바꾸며 유지한다', '좋아하는 곡이 8비트인지 16비트인지 맞혔다'],
        aha: '팔은 쉬지 않고, 줄은 골라서 친다. 빈 칸이 그루브다.',
      },
    ],
  },
  {
    id: 'write',
    title: '내 곡',
    icon: '✍️',
    minutes: 10,
    lessons: [
      {
        id: 'w1',
        title: '감정으로 진행 고르기',
        period: '1~2주',
        goal: '원하는 감정에 맞는 진행을 골라 4마디를 만든다',
        why: '곡 만들기의 시작은 영감이 아니라 선택. 지금까지 배운 진행·색·끌어당김이 전부 재료다.',
        reveal: {
          q: '같은 두 코드로 시작해서, 뒤 두 코드만 바꾸면?',
          a: '앞이 같아도 끝 두 코드가 감정을 정한다. 밝게 닫기, 울컥하며 마이너로, 열어 두고 다음으로. 곡 만들기는 이 선택의 연속이다.',
          inst: 'acoustic',
          bpm: 80,
          items: [
            { label: '…{D} → {A}', steps: [...chords(2, '{A}', '{E}', '{D}'), { d: 4, c: '{A}' }] },
            { label: '…{C♯7} → {F♯m}', steps: [...chords(2, '{A}', '{E}', '{C♯7}'), { d: 4, c: '{F♯m}' }] },
            { label: '…{Bm} → {Esus4}', steps: [...chords(2, '{A}', '{E}', '{Bm}'), { d: 4, c: '{Esus4}' }] },
          ],
        },
        prereq: ['p3', 'm1'],
        visuals: [
          flow('4마디 만드는 법', [
            ['1마디', '집 {A} (또는 {F♯m})'],
            ['2·3마디', '가족 코드 아무거나'],
            ['4마디', '닫기: 다음이 집 / 열기: {E}·{Esus4}'],
          ]),
          `<div class="pic"><div class="pic-title">감정 → 재료</div><div class="progs">
            ${prog('환하게 닫기', '1 – 4 – 5 – 1', '{A} – {D} – {E} – {A}', '끝에서 집으로')}
            ${prog('희망', '1 – 5 – 6m – 4', '{A} – {E} – {F♯m} – {D}', '열린 채로 계속 돈다')}
            ${prog('울컥', '1 – 5 – 3(7) – 6m', '{A} – {E} – {C♯7} – {F♯m}', '끌어당기는 7')}
            ${prog('아련하게', '4 – 5 – 3m – 6m', '{D} – {E} – {C♯m} – {F♯m}', '왕도 진행')}
            ${prog('쓸쓸하게', '1m – 6 – 7 – 1m', '{F♯m} – {D} – {E} – {F♯m}', '마이너 키', '{F♯m}')}
            ${prog('열어 두기', '4 – 5sus4', '{D} – {Esus4}', '다음이 궁금하게')}
          </div></div>`,
        ],
        routine: [
          [3, '감정 하나 고르고 진행 카드에서 출발'],
          [3, '코드 하나를 바꿔 보기 (sus, 7th, 마이너로)'],
          [2, '배킹의 ✎에 내 진행을 넣고 반주'],
        ],
        jams: [jam('{A} {E} {C♯7} {F♯m}', 75, 'ballad'), jam('{A} {D} {E} {A}', 75, 'ballad'), jam('{D} {E} {C♯m} {F♯m}', 75, 'ballad')],
        checks: ['감정이 다른 4마디 진행 두 개를 만들었다', '내 진행을 배킹 ✎에 넣어 반주했다'],
        aha: '곡은 영감보다 선택. 지금까지 배운 게 전부 재료다.',
      },
      {
        id: 'w2',
        title: '착지음으로 멜로디 짓기',
        period: '3~4주',
        goal: '내 진행 위에 코드톤에 착지하는 멜로디를 만든다',
        why: '멜로디는 "코드톤에서 쉬고, 그 사이를 펜타로 걷는" 것. 솔로에서 해 온 착지가 그대로 작곡이 된다.',
        reveal: {
          q: '같은 음들, 코드가 바뀌는 첫 박의 음만 바꾸면?',
          a: '음은 다 펜타 안인데, 코드가 바뀌는 순간의 음이 코드톤이면 멜로디가 "말이 되고", 아니면 어색하게 떠 있다. 작곡 규칙 하나: 코드가 바뀌는 박엔 코드톤.',
          board: { from: 1, to: 6, pts: [p(2, 2, 'n', 'C♯'), p(3, 4, 'n', 'B'), p(3, 2, 'n', 'A'), p(4, 4, 'n', 'F♯'), p(4, 2, 'n', 'E')] },
          inst: 'clean',
          bpm: 80,
          items: [
            {
              label: '코드톤에 착지',
              steps: [{ d: 2, c: '{A}', p: [0] }, { d: 1, p: [1] }, { d: 1, p: [2] }, { d: 2, c: '{F♯m}', p: [2] }, { d: 2, p: [0] }, { d: 2, c: '{D}', p: [3] }, { d: 2, p: [2] }, { d: 4, c: '{E}', p: [1] }],
            },
            {
              label: '빗나간 착지',
              steps: [{ d: 2, c: '{A}', p: [1] }, { d: 1, p: [0] }, { d: 1, p: [2] }, { d: 2, c: '{F♯m}', p: [1] }, { d: 2, p: [0] }, { d: 2, c: '{D}', p: [4] }, { d: 2, p: [2] }, { d: 4, c: '{E}', p: [3] }],
            },
          ],
        },
        prereq: ['w1', 'l1'],
        visuals: [
          flow('멜로디 짓는 순서', [
            ['착지음', '마디 첫 박마다 코드톤 하나'],
            ['잇기', '사이를 펜타 두세 음으로'],
            ['리듬', '말하듯이 끊고 늘이기'],
          ]),
          {
            title: '착지음 후보',
            caption: '코드가 바뀌는 박에 이 음. 번호는 코드 (1 = {A}, 6m = {F♯m}, 4 = {D}, 5 = {E})',
            from: 1,
            to: 6,
            pts: [p(2, 2, '3', 'C♯', '1'), p(3, 2, 'm3', 'A', '6m'), p(4, 4, '3', 'F♯', '4'), p(3, 4, '5', 'B', '5')],
          },
          { title: '사이를 잇는 음: 펜타 박스', from: 1, to: 6, pts: MAJOR_BOX },
        ],
        lick: {
          key: 'A',
          title: '예시 멜로디',
          caption: '마디 첫 음(착지음)만 지키고 나머지를 바꿔 내 멜로디로 만드세요.',
          slotsPerBar: 4,
          bars: 4,
          chords: [[0, 'A'], [4, 'F♯m'], [8, 'D'], [12, 'E']],
          notes: [n(0, 2, 2, '3'), n(2, 3, 4), n(3, 3, 2, 'R'), n(4, 3, 2, 'm3'), n(6, 2, 2, '5'), n(8, 4, 4, '3'), n(10, 3, 2, '5'), n(12, 3, 4, '5', 'v')],
        },
        routine: [],
        stages: [
          st('보기', '3~4일', ['내 진행(감정으로 진행 고르기) 하나 정하기', '마디마다 착지음 하나 정해 길게만 치기'], '착지음 네 개를 진행 위에서 바로 짚는다'),
          st('진행 위에서', '1주', ['착지음 사이를 펜타 두세 음으로 잇기', '소리 내 흥얼거리며 같이'], '4마디 멜로디를 두 번 똑같이 친다'),
          st('변주', '1주', ['같은 멜로디 리듬만 바꾸기', '두 번째 4마디는 {E}에서 열고, 다음 4마디에서 {A}로 닫기 = 8마디'], '8마디 멜로디가 질문과 대답처럼 들린다'),
          st('자유', '1~2주', ['다른 진행으로 새 멜로디', '반주를 녹음하고 그 위에 멜로디'], '내 진행 위에 내 멜로디 8마디'),
        ],
        jams: [jam('{A} {F♯m} {D} {E}', 75, 'ballad'), jam('{A} {E} {C♯7} {F♯m}', 75, 'ballad')],
        checks: [],
        mission: '내 진행 + 내 멜로디 8마디 녹음 (반주 한 번, 멜로디 한 번)',
        aha: '코드가 바뀌는 박엔 코드톤. 나머지는 자유.',
      },
      {
        id: 'w3',
        title: '벌스와 후렴',
        period: '2~3주',
        goal: '벌스와 후렴을 다르게 만들어 한 곡의 뼈대를 세운다',
        why: '좋아하는 곡은 후렴에서 "터진다". 그 비밀은 대개 세 가지: 더 높은 음, 다른 시작 코드, 더 촘촘한 반주.',
        reveal: {
          q: '벌스와 후렴, 무엇이 바뀌면 "터질까"?',
          a: '후렴은 한 옥타브 가까이 높은 음, 집이 아닌 {D}에서 출발해 {A}로 도착, 코드도 더 자주 친다. 벌스는 낮게, {F♯m}에서 가라앉게. 대비가 클수록 후렴이 터진다.',
          board: { from: 1, to: 6, pts: [p(4, 4, 'n', 'F♯'), p(4, 2, 'n', 'E'), p(3, 2, 'n', 'A'), p(1, 5, 'n', 'A'), p(1, 2, 'n', 'F♯'), p(2, 5, 'n', 'E'), p(1, 4, 'n', 'G♯')] },
          inst: 'clean',
          bpm: 80,
          items: [
            { label: '벌스', steps: [{ d: 2, c: '{F♯m}', p: [0] }, { d: 1, p: [1] }, { d: 1, p: [0] }, { d: 2, c: '{D}', p: [2] }, { d: 2, p: [0] }] },
            { label: '후렴', steps: [{ d: 2, c: '{D}', p: [3] }, { d: 1, p: [4] }, { d: 1, p: [3] }, { d: 1, c: '{E}', p: [6] }, { d: 1, c: '{E}', p: [5] }, { d: 4, c: '{A}', p: [3] }] },
          ],
        },
        prereq: ['w2', 'r3', 'j2'],
        visuals: [
          flow('한 곡의 뼈대', [
            ['인트로', '후렴 진행을 아르페지오로'],
            ['벌스', '낮게 · 6m이나 1에서'],
            ['프리코러스', '4–5로 끌어올리기'],
            ['후렴', '높게 · 4에서 출발해 1로'],
          ]),
          `<div class="pic"><div class="pic-title">벌스와 후렴의 대비</div>
            <table class="fam"><thead><tr><th></th><th>벌스</th><th>후렴</th></tr></thead><tbody>
            <tr><th>멜로디</th><td>낮게, 말하듯</td><td>높게, 길게</td></tr>
            <tr><th>시작 코드</th><td>{F♯m} 또는 {A}</td><td>{D} (4)</td></tr>
            <tr><th>반주</th><td>아르페지오 · 트라이어드</td><td>스트로크 · 16비트</td></tr>
            </tbody></table></div>`,
        ],
        routine: [
          [3, '벌스 4마디와 후렴 4마디 진행 정하기'],
          [3, '벌스는 아르페지오, 후렴은 스트로크로 이어 치기'],
          [3, '후렴 멜로디를 벌스보다 높은 줄에서'],
        ],
        jams: [jam('{F♯m} {D} {A} {E} {D} {E} {A} {A}', 75, 'ballad'), jam('{D} {E} {C♯m} {F♯m} {D} {E} {A} {A}', 85, 'sixteen')],
        checks: ['벌스와 후렴 진행을 정했다', '벌스는 아르페지오, 후렴은 스트로크로 끊김 없이 넘어간다', '후렴 멜로디가 벌스보다 높다'],
        mission: '벌스 + 후렴 16마디 녹음: 내 첫 곡',
        aha: '후렴이 터지는 건 대비 덕분. 낮다가 높게, 가라앉다가 밝게.',
      },
    ],
  },
  {
    id: 'tech',
    title: '테크닉',
    icon: '✋',
    minutes: 5,
    lessons: [
      ['t1', '팜뮤트', '오른손 날을 브릿지 바로 앞 줄 위에 살짝 얹고 친다.', '음정은 들리면서 짧고 단단한 "둠둠" 소리', 'r1'],
      ['t2', '얼터네이트 피킹', '8분음표를 다운-업 번갈아. 줄을 건너도 순서를 지킨다.', '메트로놈 80에서 모든 음 크기가 고르다', 'r2'],
      ['t3', '비브라토', '손가락이 아니라 손목을 돌려서 줄을 위아래로 일정하게 흔든다.', '흔드는 폭과 속도가 일정하다', 'e1'],
      ['t4', '안 치는 줄 뮤트', '줄을 건너면 방금 친 줄을 왼손 손가락 배나 오른손 손바닥으로 잠재운다.', '다음 음을 칠 때 앞 음이 겹쳐 울리지 않는다', 'c2'],
      ['t5', '슬라이드', '누르는 힘을 유지한 채 미끄러져서 목표 프렛에 정확히 멈춘다.', '도착한 음이 또렷하게 들린다', 'c3'],
      ['t6', '포지션 이동', '이동하기 전 음에서 미리 다음 자리를 보고, 엄지도 같이 옮긴다.', '자리를 옮기는 순간 소리가 끊기지 않는다', 'f2'],
      ['t7', '벤딩', '약지로 밀고 중지·검지로 받친다. 2프렛 위 음을 먼저 쳐서 목표 음을 귀에 넣고 맞춘다.', '벤딩한 음이 2프렛 위 음과 같다', 'l1'],
      ['t10', '레가토', '해머온은 손가락을 프렛 바로 뒤에 내리꽂아 소리 내고, 풀오프는 줄을 살짝 아래로 튕기며 뗀다. 피킹은 첫 음 한 번.', '피킹 한 번에 세 음이 같은 크기로', 'j1'],
      ['t9', '아르페지오 피킹', '코드를 잡아둔 채 한 줄씩 펼쳐 친다. 친 줄이 계속 울리도록 왼손을 떼지 않는다.', '음이 겹쳐 울리며 코드처럼 들린다', 'r3'],
    ].map(([id, title, how, check, use]) => ({
      id,
      title,
      period: '틈틈이',
      goal: check,
      how,
      visuals: [
        `<div class="pic tech-card"><div class="tech-row"><span class="tag gray">어떻게</span><span>${how}</span></div><button class="link" data-go="${use}">이 테크닉을 쓰는 릭: ${USE_NAME[use]} →</button></div>`,
      ],
      routine: [
        [3, `${title}만 느리게 반복`],
        [2, '그 릭에 넣어서 치기'],
      ] as [number, string][],
      checks: [check],
      aha: '테크닉은 따로 익히고, 바로 릭에 넣어야 내 것이 된다.',
    })),
  },
];

// 핵심 레슨: 통과 기준 = 단계 체크
for (const t of TRACKS) for (const l of t.lessons) if (l.stages) l.checks = l.stages.map((s) => s.check);

export const ALL_LESSONS = TRACKS.flatMap((t) => t.lessons.map((l) => ({ ...l, track: t })));
export const findLesson = (id: string) => ALL_LESSONS.find((l) => l.id === id);

/** 이전 단계 구조(s1~s9)의 체크 기록 → 새 레슨 */
export const LEGACY_MAP: Record<string, string> = {
  s1: 'f1', s2: 'c1', s3: 'e1', s4: 'c2', s5: 'c3', s6: 'f2', s7: 'l1', s8: 'c4',
};

/** 위에서 아래로 한 줄. 장(章)은 결실이 나는 지점에서 끊는다 */
export interface Chapter {
  title: string;
  payoff: string;
  lessons: string[];
}
export const CHAPTERS: Chapter[] = [
  { title: '첫 리프', payoff: '록 배킹 위에서 리프', lessons: ['f1', 'r1'] },
  { title: '코드톤', payoff: '코드톤으로 배킹', lessons: ['c1', 'e1', 'r2'] },
  { title: '진행 위에서', payoff: '진행이 바뀌어도 코드톤·펜타로 즉흥', lessons: ['c2', 'c3', 'l1'] },
  { title: '넥 전체로', payoff: '넥 어디서든 코드를 따라가며 솔로', lessons: ['f2', 'n1', 'n2', 'n3'] },
  { title: '귀로 곡 따기', payoff: '처음 듣는 곡의 키·진행·멜로디를 귀로', lessons: ['e2', 'e3', 'e4', 'e5'] },
  { title: '반주', payoff: '좋아하는 곡을 팝·발라드로 반주', lessons: ['r4', 'c4', 'r3'] },
  { title: '마이너 키', payoff: '슬픈 발라드·J-rock 마이너 곡을 반주하고 솔로', lessons: ['m1', 'm2', 'm3'] },
  { title: '팝 색깔', payoff: '코드에 색을 입혀 K-pop·J-pop처럼', lessons: ['p1', 'p2', 'p3'] },
  { title: 'J-rock 솔로', payoff: '빠르고 매끄럽게, 16비트에 올라타기', lessons: ['j1', 'j2'] },
  { title: '내 곡 만들기', payoff: '내 진행, 내 멜로디로 첫 곡', lessons: ['w1', 'w2', 'w3'] },
];
