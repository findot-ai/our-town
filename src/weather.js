/* 날씨: Open-Meteo(CC BY 4.0). 받은 글에서 화면에 쓸 것만 고른다 */
export const link = (at) => `https://api.open-meteo.com/v1/forecast?latitude=${at[0]}&longitude=${at[1]}&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&forecast_days=7`;
export const kind = (c) => (c <= 1 ? 'sun' : c === 2 ? 'part' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'rain');
export const NAME = { sun: '맑음', part: '구름 조금', cloud: '흐림', fog: '안개', rain: '비', snow: '눈', storm: '천둥번개' };
const C = '<path d="M11 31a8 8 0 0 1 0-16 10 10 0 0 1 19-2 9 9 0 0 1 0 18z" fill="#8fa9b8"/>', S = '<circle cx="20" cy="20" r="8" fill="#ffb300"/><path d="M20 4v5M20 31v5M4 20h5M31 20h5M9 9l3 3M28 28l3 3M9 31l3-3M28 12l3-3" stroke="#ffb300" stroke-width="3" stroke-linecap="round"/>';
const up = (x) => `<g transform="translate(0 -6)">${x}</g>`, W = { sun: S, part: `<g transform="translate(6 -4)">${S}</g><g transform="translate(-2 5) scale(.9)">${C}</g>`, cloud: C, fog: up(C) + '<path d="M7 31h26M10 36h20" stroke="#5b7b8d" stroke-width="3" stroke-linecap="round"/>', rain: up(C) + '<path d="M13 29l-2 7M21 29l-2 7M29 29l-2 7" stroke="#1769c4" stroke-width="3" stroke-linecap="round"/>', snow: up(C) + '<g fill="#3a9ad9"><circle cx="12" cy="31" r="2.6"/><circle cx="20" cy="35" r="2.6"/><circle cx="28" cy="31" r="2.6"/></g>', storm: up(C) + '<path d="M22 25l-7 8h5l-2 6 8-9h-5z" fill="#ffb300"/>' };
export const icon = (k) => `<svg class="wi" viewBox="0 0 40 40">${W[k]}</svg>`;
export function read(j) {
  const h = j.hourly, d = j.daily;
  return { t: Math.round(j.current.temperature_2m), k: kind(j.current.weather_code),
    days: d.time.map((x, i) => ({ d: x, k: kind(d.weather_code[i]), hi: Math.round(d.temperature_2m_max[i]), lo: Math.round(d.temperature_2m_min[i]) })),
    hours: h.time.map((x, i) => ({ d: x.slice(0, 10), h: Number(x.slice(11, 13)), t: Math.round(h.temperature_2m[i]), p: h.precipitation_probability[i] || 0, mm: h.precipitation[i] || 0, k: kind(h.weather_code[i]) })) };
}
// 그날 from시부터 저녁 8시 사이에 비나 눈이 올 만한지. 확률 50% 이상이거나 0.5mm 이상
export function wet(w, day, from) {
  const l = w.hours.filter((x) => x.d === day && x.h >= from && x.h <= 20 && (x.p >= 50 || x.mm >= .5));
  if (!l.length) return null;
  const n = (k) => l.filter((x) => k.indexOf(x.k) >= 0).length;
  return { h: l[0].h, snow: n(['snow']) > n(['rain', 'storm']), p: Math.max.apply(null, l.map((x) => x.p)) };
}
