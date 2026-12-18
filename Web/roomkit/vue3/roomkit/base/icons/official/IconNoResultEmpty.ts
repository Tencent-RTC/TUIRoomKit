import { svgFromHtml } from '../createIcon';

/** A list card under a magnifier, for searches with no match. Accent follows --rk-brand. */
export const IconNoResultEmpty = svgFromHtml(
  'IconNoResultEmpty',
  '0 0 120 96',
  '<ellipse fill="var(--rk-text-primary)" fill-opacity="0.05" cx="60" cy="88" rx="38" ry="5"/>'
  + '<rect fill="var(--rk-bg-raised)" stroke="var(--rk-border)" x="18" y="22" width="56" height="52" rx="10" transform="rotate(-10 46 48)"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="var(--rk-border)" x="28" y="14" width="58" height="64" rx="10"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="38" y="27" width="34" height="6" rx="3"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="38" y="39" width="24" height="6" rx="3"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="38" y="51" width="18" height="6" rx="3"/>'
  + '<circle fill="color-mix(in srgb, var(--rk-brand) 10%, var(--rk-bg-surface))" stroke="var(--rk-brand)" stroke-width="2.4" cx="80" cy="56" r="15"/>'
  + '<path fill="none" stroke="var(--rk-brand)" stroke-width="5" stroke-linecap="round" d="M91 67l9 9"/>'
  + '<path fill="none" stroke="var(--rk-brand)" stroke-width="2" stroke-opacity="0.7" stroke-linecap="round" d="M75 56h10"/>',
);
