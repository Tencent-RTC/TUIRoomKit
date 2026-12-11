import { svgFromHtml } from '../createIcon';

// Mini empty illustration for the lobby's "upcoming classes" sidebar card.
// Ported from the views-edu EDU_PRE_SOON_EMPTY_ART.
export const IconEduPreSoonEmpty = svgFromHtml(
  'IconEduPreSoonEmpty',
  '0 0 56 44',
  '<g style="--art-stroke:color-mix(in srgb, var(--rk-text-primary) 14%, transparent);--art-sun:#f5c14a">'
  + '<rect x="10" y="8" width="36" height="32" rx="7" style="fill:color-mix(in srgb, var(--rk-text-primary) 5%, var(--rk-bg-surface));stroke:var(--art-stroke)"/>'
  + '<path d="M17 8h22a7 7 0 0 1 7 7v3H10v-3a7 7 0 0 1 7-7z" style="fill:color-mix(in srgb, var(--rk-text-primary) 10%, var(--rk-bg-surface))"/>'
  + '<rect x="18" y="3" width="3" height="9" rx="1.5" style="fill:color-mix(in srgb, var(--rk-text-primary) 26%, var(--rk-bg-surface))"/>'
  + '<rect x="35" y="3" width="3" height="9" rx="1.5" style="fill:color-mix(in srgb, var(--rk-text-primary) 26%, var(--rk-bg-surface))"/>'
  + '<rect x="18" y="24" width="20" height="9" rx="2.5" style="fill:none;stroke:var(--rk-brand);stroke-width:1.2;stroke-dasharray:2.5 2"/>'
  + '<path d="M49 7Q49 10.4 52.4 10.4Q49 10.4 49 13.8Q49 10.4 45.6 10.4Q49 10.4 49 7Z" style="fill:var(--art-sun);opacity:.7"/>'
  + '<circle cx="5" cy="30" r="1.6" style="fill:color-mix(in srgb, var(--rk-text-primary) 14%, var(--rk-bg-surface))"/>'
  + '</g>',
);
