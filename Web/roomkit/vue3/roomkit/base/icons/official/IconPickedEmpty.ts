import { svgFromHtml } from '../createIcon';

/** Empty slots with an arrow pointing left, for a selection that has nothing picked yet. Accent follows --rk-brand. */
export const IconPickedEmpty = svgFromHtml(
  'IconPickedEmpty',
  '0 0 120 96',
  '<ellipse fill="var(--rk-text-primary)" fill-opacity="0.05" cx="66" cy="88" rx="36" ry="5"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="var(--rk-border)" x="38" y="16" width="58" height="64" rx="10"/>'
  + '<rect fill="none" stroke="var(--rk-brand)" stroke-width="1.2" stroke-dasharray="2.5 2" x="47" y="26" width="40" height="14" rx="7"/>'
  + '<rect fill="none" stroke="var(--rk-brand)" stroke-width="1.2" stroke-dasharray="2.5 2" x="47" y="46" width="40" height="14" rx="7"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="47" y="66" width="24" height="5" rx="2.5"/>'
  + '<path fill="none" stroke="var(--rk-brand)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M30 48H14m6-6-6 6 6 6"/>',
);
