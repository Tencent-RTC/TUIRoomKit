import { svgFromHtml } from '../createIcon';

/** A browser window with a small floating window popped out of it. Accents follow --rk-brand. */
export const IconPipEmpty = svgFromHtml(
  'IconPipEmpty',
  '0 0 120 96',
  '<ellipse fill="var(--rk-text-primary)" fill-opacity="0.05" cx="60" cy="88" rx="40" ry="5"/>'
  + '<rect fill="var(--rk-bg-raised)" stroke="var(--rk-border)" x="14" y="24" width="60" height="48" rx="9" transform="rotate(-8 44 48)"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="var(--rk-border)" x="22" y="14" width="66" height="58" rx="9"/>'
  + '<path fill="color-mix(in srgb, var(--rk-brand) 22%, var(--rk-bg-surface))" d="M31 14h48a9 9 0 0 1 9 9v3H22v-3a9 9 0 0 1 9-9z"/>'
  + '<circle fill="var(--rk-text-primary)" fill-opacity="0.12" cx="30" cy="20" r="2"/>'
  + '<circle fill="var(--rk-text-primary)" fill-opacity="0.12" cx="36" cy="20" r="2"/>'
  + '<rect fill="none" stroke="var(--rk-brand)" stroke-width="1.2" stroke-dasharray="2.5 2" x="30" y="33" width="34" height="30" rx="5"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="color-mix(in srgb, var(--rk-brand) 45%, transparent)" stroke-width="1.4" x="66" y="44" width="40" height="32" rx="7"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.12" x="71" y="49" width="14" height="12" rx="3"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.12" x="87" y="49" width="14" height="12" rx="3"/>'
  + '<rect fill="var(--rk-brand)" x="80" y="66" width="12" height="5" rx="2.5"/>'
  + '<path fill="none" stroke="var(--rk-brand)" stroke-width="2" stroke-opacity="0.7" stroke-linecap="round" stroke-linejoin="round" d="M47 48c6-8 12-10 16-4m0 0v-5m0 5h-5"/>',
);
