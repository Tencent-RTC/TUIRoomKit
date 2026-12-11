import { svgFromHtml } from '../createIcon';

// Waiting-seat illustration for an absent student. Palette kept from the views-edu art;
// the body clip is inlined via CSS path() so several instances can share one page
// without duplicate DOM ids.
export const IconEduWaitStudent = svgFromHtml(
  'IconEduWaitStudent',
  '0 22 120 110',
  '<circle cx="60" cy="52" r="25" fill="#b4b4b4"/>'
  + '<path d="M8 132c0-30 22-50 52-50s52 20 52 50z" fill="#8a8a8a"/>'
  + '<path d="M44 85c4 6 9 9 16 9s12-3 16-9" fill="none" stroke="#a6a6a6" stroke-width="3" stroke-linecap="round"/>'
  + '<g style="clip-path:path(\'M8 132c0-30 22-50 52-50s52 20 52 50z\')">'
  + '<path d="M84 76h9l-12 56h-9zM36 76h-9l12 56h9z" fill="#4a4a4a"/>'
  + '<path d="M77.04 106h9l-1.39 6h-9zM42.96 106h-9l1.39 6h9z" fill="#4fae6c"/>'
  + '</g>'
  + '<path d="M41 36v9c0 4 8.5 7 19 7s19-3 19-7v-9z" fill="#9a9a9a"/>'
  + '<path d="M60 23l38 11-38 11-38-11z" fill="#d0d0d0"/>'
  + '<path d="M60 34l30 3v13" fill="none" stroke="#4fae6c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<path d="M87.5 49h5l1.5 8h-8z" fill="#4fae6c"/>'
  + '<circle cx="60" cy="34" r="2.2" fill="#4fae6c"/>',
);
