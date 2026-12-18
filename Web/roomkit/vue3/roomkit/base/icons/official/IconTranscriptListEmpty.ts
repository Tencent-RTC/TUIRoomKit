import { svgFromHtml } from '../createIcon';

/** A text card with a voice badge, for a transcript with nothing said yet. Accent follows --rk-brand. */
export const IconTranscriptListEmpty = svgFromHtml(
  'IconTranscriptListEmpty',
  '0 0 120 96',
  '<ellipse fill="var(--rk-text-primary)" fill-opacity="0.05" cx="62" cy="88" rx="38" ry="5"/>'
  + '<rect fill="var(--rk-bg-raised)" stroke="var(--rk-border)" x="22" y="22" width="58" height="54" rx="10" transform="rotate(-10 51 49)"/>'
  + '<rect fill="color-mix(in srgb, var(--rk-text-primary) 4%, var(--rk-bg-surface))" stroke="var(--rk-border)" x="34" y="14" width="56" height="66" rx="10"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="44" y="26" width="36" height="5" rx="2.5"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="44" y="37" width="28" height="5" rx="2.5"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="44" y="48" width="32" height="5" rx="2.5"/>'
  + '<rect fill="var(--rk-text-primary)" fill-opacity="0.08" x="44" y="59" width="18" height="5" rx="2.5"/>'
  + '<circle fill="var(--rk-brand)" cx="90" cy="68" r="13"/>'
  + '<path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M84 68v0M87 64v8M90 61v14M93 64v8M96 68v0"/>',
);
