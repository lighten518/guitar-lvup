// 브라우저 안 배킹 · 메트로놈. 실제 악기 녹음(FluidR3 GM, CC BY 3.0)을 음 높이만 바꿔 쓴다
import type { Feel } from './data';

export type Mode = 'backing' | 'click';
export interface JamState {
  chords: string[]; // 마디마다 하나
  bpm: number;
  feel: Feel;
  mode: Mode;
  barsPer: 1 | 2; // 코드 하나가 몇 마디
}
/** 화면 갱신: 몇 번째 코드, 그 코드의 몇 번째 마디, 몇 번째 박(0~3), 카운트인 중인지 */
export type Tick = (chord: number, barInChord: number, beat: number, countIn: boolean) => void;

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL: [RegExp, number[]][] = [
  [/^maj7/, [0, 4, 7, 11]],
  [/^m7/, [0, 3, 7, 10]],
  [/^m/, [0, 3, 7]],
  [/^7/, [0, 4, 7, 10]],
  [/^sus4/, [0, 5, 7]],
  [/^sus2/, [0, 2, 7]],
  [/^add9/, [0, 2, 4, 7]],
  [/^/, [0, 4, 7]],
];

/** 'F♯m7' → 근음 pc와 코드톤 간격. 못 읽으면 undefined */
export function parseChord(name: string) {
  const m = name.match(/^([A-G])([♯#♭b]?)(.*)$/);
  if (!m) return undefined;
  const root = (PC[m[1]] + (m[2] === '♯' || m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12) % 12;
  const ivs = QUAL.find(([re]) => re.test(m[3]))![1];
  return { root, ivs };
}

/* ---------------- 샘플 ---------------- */

export type Inst = 'clean' | 'drive' | 'acoustic' | 'bass';
const INST: Record<Inst, [string, number, number]> = {
  clean: ['electric_guitar_clean', 40, 79],
  drive: ['overdriven_guitar', 40, 64],
  acoustic: ['acoustic_guitar_steel', 40, 79],
  bass: ['electric_bass_finger', 28, 52],
};
const DRUMS = { kick: 36, stick: 37, snare: 38, hat: 42, open: 46, crash: 49 };
type Drum = keyof typeof DRUMS;

const bufs = new Map<string, { buf: AudioBuffer; lead: number }>();
let loading: Promise<void> | undefined;

async function loadOne(path: string) {
  const res = await fetch(`${import.meta.env.BASE_URL}samples/${path}.mp3`);
  const buf = await ctx!.decodeAudioData(await res.arrayBuffer());
  // mp3 앞의 무음을 건너뛰어 박자에 딱 맞게
  const d = buf.getChannelData(0);
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.003) i++;
  bufs.set(path, { buf, lead: Math.max(0, i - 20) / buf.sampleRate });
}

function loadAll() {
  const paths: string[] = Object.values(DRUMS).map((n) => `drums/${n}`);
  for (const [name, lo, hi] of Object.values(INST)) for (let n = lo; n <= hi; n += 3) paths.push(`${name}/${n}`);
  return Promise.all(paths.map(loadOne)).then(() => undefined);
}

let ctx: AudioContext | undefined;
let comp: DynamicsCompressorNode;
let out: GainNode;
let timer: number | undefined;
let raf = 0;
let st: JamState;
let onTick: Tick = () => {};
let step = 0; // 8분음표 단위, 카운트인 포함
let nextAt = 0;
const shown: { t: number; chord: number; barIn: number; beat: number; countIn: boolean }[] = [];

function init() {
  if (ctx) return;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.connect(ctx.destination);
}

function playBuf(path: string, t: number, vol: number, rate = 1, len?: number) {
  const s = bufs.get(path);
  if (!s) return;
  const src = ctx!.createBufferSource();
  src.buffer = s.buf;
  src.playbackRate.value = rate;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(vol, t);
  if (len !== undefined) g.gain.setTargetAtTime(0, t + len, 0.05);
  src.connect(g).connect(out);
  src.start(t, s.lead);
  src.stop(t + (len ?? s.buf.duration) + 0.4);
}

function note(inst: Inst, midi: number, t: number, len: number, vol: number) {
  const [name, lo, hi] = INST[inst];
  const sm = Math.min(hi, lo + Math.round((Math.min(hi, Math.max(lo, midi)) - lo) / 3) * 3);
  playBuf(`${name}/${sm}`, t, vol, 2 ** ((midi - sm) / 12), len);
}

/** 드럼 전체 크기 (기타·베이스 대비) */
const DRUM_LEVEL = 0.55;
const drum = (d: Drum, t: number, vol: number) => playBuf(`drums/${DRUMS[d]}`, t, vol * DRUM_LEVEL);

function click(t: number, accent: boolean) {
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.frequency.value = accent ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.08);
}

/* ---------------- 기타처럼 잡은 코드 ---------------- */

/** 6번줄(E폼) 또는 5번줄(A폼) 근음 바레 코드의 줄별 음 (낮은 줄부터) */
function guitarVoicing(root: number, ivs: number[]) {
  // 3도 자리: 장·단3도, 없으면 sus4(4도) · sus2(2도)
  const third = ivs.includes(3) ? 3 : ivs.includes(4) ? 4 : ivs.includes(5) ? 5 : 2;
  const sev = ivs.includes(10) ? 10 : ivs.includes(11) ? 11 : 0;
  const add9 = ivs.includes(2) && third !== 2; // add9: 옥타브 근음 대신 9도
  const mid = (r: number) => (sev ? r + sev : add9 ? r + 14 : r + 12);
  const f6 = (root - 4 + 12) % 12;
  if (f6 <= 7) {
    const r = 40 + f6;
    return [r, r + 7, mid(r), r + 12 + third, r + 19, r + 24];
  }
  const r = 45 + ((root - 9 + 12) % 12);
  return [r, r + 7, mid(r), r + 12 + third, r + 19];
}

function voicing(name: string) {
  const c = parseChord(name);
  if (!c) return undefined;
  const g = guitarVoicing(c.root, c.ivs);
  const bass = 28 + ((c.root - 4 + 12) % 12);
  const f6 = (c.root - 4 + 12) % 12;
  const pw = f6 <= 7 ? 40 + f6 : 45 + ((c.root - 9 + 12) % 12);
  return {
    g,
    bass,
    fifth: bass + 7,
    sixth: bass + 9,
    third: bass + (c.ivs.includes(3) ? 3 : 4),
    power: [pw, pw + 7, pw + 12],
  };
}

function strum(inst: Inst, notes: number[], t: number, len: number, vol: number, up = false, gap = 0.011) {
  const ns = up ? [...notes].reverse() : notes;
  ns.forEach((m, i) => note(inst, m, t + i * gap, len - i * gap, vol * (up ? 0.8 : 1)));
}

/* ---------------- 리듬 ---------------- */

function play(s: number, t: number, beatLen: number) {
  const bar = Math.floor(s / 8);
  const i = s % 8; // 마디 안 8분음표 자리
  const beat = i >> 1;
  const off = i & 1;
  const countIn = bar === 0;
  const barIdx = bar - 1;
  const chordIdx = countIn ? 0 : Math.floor(barIdx / st.barsPer) % st.chords.length;
  const barIn = countIn ? 0 : barIdx % st.barsPer;
  if (!off) shown.push({ t, chord: chordIdx, barIn, beat, countIn });

  if (countIn || st.mode === 'click') {
    if (!off) click(t, beat === 0);
    return;
  }
  const v = voicing(st.chords[chordIdx]);
  const e = beatLen / 2;
  const loopStart = barIdx % (st.chords.length * st.barsPer) === 0 && i === 0;
  switch (st.feel) {
    case 'rock':
      if (loopStart) drum('crash', t, 0.5);
      if (i === 0 || i === 4 || i === 5) drum('kick', t, 0.9);
      if (i === 2 || i === 6) drum('snare', t, 0.75);
      drum('hat', t, off ? 0.25 : 0.4);
      if (!v) return;
      note('bass', v.bass, t, e * 0.9, 0.8);
      // 파워코드로 8분 다운, 1박에만 클린 코드로 장·단을 들려준다
      strum('drive', v.power, t, e * 0.85, 0.32);
      if (i === 0) strum('clean', v.g.slice(2), t, beatLen * 1.8, 0.22);
      break;
    case 'pop':
      if (loopStart) drum('crash', t, 0.4);
      if (i === 0 || i === 3 || i === 4) drum('kick', t, 0.85);
      if (i === 2 || i === 6) drum('snare', t, 0.6);
      drum('hat', t, off ? 0.2 : 0.32);
      if (!v) return;
      if (i === 0 || i === 3 || i === 4 || i === 6) note('bass', i === 6 ? v.fifth : v.bass, t, e * (i === 0 ? 2.8 : 1.8), 0.8);
      // 다운 · 다운 업 · 업 다운 업
      if ([0, 2, 3, 5, 6, 7].includes(i)) strum('clean', off ? v.g.slice(-4) : v.g, t, e * 1.9, off ? 0.2 : 0.3, !!off);
      break;
    case 'shuffle': {
      if (i === 0 || i === 4) drum('kick', t, 0.85);
      if (i === 2 || i === 6) drum('snare', t, 0.7);
      drum('hat', t, off ? 0.2 : 0.35);
      if (!v) return;
      const line = [v.bass, v.third, v.fifth, v.sixth, v.fifth + 3, v.sixth, v.fifth, v.third];
      note('bass', line[i], t, e * 0.9, 0.85);
      if (i === 2 || i === 6) strum('clean', v.g.slice(1, 5), t, e * 0.8, 0.26);
      break;
    }
    case 'sixteen': {
      // 16비트: 8분 한 칸을 둘로 쪼갠다. 기타는 짧게 끊는 스트로크
      const PAT = 'D.DU.UD.D.DU.UDU';
      const half = e / 2;
      for (const h of [0, 1]) {
        const j = i * 2 + h;
        const tt = t + h * half;
        if (loopStart && j === 0) drum('crash', tt, 0.35);
        if (j === 0 || j === 6 || j === 8 || j === 11) drum('kick', tt, 0.8);
        if (j === 4 || j === 12) drum('snare', tt, 0.6);
        drum('hat', tt, j % 4 === 0 ? 0.28 : j % 2 ? 0.12 : 0.2);
        if (!v) continue;
        if (j === 0 || j === 6 || j === 8 || j === 11) note('bass', v.bass, tt, half * 1.6, 0.8);
        const c = PAT[j];
        if (c !== '.') strum('clean', c === 'U' ? v.g.slice(-4) : v.g.slice(1), tt, half * 1.5, c === 'U' ? 0.16 : 0.24, c === 'U', 0.006);
      }
      break;
    }
    case 'ballad': {
      if (i === 0 || i === 5) drum('kick', t, 0.6);
      if (i === 4) drum('stick', t, 0.5);
      if (!off) drum('hat', t, 0.15);
      if (!v) return;
      if (i === 0) note('bass', v.bass, t, beatLen * 3.9, 0.7);
      const g = v.g;
      const order = g.length === 6 ? [0, 2, 3, 4, 5, 4, 3, 2] : [0, 1, 2, 3, 4, 3, 2, 1];
      note('acoustic', g[order[i]], t, beatLen * 2.5, 0.42);
      break;
    }
  }
}

function schedule() {
  if (!st) return;
  const beatLen = 60 / st.bpm;
  while (nextAt < ctx!.currentTime + 0.12) {
    const swing = st.feel === 'shuffle' && st.mode === 'backing' && step % 2 ? beatLen / 6 : 0;
    play(step, nextAt + swing, beatLen);
    nextAt += beatLen / 2;
    step++;
  }
}

function frame() {
  const now = ctx!.currentTime;
  let last;
  while (shown.length && shown[0].t <= now) last = shown.shift();
  if (last) onTick(last.chord, last.barIn, last.beat, last.countIn);
  raf = requestAnimationFrame(frame);
}

let run = 0;
let pending = false;
export const isPlaying = () => timer !== undefined;
/** 샘플을 불러오는 중 */
export const isPending = () => pending;

/** 재생 중에도 코드·템포·스타일을 바꿀 수 있다 */
export function update(s: JamState) {
  st = s;
}

/** 처음 한 번은 샘플을 불러온 뒤에 시작한다 */
export async function start(s: JamState, tick: Tick, onReady?: () => void) {
  stop();
  stopSteps();
  init();
  // iOS: 무음 스위치가 켜져 있어도 소리가 나게
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = 'playback';
  void ctx!.resume();
  st = s;
  onTick = tick;
  const me = ++run;
  if (bufs.size === 0) {
    pending = true;
    loading ??= loadAll();
    try {
      await loading;
    } catch {
      loading = undefined; // 다음에 다시 시도
    }
    pending = false;
    if (me !== run) return; // 불러오는 사이에 멈춤
  }
  out = ctx!.createGain();
  out.gain.value = 0.8;
  out.connect(comp);
  step = 0;
  shown.length = 0;
  nextAt = ctx!.currentTime + 0.1;
  timer = window.setInterval(schedule, 25);
  schedule();
  raf = requestAnimationFrame(frame);
  onReady?.();
}

export function stop() {
  run++;
  pending = false;
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
  cancelAnimationFrame(raf);
  shown.length = 0;
  if (ctx && out) out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
}

/* ---------------- 발견: 짧은 소리 비교 ---------------- */

/** 한 걸음: 코드(c)를 깔고, 음(m, midi)을 친다. d = 박 수 */
export interface PlayStep {
  c?: string;
  m?: number[];
  d: number;
  up?: boolean;
  arp?: boolean;
}

let seqTimers: number[] = [];
let seqRun = 0;

export function stopSteps() {
  seqRun++;
  seqTimers.forEach(clearTimeout);
  seqTimers = [];
  if (ctx && out && timer === undefined) out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
}

/** 걸음마다 onStep(i), 끝나면 onStep(-1) */
export async function playSteps(steps: PlayStep[], bpm: number, inst: Inst, onStep: (i: number) => void) {
  stop();
  stopSteps();
  const me = seqRun;
  init();
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession) nav.audioSession.type = 'playback';
  void ctx!.resume();
  if (bufs.size === 0) {
    loading ??= loadAll();
    try {
      await loading;
    } catch {
      loading = undefined;
    }
    if (me !== seqRun) return;
  }
  out = ctx!.createGain();
  out.gain.value = 0.8;
  out.connect(comp);
  const beat = 60 / bpm;
  const now = ctx!.currentTime;
  let t = now + 0.08;
  steps.forEach((st, i) => {
    const len = st.d * beat;
    if (st.c) {
      // 다음 코드가 나올 때까지 울린다
      let span = 0;
      for (let j = i; j < steps.length && (j === i || !steps[j].c); j++) span += steps[j].d;
      const v = voicing(st.c);
      if (v) {
        if (st.m?.length) {
          strum('acoustic', v.g, t, span * beat, 0.16, false, 0.02);
          note('bass', v.bass, t, span * beat, 0.35);
        } else if (inst === 'drive') strum('drive', v.power, t, span * beat * 0.9, 0.34);
        else strum(inst, st.up ? v.g.slice(-4) : v.g, t, span * beat * 0.9, st.up ? 0.24 : 0.34, !!st.up);
      }
    }
    if (st.m?.length) {
      if (st.arp) st.m.forEach((m, k) => note(inst, m, t + (k * len) / st.m!.length, len, 0.5));
      else strum(inst, st.m, t, Math.max(len * 0.95, 0.25), 0.55 / Math.sqrt(st.m.length), false, 0.014);
    }
    seqTimers.push(window.setTimeout(() => me === seqRun && onStep(i), (t - now) * 1000));
    t += len;
  });
  seqTimers.push(window.setTimeout(() => me === seqRun && onStep(-1), (t - now) * 1000 + 300));
}

/* ---------------- 내 기타 소리 듣기 (오디오 인터페이스 입력 → 출력) ---------------- */

let gtrStream: MediaStream | undefined;
let gtrSrc: MediaStreamAudioSourceNode | undefined;
let gtrMono: GainNode | undefined;
let gtrGain: GainNode | undefined;
let gtrVol = Number(localStorage.getItem('lvup.gtrVol') ?? '1');

export const guitarOn = () => gtrStream !== undefined;
export const guitarVol = () => gtrVol;

/** 입력을 받아 바로 내보낸다. 반환: 대략의 지연(ms)과 입력 장치 이름 */
export async function startGuitar(): Promise<{ ms: number; name: string }> {
  init();
  await ctx!.resume();
  const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  // 시스템 기본 입력이 아니어도 오디오 인터페이스(라벨에 Rig·Audio·USB 등)를 고른다
  let stream = await navigator.mediaDevices.getUserMedia({ audio: raw });
  const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
  const cur = stream.getAudioTracks()[0];
  const pick = devs.find((d) => /rig|interface|usb audio|scarlett|focusrite|steinberg|zoom|boss|line ?6|irig/i.test(d.label));
  if (pick && pick.label !== cur.label) {
    stream.getTracks().forEach((t) => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ audio: { ...raw, deviceId: { exact: pick.deviceId } } });
  }
  gtrStream = stream;
  gtrSrc = ctx!.createMediaStreamSource(stream);
  // 인터페이스는 기타가 한쪽 채널에만 들어오는 경우가 많다 → 모노로 합쳐 양쪽 귀로
  gtrMono = ctx!.createGain();
  gtrMono.channelCount = 1;
  gtrMono.channelCountMode = 'explicit';
  gtrMono.channelInterpretation = 'speakers';
  gtrGain = ctx!.createGain();
  gtrGain.gain.value = gtrVol;
  gtrSrc.connect(gtrMono).connect(gtrGain).connect(ctx!.destination);
  const tr = stream.getAudioTracks()[0];
  const inLat = (tr.getSettings() as MediaTrackSettings & { latency?: number }).latency ?? 0;
  const ms = Math.round((inLat + ctx!.baseLatency + (ctx!.outputLatency || 0)) * 1000);
  return { ms, name: tr.label };
}

export function stopGuitar() {
  gtrStream?.getTracks().forEach((t) => t.stop());
  gtrSrc?.disconnect();
  gtrGain?.disconnect();
  gtrStream = gtrSrc = gtrMono = gtrGain = undefined;
}

export function setGuitarVol(v: number) {
  gtrVol = Math.max(0, Math.min(4, Math.round(v * 100) / 100));
  localStorage.setItem('lvup.gtrVol', String(gtrVol));
  if (ctx && gtrGain) gtrGain.gain.setTargetAtTime(gtrVol, ctx.currentTime, 0.02);
}
