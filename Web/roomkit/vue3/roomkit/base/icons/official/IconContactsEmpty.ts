import { svgFromHtml } from '../createIcon';

/** A contact card, for an empty contact list. Accent follows --rk-brand. */
export const IconContactsEmpty = svgFromHtml(
  'IconContactsEmpty',
  '0 0 120 96',
  '<ellipse fill="var(--rk-text-primary)" fill-opacity="0.05" cx="62" cy="88" rx="38" ry="5"/>'
  + '<rect fill="var(--rk-bg-raised)" stroke="var(--rk-border)" x="22" y="22" width="58" height="54" rx="10" transform="rotate(-10 51 49)"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="var(--rk-border)" x="34" y="14" width="58" height="66" rx="10"/>'
  + '<path fill="color-mix(in srgb, var(--rk-brand) 22%, var(--rk-bg-surface))" d="M44 14h4v66h-4a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10z"/>'
  + '<circle fill="var(--rk-text-primary)" fill-opacity="0.12" cx="70" cy="36" r="9"/>'
  + '<path fill="var(--rk-text-primary)" fill-opacity="0.12" d="M57 58c1.6-7 6.6-11 13-11s11.4 4 13 11z"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="58" y="64" width="24" height="5" rx="2.5"/>',
);
