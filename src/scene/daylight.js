import * as THREE from 'three';
import { lerp, clamp } from './core.js';

/*
 * Time-of-day look book.
 *
 * Every stop describes the complete mood: sky paint, key/ambient light,
 * fog, glow response of lamps & fixtures, rain/wetness, grade and bloom.
 * sampleLook(hour) linearly blends between adjacent stops so both preset
 * jumps and free scrubbing stay continuous.
 */

export const TIMES = [
  { key: 'dawn', label: '清晨', hour: 6.5, weather: '雨后薄雾 · 微雨将歇' },
  { key: 'day', label: '午后', hour: 13.0, weather: '雨过天晴 · 蓝天积云' },
  { key: 'dusk', label: '黄昏', hour: 18.0, weather: '晚霞如火 · 阵雨将至' },
  { key: 'night', label: '雨夜', hour: 22.0, weather: '霓虹湿地 · 持续降雨' },
];

const COLOR_KEYS = ['hemiSky', 'hemiGround', 'keyColor', 'rimColor', 'fogColor', 'skyReflect'];
const NUMBER_KEYS = [
  'exposure',
  'bloomStrength',
  'bloomRadius',
  'bloomThreshold',
  'hemi',
  'keyIntensity',
  'rimIntensity',
  'fogDensity',
  'interiorLights',
  'exteriorLights',
  'halo',
  'fixtures',
  'emissive',
  'sign',
  'lenses',
  'print',
  'signalLight',
  'rain',
  'wet',
  'saturation',
  'contrast',
  'vignette',
  'grain',
  'shadowCool',
  'warmMids',
];

function makeLook(raw) {
  const look = {};
  for (const k of NUMBER_KEYS) {
    if (!(k in raw)) throw new Error(`daylight look is missing ${k}`);
    look[k] = raw[k];
  }
  for (const k of COLOR_KEYS) {
    if (!(k in raw)) throw new Error(`daylight look is missing ${k}`);
    look[k] = raw[k] && raw[k].isColor ? raw[k].clone() : new THREE.Color(raw[k]);
  }
  return look;
}

/* -------------------------------- night ------------------------------- */
const NIGHT = makeLook({
  exposure: 1.025,
  bloomStrength: 0.325,
  bloomRadius: 0.5,
  bloomThreshold: 1.03,
  hemiSky: 0xaac2e8,
  hemiGround: 0x262234,
  hemi: 0.86,
  keyColor: 0xb8ccf7,
  keyIntensity: 1.12,
  rimColor: 0x7d92ce,
  rimIntensity: 0.24,
  fogColor: 0x0a162c,
  fogDensity: 0.0095,
  interiorLights: 1,
  exteriorLights: 1,
  halo: 1,
  fixtures: 1,
  emissive: 1,
  sign: 1,
  lenses: 1,
  print: 1,
  signalLight: 1,
  rain: 1,
  wet: 1,
  skyReflect: 0x020712,
  saturation: 1.075,
  contrast: 1.035,
  vignette: 0.48,
  grain: 0.018,
  shadowCool: 1,
  warmMids: 1,
});

/* -------------------------------- dawn -------------------------------- */
const DAWN = makeLook({
  exposure: 1.04,
  bloomStrength: 0.2,
  bloomRadius: 0.48,
  bloomThreshold: 1.05,
  hemiSky: 0xd9cfe4,
  hemiGround: 0x5a4a52,
  hemi: 1.12,
  keyColor: 0xffc999,
  keyIntensity: 1.58,
  rimColor: 0x9aa6da,
  rimIntensity: 0.32,
  fogColor: 0x8a89a8,
  fogDensity: 0.0078,
  interiorLights: 0.9,
  exteriorLights: 0.34,
  halo: 0.48,
  fixtures: 0.74,
  emissive: 0.73,
  sign: 0.985,
  lenses: 0.88,
  print: 0.94,
  signalLight: 0.55,
  rain: 0.34,
  wet: 0.94,
  skyReflect: 0xb7a6b5,
  saturation: 1.06,
  contrast: 1.008,
  vignette: 0.32,
  grain: 0.019,
  shadowCool: 0.5,
  warmMids: 1.25,
});

/* --------------------------------- day -------------------------------- */
const DAY_MORNING = makeLook({
  exposure: 1.04,
  bloomStrength: 0.095,
  bloomRadius: 0.4,
  bloomThreshold: 1.24,
  hemiSky: 0xd9ebff,
  hemiGround: 0xac9c89,
  hemi: 1.58,
  keyColor: 0xfff1dc,
  keyIntensity: 2.85,
  rimColor: 0x9cc4ff,
  rimIntensity: 0.5,
  fogColor: 0xb1d2ef,
  fogDensity: 0.0026,
  interiorLights: 0.84,
  exteriorLights: 0.035,
  halo: 0,
  fixtures: 0.2,
  emissive: 0.56,
  sign: 0.96,
  lenses: 0.7,
  print: 0.88,
  signalLight: 0.24,
  rain: 0,
  wet: 0.72,
  skyReflect: 0xa9d3ed,
  saturation: 1.075,
  contrast: 1.024,
  vignette: 0.18,
  grain: 0.009,
  shadowCool: 0.14,
  warmMids: 0.45,
});

