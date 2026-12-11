import { svgFromHtml } from '../createIcon';

// Empty state illustration for the education lobby's course list.
// Ported from the views-edu EDU_PRE_DAY_EMPTY_ART; strokes and fills follow the
// theme tokens, sun sparkles keep the design's fixed accents.
export const IconEduPreEmpty = svgFromHtml(
  'IconEduPreEmpty',
  '0 0 240 180',
  '<g style="--art-stroke:color-mix(in srgb, var(--rk-text-primary) 14%, transparent);--art-sun:#f5c14a">'
  + '<defs>'
  + '<radialGradient id="eduPreArtGlow"><stop offset="0" style="stop-color:var(--rk-brand);stop-opacity:.16"/><stop offset="1" style="stop-color:var(--rk-brand);stop-opacity:0"/></radialGradient>'
  + '<linearGradient id="eduPreArtCard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--rk-text-primary) 8%, var(--rk-bg-surface))"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--rk-text-primary) 3%, var(--rk-bg-surface))"/></linearGradient>'
  + '<linearGradient id="eduPreArtBadge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--rk-brand) 70%, #fff)"/><stop offset="1" style="stop-color:var(--rk-brand)"/></linearGradient>'
  + '</defs>'
  + '<ellipse cx="120" cy="100" rx="110" ry="70" fill="url(#eduPreArtGlow)"/>'
  + '<ellipse cx="120" cy="160" rx="64" ry="6" style="fill:#000;opacity:.35"/>'
  + '<rect x="91" y="42" width="92" height="96" rx="14" transform="rotate(8 91 42)" style="fill:color-mix(in srgb, var(--rk-text-primary) 5%, var(--rk-bg-surface));stroke:color-mix(in srgb, var(--rk-text-primary) 7%, transparent)"/>'
  + '<rect x="66" y="40" width="104" height="108" rx="16" fill="url(#eduPreArtCard)" style="stroke:var(--art-stroke)"/>'
  + '<path d="M82 40h72a16 16 0 0 1 16 16v12H66V56a16 16 0 0 1 16-16z" style="fill:color-mix(in srgb, var(--rk-text-primary) 10%, var(--rk-bg-surface))"/>'
  + '<rect x="88" y="30" width="6" height="20" rx="3" style="fill:color-mix(in srgb, var(--rk-text-primary) 26%, var(--rk-bg-surface))"/>'
  + '<rect x="142" y="30" width="6" height="20" rx="3" style="fill:color-mix(in srgb, var(--rk-text-primary) 26%, var(--rk-bg-surface))"/>'
  + '<g style="fill:color-mix(in srgb, var(--rk-text-primary) 10%, var(--rk-bg-surface))">'
  + '<rect x="80" y="80" width="14" height="10" rx="3"/><rect x="100" y="80" width="14" height="10" rx="3"/>'
  + '<rect x="120" y="80" width="14" height="10" rx="3"/><rect x="140" y="80" width="14" height="10" rx="3"/>'
  + '<rect x="80" y="98" width="14" height="10" rx="3"/><rect x="120" y="98" width="14" height="10" rx="3"/>'
  + '<rect x="80" y="116" width="14" height="10" rx="3"/><rect x="100" y="116" width="14" height="10" rx="3"/>'
  + '</g>'
  + '<rect x="100" y="98" width="14" height="10" rx="3" style="fill:none;stroke:var(--rk-brand);stroke-width:1.2;stroke-dasharray:2.5 2"/>'
  + '<circle cx="168" cy="122" r="22" style="fill:none;stroke:var(--rk-brand);stroke-opacity:.25"/>'
  + '<circle cx="168" cy="122" r="18" fill="url(#eduPreArtBadge)"/>'
  + '<path d="M162 122h12M168 116v12" style="fill:none;stroke:color-mix(in srgb, var(--rk-brand) 12%, #000);stroke-width:2.4;stroke-linecap:round"/>'
  + '<path d="M52 52Q52 59 59 59Q52 59 52 66Q52 59 45 59Q52 59 52 52Z" style="fill:var(--art-sun);opacity:.7"/>'
  + '<path d="M190 44Q190 49 195 49Q190 49 190 54Q190 49 185 49Q190 49 190 44Z" style="fill:var(--rk-text-primary);opacity:.5"/>'
  + '<circle cx="44" cy="118" r="3" style="fill:color-mix(in srgb, var(--rk-text-primary) 14%, var(--rk-bg-surface))"/>'
  + '<circle cx="200" cy="80" r="2.5" style="fill:var(--rk-brand);opacity:.5"/>'
  + '<path d="M186 74q7-8 14-2" style="fill:none;stroke:color-mix(in srgb, var(--rk-text-primary) 14%, var(--rk-bg-surface));stroke-width:1.4;stroke-linecap:round"/>'
  + '</g>',
);
