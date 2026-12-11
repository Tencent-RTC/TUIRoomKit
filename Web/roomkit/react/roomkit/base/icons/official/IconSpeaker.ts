import { svgFromHtml } from '../createIcon';

// Speaker horn with two sound arcs, ported from the room-next speaker icon.
export const IconSpeaker = svgFromHtml(
  'IconSpeaker',
  '0 0 24 24',
  '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>'
  + '<path d="M19.07 4.93a10 10 0 0 1 0 14.14" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>'
  + '<path d="M15.54 8.46a5 5 0 0 1 0 7.07" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  {
    'fill': 'none',
    'stroke': 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  },
);
