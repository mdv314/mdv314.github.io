import type { IllustrationFn } from '../types';

function svg(body: string): string {
  return `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const illustrations: Record<string, IllustrationFn> = {
  // CodeSnap: repo files -> semantic AST/architecture artifact
  'projects/codesnap-pipeline': () =>
    svg(
      `<rect x="12" y="18" width="24" height="32" rx="3"/>` +
        `<line x1="18" y1="27" x2="30" y2="27"/>` +
        `<line x1="18" y1="34" x2="27" y2="34"/>` +
        `<line x1="18" y1="41" x2="30" y2="41"/>` +
        `<path d="M40 34h16M52 29l5 5-5 5" class="flare"/>` +
        `<polygon points="82,14 106,26 106,52 82,64 58,52 58,26"/>` +
        `<circle cx="82" cy="39" r="5"/>` +
        `<line x1="82" y1="14" x2="82" y2="34"/>` +
        `<line x1="58" y1="52" x2="77" y2="41"/>` +
        `<line x1="106" y1="52" x2="87" y2="41"/>`
    ),

  // CodeSnap: Spectacles frame with floating 3D graph node cluster
  'projects/codesnap-graph': () =>
    svg(
      `<rect x="12" y="24" width="40" height="28" rx="9"/>` +
        `<rect x="68" y="24" width="40" height="28" rx="9"/>` +
        `<path d="M52 34c4-4 12-4 16 0"/>` +
        `<circle cx="28" cy="36" r="4"/>` +
        `<circle cx="42" cy="43" r="3"/>` +
        `<line x1="31" y1="38" x2="39" y2="42"/>` +
        `<circle cx="88" cy="34" r="4.5" class="flare"/>` +
        `<circle cx="78" cy="44" r="3"/>` +
        `<circle cx="98" cy="44" r="3"/>` +
        `<line x1="85" y1="38" x2="80" y2="42"/>` +
        `<line x1="91" y1="38" x2="96" y2="42"/>`
    ),

  // Connect: two overlapping calendar grids with aligned slot
  'projects/connect-matching': () =>
    svg(
      `<rect x="16" y="16" width="46" height="40" rx="4"/>` +
        `<line x1="16" y1="27" x2="62" y2="27"/>` +
        `<line x1="28" y1="12" x2="28" y2="19"/>` +
        `<line x1="50" y1="12" x2="50" y2="19"/>` +
        `<rect x="56" y="24" width="48" height="42" rx="4"/>` +
        `<line x1="56" y1="35" x2="104" y2="35"/>` +
        `<line x1="68" y1="20" x2="68" y2="27"/>` +
        `<line x1="92" y1="20" x2="92" y2="27"/>` +
        `<rect x="66" y="42" width="14" height="10" rx="2" class="flare"/>` +
        `<line x1="86" y1="45" x2="96" y2="45"/>` +
        `<line x1="86" y1="51" x2="94" y2="51"/>`
    ),

  // Connect: natural request bubble parsed into structured booking tokens
  'projects/connect-intent': () =>
    svg(
      `<rect x="12" y="18" width="42" height="32" rx="6"/>` +
        `<path d="M22 50l-4 10 12-10"/>` +
        `<line x1="20" y1="30" x2="46" y2="30"/>` +
        `<line x1="20" y1="38" x2="38" y2="38"/>` +
        `<path d="M58 34h12M66 29l5 5-5 5" class="flare"/>` +
        `<rect x="76" y="16" width="32" height="48" rx="4"/>` +
        `<line x1="83" y1="27" x2="101" y2="27"/>` +
        `<line x1="83" y1="37" x2="101" y2="37"/>` +
        `<line x1="83" y1="47" x2="96" y2="47"/>`
    ),

  // Connect: automated phone handset with voice waves
  'projects/connect-voice': () =>
    svg(
      `<path d="M28 20c-4 10 12 36 30 42l8-8c2-2 6-2 8 0l8 6c2 2 2 6 0 8-8 6-24 2-40-14S18 22 24 14c2-2 6-2 8 0l6 8c2 2 2 6 0 8l-6 6"/>` +
        `<path d="M74 22c9 3 15 10 17 19" class="flare"/>` +
        `<path d="M82 14c13 5 22 15 25 28"/>`
    ),

  // A.R.I.A.: semantic search lens over course catalog rows
  'projects/aria-catalog': () =>
    svg(
      `<rect x="14" y="14" width="52" height="52" rx="4"/>` +
        `<line x1="22" y1="26" x2="56" y2="26"/>` +
        `<line x1="22" y1="36" x2="50" y2="36"/>` +
        `<line x1="22" y1="46" x2="44" y2="46"/>` +
        `<line x1="22" y1="56" x2="54" y2="56"/>` +
        `<circle cx="82" cy="36" r="14" class="flare"/>` +
        `<line x1="92" y1="46" x2="105" y2="59"/>`
    ),

  // A.R.I.A.: central Gemini hub connected to 5 tool nodes
  'projects/aria-agent': () =>
    svg(
      `<circle cx="60" cy="42" r="9" class="flare"/>` +
        `<circle cx="60" cy="14" r="5"/>` +
        `<circle cx="90" cy="30" r="5"/>` +
        `<circle cx="80" cy="64" r="5"/>` +
        `<circle cx="40" cy="64" r="5"/>` +
        `<circle cx="30" cy="30" r="5"/>` +
        `<line x1="60" y1="33" x2="60" y2="19"/>` +
        `<line x1="68" y1="38" x2="85" y2="32"/>` +
        `<line x1="66" y1="49" x2="77" y2="60"/>` +
        `<line x1="54" y1="49" x2="43" y2="60"/>` +
        `<line x1="52" y1="38" x2="35" y2="32"/>`
    ),

  // A.R.I.A.: streaming voice waveform bars
  'projects/aria-voice': () =>
    svg(
      `<line x1="18" y1="36" x2="18" y2="44"/>` +
        `<line x1="28" y1="28" x2="28" y2="52"/>` +
        `<line x1="38" y1="20" x2="38" y2="60"/>` +
        `<line x1="48" y1="30" x2="48" y2="50"/>` +
        `<line x1="58" y1="14" x2="58" y2="66" class="flare"/>` +
        `<line x1="68" y1="24" x2="68" y2="56"/>` +
        `<line x1="78" y1="32" x2="78" y2="48"/>` +
        `<line x1="88" y1="22" x2="88" y2="58"/>` +
        `<line x1="98" y1="34" x2="98" y2="46"/>`
    ),

  // Foodsafe: twin speech bubbles with globe arcs for 50+ languages
  'projects/foodsafe-speech': () =>
    svg(
      `<rect x="14" y="16" width="44" height="30" rx="6"/>` +
        `<path d="M26 46l-4 10 12-10"/>` +
        `<circle cx="36" cy="31" r="9"/>` +
        `<ellipse cx="36" cy="31" rx="4" ry="9"/>` +
        `<line x1="27" y1="31" x2="45" y2="31"/>` +
        `<rect x="64" y="28" width="42" height="28" rx="6" class="flare"/>` +
        `<path d="M90 56l4 10-12-10"/>` +
        `<path d="M74 42h22"/>`
    ),

  // Foodsafe: camera scan bracket over dish + allergen shield
  'projects/foodsafe-vision': () =>
    svg(
      `<path d="M22 24v-8h10M88 16h10v8M22 56v8h10M88 64h10v-8"/>` +
        `<circle cx="60" cy="40" r="18"/>` +
        `<circle cx="60" cy="40" r="10"/>` +
        `<path d="M60 28v8M60 44v2" class="flare"/>`
    ),

  // Shadow Scrim: tactical map rectangle with angle sightline
  'projects/shadow-scrim-sandbox': () =>
    svg(
      `<rect x="16" y="14" width="88" height="52" rx="4"/>` +
        `<rect x="34" y="28" width="16" height="16" rx="2"/>` +
        `<rect x="70" y="38" width="18" height="14" rx="2"/>` +
        `<circle cx="28" cy="54" r="4"/>` +
        `<circle cx="88" cy="24" r="4"/>` +
        `<path d="M32 51L84 26" stroke-dasharray="4 4" class="flare"/>`
    ),

  // Shadow Scrim: two overlapping nodes / co-authored tactics board
  'projects/shadow-scrim-collab': () =>
    svg(
      `<circle cx="42" cy="34" r="14"/>` +
        `<circle cx="78" cy="34" r="14"/>` +
        `<path d="M52 24c5 6 5 14 0 20" class="flare"/>` +
        `<path d="M24 62c4-8 32-8 36 0"/>` +
        `<path d="M60 62c4-8 32-8 36 0"/>`
    ),

  // Resume Studio: stacked bullet bank cards
  'projects/resume-studio-bank': () =>
    svg(
      `<rect x="20" y="14" width="80" height="14" rx="3"/>` +
        `<rect x="20" y="33" width="80" height="14" rx="3" class="flare"/>` +
        `<rect x="20" y="52" width="80" height="14" rx="3"/>` +
        `<circle cx="29" cy="21" r="2"/>` +
        `<line x1="36" y1="21" x2="90" y2="21"/>` +
        `<circle cx="29" cy="40" r="2"/>` +
        `<line x1="36" y1="40" x2="86" y2="40"/>` +
        `<circle cx="29" cy="59" r="2"/>` +
        `<line x1="36" y1="59" x2="82" y2="59"/>`
    ),

  // Resume Studio: AI selector arrow into live document preview
  'projects/resume-studio-ai': () =>
    svg(
      `<polygon points="26,18 30,28 40,32 30,36 26,46 22,36 12,32 22,28" class="flare"/>` +
        `<path d="M44 32h14"/>` +
        `<path d="M54 27l5 5-5 5"/>` +
        `<rect x="66" y="14" width="38" height="52" rx="3"/>` +
        `<line x1="74" y1="25" x2="96" y2="25"/>` +
        `<line x1="74" y1="35" x2="96" y2="35"/>` +
        `<line x1="74" y1="45" x2="92" y2="45"/>` +
        `<line x1="74" y1="55" x2="88" y2="55"/>`
    ),

  // Claritas Learning: multi-stage schema braces -> structured tree
  'projects/claritas-curriculum': () =>
    svg(
      `<path d="M26 18c-6 0-6 6-6 14 0 5-4 8-6 8 2 0 6 3 6 8 0 8 0 14 6 14"/>` +
        `<path d="M42 18c6 0 6 6 6 14 0 5 4 8 6 8-2 0-6 3-6 8 0 8 0 14-6 14"/>` +
        `<circle cx="72" cy="40" r="5"/>` +
        `<line x1="77" y1="40" x2="92" y2="24"/>` +
        `<line x1="77" y1="40" x2="92" y2="40"/>` +
        `<line x1="77" y1="40" x2="92" y2="56"/>` +
        `<circle cx="97" cy="24" r="4"/>` +
        `<circle cx="97" cy="40" r="4" class="flare"/>` +
        `<circle cx="97" cy="56" r="4"/>`
    ),

  // Claritas Learning: Socratic dialogue + graded check
  'projects/claritas-tutoring': () =>
    svg(
      `<rect x="14" y="16" width="46" height="28" rx="6"/>` +
        `<path d="M28 44l-4 9 11-9"/>` +
        `<path d="M33 25a4 4 0 1 1 6 3c-2 1-2 2-2 4"/>` +
        `<circle cx="37" cy="37" r="1"/>` +
        `<rect x="64" y="34" width="42" height="30" rx="6"/>` +
        `<path d="M76 49l6 6 12-12" class="flare"/>`
    ),

  // More: Megaminer — multi-agent pitch + goal
  'projects/more-megaminer': () =>
    svg(
      `<rect x="16" y="16" width="88" height="48" rx="4"/>` +
        `<line x1="60" y1="16" x2="60" y2="64"/>` +
        `<circle cx="60" cy="40" r="10"/>` +
        `<circle cx="36" cy="32" r="4"/>` +
        `<circle cx="40" cy="50" r="4"/>` +
        `<circle cx="84" cy="40" r="4" class="flare"/>`
    ),

  // More: EchoPlay — fast voice wave + game pad cross
  'projects/more-echoplay': () =>
    svg(
      `<path d="M18 40h10l6-14 8 28 8-22 6 8h10" class="flare"/>` +
        `<rect x="74" y="24" width="32" height="32" rx="8"/>` +
        `<line x1="90" y1="33" x2="90" y2="47"/>` +
        `<line x1="83" y1="40" x2="97" y2="40"/>`
    ),

  // More: Copyrighting in LLMs — image frame under audit lens
  'projects/more-copyright': () =>
    svg(
      `<rect x="18" y="16" width="56" height="48" rx="4"/>` +
        `<path d="M24 54l14-16 12 12 10-10 8 14"/>` +
        `<circle cx="36" cy="28" r="4"/>` +
        `<circle cx="84" cy="44" r="14" class="flare"/>` +
        `<line x1="94" y1="54" x2="104" y2="64"/>`
    ),

  // More: On Track — route line + deviation alert pin
  'projects/more-ontrack': () =>
    svg(
      `<path d="M18 58c18 0 18-36 36-36s18 36 36 36"/>` +
        `<circle cx="18" cy="58" r="4"/>` +
        `<circle cx="90" cy="58" r="4"/>` +
        `<path d="M60 12c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z" class="flare"/>` +
        `<circle cx="60" cy="24" r="3.5"/>`
    ),

  // More: Allergen Detection — nutrition label + scanner beam
  'projects/more-allergen': () =>
    svg(
      `<rect x="30" y="12" width="60" height="56" rx="4"/>` +
        `<line x1="40" y1="24" x2="80" y2="24"/>` +
        `<line x1="40" y1="35" x2="72" y2="35"/>` +
        `<line x1="40" y1="46" x2="76" y2="46"/>` +
        `<line x1="40" y1="57" x2="66" y2="57"/>` +
        `<line x1="20" y1="40" x2="100" y2="40" class="flare"/>`
    ),

  // More: Movie Recommendation — dual film frames linked by similarity
  'projects/more-movies': () =>
    svg(
      `<rect x="16" y="18" width="38" height="44" rx="4"/>` +
        `<polygon points="31,32 31,48 43,40"/>` +
        `<rect x="66" y="18" width="38" height="44" rx="4"/>` +
        `<polygon points="81,32 81,48 93,40"/>` +
        `<path d="M54 40h12" class="flare"/>`
    ),

  // More: Neural Network from Scratch — 3-2-1 MLP graph
  'projects/more-nn': () =>
    svg(
      `<circle cx="26" cy="20" r="4.5"/>` +
        `<circle cx="26" cy="40" r="4.5"/>` +
        `<circle cx="26" cy="60" r="4.5"/>` +
        `<circle cx="60" cy="28" r="4.5"/>` +
        `<circle cx="60" cy="52" r="4.5"/>` +
        `<circle cx="94" cy="40" r="5" class="flare"/>` +
        `<line x1="31" y1="20" x2="55" y2="28"/>` +
        `<line x1="31" y1="40" x2="55" y2="28"/>` +
        `<line x1="31" y1="40" x2="55" y2="52"/>` +
        `<line x1="31" y1="60" x2="55" y2="52"/>` +
        `<line x1="65" y1="28" x2="89" y2="40"/>` +
        `<line x1="65" y1="52" x2="89" y2="40"/>`
    ),

  // More: Weather Database — cloud over stacked SQL cylinder
  'projects/more-weather': () =>
    svg(
      `<path d="M36 36h46a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-20 23z"/>` +
        `<ellipse cx="60" cy="48" rx="20" ry="5" class="flare"/>` +
        `<path d="M40 48v14c0 3 9 5 20 5s20-2 20-5V48"/>`
    ),

  // Smaller builds: compact 2x2 tile grid representing 8 builds
  'projects/smaller-builds': () =>
    svg(
      `<rect x="18" y="14" width="38" height="22" rx="4"/>` +
        `<rect x="64" y="14" width="38" height="22" rx="4"/>` +
        `<rect x="18" y="44" width="38" height="22" rx="4"/>` +
        `<rect x="64" y="44" width="38" height="22" rx="4" class="flare"/>` +
        `<circle cx="37" cy="25" r="4"/>` +
        `<path d="M74 25h18M28 55h18"/>` +
        `<path d="M75 55h6l4-5 4 10 4-5h5"/>`
    ),
};