const DAY_NOON = makeLook({
  exposure: 1.04,
  bloomStrength: 0.085,
  bloomRadius: 0.38,
  bloomThreshold: 1.26,
  hemiSky: 0xdcecff,
  hemiGround: 0xb2a28c,
  hemi: 1.72,
  keyColor: 0xfff5e6,
  keyIntensity: 3.2,
  rimColor: 0x9bc8ff,
  rimIntensity: 0.56,
  fogColor: 0xb7d7f1,
  fogDensity: 0.0024,
  interiorLights: 0.82,
  exteriorLights: 0.03,
  halo: 0,
  fixtures: 0.17,
  emissive: 0.54,
  sign: 0.96,
  lenses: 0.7,
  print: 0.86,
  signalLight: 0.22,
  rain: 0,
  wet: 0.63,
  skyReflect: 0xa6d4f0,
  saturation: 1.085,
  contrast: 1.028,
  vignette: 0.17,
  grain: 0.008,
  shadowCool: 0.12,
  warmMids: 0.4,
});

const DAY_WARM = makeLook({
  exposure: 1.04,
  bloomStrength: 0.09,
  bloomRadius: 0.4,
  bloomThreshold: 1.24,
  hemiSky: 0xe3e8f7,
  hemiGround: 0xb09c86,
  hemi: 1.6,
  keyColor: 0xffe3bd,
  keyIntensity: 2.95,
  rimColor: 0xa4b4ef,
  rimIntensity: 0.5,
  fogColor: 0xc4d4e8,
  fogDensity: 0.0028,
  interiorLights: 0.84,
  exteriorLights: 0.05,
  halo: 0,
  fixtures: 0.2,
  emissive: 0.56,
  sign: 0.965,
  lenses: 0.75,
  print: 0.87,
  signalLight: 0.26,
  rain: 0,
  wet: 0.6,
  skyReflect: 0xb8cfe2,
  saturation: 1.08,
  contrast: 1.025,
  vignette: 0.19,
  grain: 0.009,
  shadowCool: 0.17,
  warmMids: 0.65,
});

/* -------------------------------- dusk -------------------------------- */
const DUSK = makeLook({
  exposure: 1.035,
  bloomStrength: 0.3,
  bloomRadius: 0.52,
  bloomThreshold: 1.035,
  hemiSky: 0xffc59c,
  hemiGround: 0x41375a,
  hemi: 0.8,
  keyColor: 0xff9c5f,
  keyIntensity: 1.6,
  rimColor: 0x8c87dc,
  rimIntensity: 0.38,
  fogColor: 0x6c5277,
  fogDensity: 0.0068,
  interiorLights: 1,
  exteriorLights: 0.9,
  halo: 0.94,
  fixtures: 0.97,
  emissive: 0.97,
  sign: 1,
  lenses: 1,
  print: 0.99,
  signalLight: 0.9,
  rain: 0.66,
  wet: 0.96,
  skyReflect: 0xc77b67,
  saturation: 1.09,
  contrast: 1.025,
  vignette: 0.42,
  grain: 0.021,
  shadowCool: 0.68,
  warmMids: 1.2,
});

/* sorted keyframes; hour 24 mirrors hour 0 so interpolation wraps cleanly */
const STOPS = [
  { hour: 0, sky: 'night', look: NIGHT },
  { hour: 5.35, sky: 'night', look: NIGHT },
  { hour: 6.5, sky: 'dawn', look: DAWN },
  { hour: 8.3, sky: 'day', look: DAY_MORNING },
  { hour: 12.5, sky: 'day', look: DAY_NOON },
  { hour: 16.1, sky: 'day', look: DAY_WARM },
  { hour: 18.0, sky: 'dusk', look: DUSK },
  { hour: 19.7, sky: 'night', look: NIGHT },
  { hour: 24, sky: 'night', look: NIGHT },
];

export function normalizeHour(hour) {
  return ((hour % 24) + 24) % 24;
}

export function sampleLook(hour) {
  const h = normalizeHour(hour);
  let i = 0;
  while (i < STOPS.length - 2 && h >= STOPS[i + 1].hour) i++;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const raw = clamp((h - a.hour) / (b.hour - a.hour), 0, 1);
  const u = raw * raw * (3 - 2 * raw);
  const la = a.look;
  const lb = b.look;
  const out = {
    hour: h,
    skyA: a.sky,
    skyB: b.sky,
    skyMix: a.sky === b.sky ? 0 : raw,
    raw,
  };
  for (const k of NUMBER_KEYS) out[k] = lerp(la[k], lb[k], u);
  for (const k of COLOR_KEYS) out[k] = new THREE.Color().lerpColors(la[k], lb[k], u);
  return out;
}

export function formatHour(hour) {
  const h = normalizeHour(hour);
  let hh = Math.floor(h);
  let mm = Math.round((h - hh) * 60);
  if (mm === 60) {
    mm = 0;
    hh = (hh + 1) % 24;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function presetAt(hour, tolerance = 0.2) {
  const h = normalizeHour(hour);
  for (const p of TIMES) {
    const d = Math.abs(((h - p.hour + 12) % 24) - 12);
    if (d <= tolerance) return p;
  }
  return null;
}

export function parseTimeInput(input) {
  if (input === null || input === undefined) return null;
  const s = String(input).trim().toLowerCase();
  if (!s) return null;
  for (const p of TIMES) {
    if (p.key === s || p.label === s) return p.hour;
  }
  if (s === 'morning' || s === 'sunrise') return 6.5;
  if (s === 'noon' || s === 'afternoon') return 13.0;
  if (s === 'sunset' || s === 'evening') return 18.0;
  const m = s.match(/^(\d{1,2})(?::(\d{1,2})|\.(\d+))?$/);
  if (m) {
    const h = Number(m[1]) + (m[2] !== undefined ? Number(m[2]) / 60 : m[3] !== undefined ? Number(`0.${m[3]}`) : 0);
    if (Number.isFinite(h) && h >= 0 && h <= 24) return h % 24;
  }
  return null;
}
