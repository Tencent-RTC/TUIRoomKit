import { svgFromHtml } from '../createIcon';

// Empty-stage illustration for the education board. Strokes and fills follow the theme
// tokens; sun/purple are fixed accents from the views-edu illustration.
export const IconEduStageEmpty = svgFromHtml(
  'IconEduStageEmpty',
  '0 0 240 160',
  '<g style="stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;--art-stroke:color-mix(in srgb, var(--rk-text-primary) 34%, transparent);--art-sun:#f5c14a;--art-purple:#ba68c8">'
  + '<ellipse cx="120" cy="148" rx="86" ry="5" style="fill:color-mix(in srgb, var(--rk-text-primary) 6%, transparent)"/>'
  + '<path d="M92 120 80 146M148 120l12 26M120 120v24" style="stroke:var(--art-stroke)"/>'
  + '<rect x="48" y="20" width="144" height="100" rx="10" style="fill:color-mix(in srgb, var(--rk-text-primary) 6%, var(--rk-bg-surface));stroke:var(--art-stroke)"/>'
  + '<rect x="64" y="36" width="72" height="50" rx="6" style="fill:color-mix(in srgb, var(--rk-brand) 6%, transparent);stroke:color-mix(in srgb, var(--rk-brand) 55%, transparent);stroke-dasharray:4 4"/>'
  + '<path d="M76 72c6-10 12-14 18-6s12 6 18-6" style="stroke:var(--rk-brand);stroke-width:2.4"/>'
  + '<circle cx="122" cy="50" r="4" style="fill:var(--art-sun)"/>'
  + '<rect x="66" y="118" width="108" height="6" rx="3" style="fill:color-mix(in srgb, var(--rk-text-primary) 12%, var(--rk-bg-surface));stroke:var(--art-stroke)"/>'
  + '<rect x="82" y="111" width="28" height="7" rx="3.5" style="fill:color-mix(in srgb, var(--rk-text-primary) 22%, var(--rk-bg-surface))"/>'
  + '<rect x="104" y="111" width="9" height="7" rx="3" style="fill:var(--rk-brand)"/>'
  + '<rect x="128" y="58" width="80" height="56" rx="8" style="fill:color-mix(in srgb, var(--rk-text-primary) 10%, var(--rk-bg-surface));stroke:var(--art-stroke)"/>'
  + '<path d="M128 70h80" style="stroke:var(--art-stroke)"/>'
  + '<circle cx="136" cy="64" r="2" style="fill:var(--rk-brand)"/>'
  + '<circle cx="142.5" cy="64" r="2" style="fill:var(--art-sun)"/>'
  + '<circle cx="149" cy="64" r="2" style="fill:var(--art-purple)"/>'
  + '<rect x="152" y="80" width="32" height="22" rx="3" style="fill:color-mix(in srgb, var(--art-purple) 22%, transparent)"/>'
  + '<path d="M168 97v-10m-4.5 4.5L168 87l4.5 4.5" style="stroke:var(--art-purple);stroke-width:2"/>'
  + '<path d="M34 44c0 6 2 8 8 8-6 0-8 2-8 8 0-6-2-8-8-8 6 0 8-2 8-8z" style="fill:var(--art-sun)"/>'
  + '<circle cx="212" cy="30" r="6" style="fill:color-mix(in srgb, var(--rk-brand) 30%, transparent)"/>'
  + '<path d="M196 42c-8 4-14 8-18 14" style="stroke:var(--art-stroke);stroke-dasharray:2 4"/>'
  + '<path d="M28 100v8m-4-4h8" style="stroke:var(--art-purple);stroke-width:2"/>'
  + '</g>',
);
