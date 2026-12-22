// One line drawing per script cover, 48 x 48, no fill, drawn in the cover's ink colour
// (stroke: currentColor, width 2.6, round caps and joins; see css/projects.css).
// Which project gets which is set by the spreadsheet's Icon column, through ICON_KEYS
// in tools/sync_projects.py. `ticket` is used on the Media page only.
const ICONS = {
  // shark fin cutting through the water
  fin: `<path d="M12 33C16 22 23 13 34 7c-3 8-2.5 17 2.5 26"/><path d="M3 35c4 0 4-2.5 8-2.5s4 2.5 8 2.5 4-2.5 8-2.5 4 2.5 8 2.5 4-2.5 8-2.5"/><path d="M11 41c3 0 3-2 6-2s3 2 6 2 3-2 6-2 3 2 6 2"/>`,
  // lightning bolt
  bolt: `<path d="M28 4L11 27h11l-4 17 19-25H26l5-15z"/>`,
  // two pine trees
  trees: `<path d="M15 5l-7 11h4L6 26h5L4 35h22l-7-9h5l-6-10h4z"/><path d="M37 15l-5 8h3l-5 7h4l-5 7h16l-5-7h4l-5-7h3z"/><path d="M15 35v7M37 37v5M4 42h40"/>`,
  // brain
  brain: `<g transform="translate(0 5)"><path d="M24 10c-1.5-3.5-7-4-9-.5-4-.5-7 3-5.5 6.5-3.5 1.5-4 6.5-.5 8.5-2 3.5.5 8 4.5 7.5 1 3.5 6.5 4.5 8.5 1.5"/><path d="M24 10c1.5-3.5 7-4 9-.5 4-.5 7 3 5.5 6.5 3.5 1.5 4 6.5.5 8.5 2 3.5-.5 8-4.5 7.5-1 3.5-6.5 4.5-8.5 1.5"/><path d="M24 10v23.5"/><path d="M15 16c2 0 4 1.5 4 4M14.5 25c2.5-1 5 0 6 2M33 16c-2 0-4 1.5-4 4M33.5 25c-2.5-1-5 0-6 2"/></g>`,
  // CRT television
  crt: `<path d="M17 6l7 7 7-7"/><rect x="6" y="13" width="36" height="25" rx="4"/><rect x="10" y="17" width="23" height="17" rx="5"/><circle cx="37.5" cy="21" r="1.6"/><circle cx="37.5" cy="27" r="1.6"/><path d="M12 38l-2 4M36 38l2 4"/>`,
  // greater than or equal to
  gte: `<path d="M14 10l20 11-20 11"/><path d="M14 39h20"/>`,
  // greater than or equal to, on a record
  gteRecord: `<circle cx="24" cy="24" r="19"/><path d="M18 13l13 7.5-13 7.5"/><path d="M18 34h13"/>`,
  // bold letter F and an asterisk
  fStar: `<path d="M8 8h20v7H16v6h10v7H16v12H8z"/><path d="M37 9v16M30 13l14 8M30 21l14-8"/>`,
  // storm
  storm: `<path d="M14 30h-1a8 8 0 1 1 2-15.7A11 11 0 0 1 36 16a7 7 0 0 1 0 14h-2"/><path d="M26 24l-6 10h7l-5 10"/>`,
  // record player
  record: `<rect x="5" y="11" width="38" height="29" rx="3"/><circle cx="20" cy="25.5" r="10"/><circle cx="20" cy="25.5" r="2"/><circle cx="37" cy="16" r="1.8"/><path d="M37 18v11l-6 5"/>`,
  // coffee cup
  coffee: `<path d="M9 19h25v9a11 11 0 0 1-11 11h-3A11 11 0 0 1 9 28z"/><path d="M34 22h3a5 5 0 0 1 0 10h-4"/><path d="M17 6c-2 3 2 5 0 9M25 6c-2 3 2 5 0 9"/><path d="M6 43h31"/>`,
  // magazine cover
  magazine: `<rect x="10" y="4" width="28" height="40" rx="1"/><path d="M14 10h20M14 15h9"/><circle cx="24" cy="25" r="6"/><path d="M15 41c1-5 5-8 9-8s8 3 9 8"/>`,
  // cocktail glass
  cocktail: `<path d="M8 9h32L24 26z"/><path d="M24 26v15M16 42h16"/><path d="M33 4l-7 11"/><circle cx="25" cy="17" r="2.5"/>`,
  // security camera on a wall bracket
  cctv: `<g transform="rotate(14 22 19)"><rect x="9" y="13" width="26" height="12" rx="2"/><path d="M9 16H5v6h4"/></g><path d="M28 28l4 8h10M42 30v12"/>`,
  // inverted cross
  crossDown: `<path d="M24 5v38M15 31h18"/>`,
  // crescent moon
  moon: `<path d="M30 6a18 18 0 1 0 12 27A15 15 0 0 1 30 6z"/>`,
  // jack-o'-lantern
  pumpkin: `<path d="M24 12c-12-2-19 6-19 15s7 15 19 15 19-6 19-15-7-17-19-15z"/><path d="M24 12c-4 6-4 24 0 30M24 12c4 6 4 24 0 30"/><path d="M24 12c0-4 2-6 5-7"/>`,
  // globe
  globe: `<circle cx="24" cy="24" r="18"/><path d="M6 24h36M24 6c-6 5-8 12-8 18s2 13 8 18c6-5 8-12 8-18s-2-13-8-18z"/><path d="M9 14h30M9 34h30"/>`,
  // ocean wave
  wave: `<path d="M4 34c6 0 8-4 12-4s6 4 12 4 8-4 12-4 4 2 4 2"/><path d="M6 26c2-11 13-18 23-15 6 2 9 8 7 13-2 4-8 4-10 0-1-3 1-6 4-6"/><path d="M4 42c6 0 8-4 12-4s6 4 12 4 8-4 12-4 4 2 4 2"/>`,
  // medical syringe
  needle: `<g transform="rotate(45 24 24)"><rect x="19" y="13" width="10" height="20" rx="1"/><path d="M24 13V5M20 5h8M15 13h18M22 33h4v3h-4zM24 36v9"/><path d="M19 18h3M19 22h3M19 26h3"/></g>`,
  // tree
  tree: `<path d="M24 44V24M24 32l-6-5M24 28l5-4"/><path d="M24 24c-9 1-15-4-13-11 1-5 6-7 9-6 1-3 6-4 8-1 4-1 9 2 9 7 3 2 3 8-1 10-3 2-8 2-12 1z"/>`,
  // American football
  football: `<path d="M8 40C6 25 18 8 40 8c2 15-10 32-32 32z"/><path d="M17 31l14-14M20 25l3 3M24 21l3 3M28 17l3 3"/>`,
  // disco ball
  discoBall: `<path d="M24 3v6"/><circle cx="24" cy="26" r="16"/><path d="M8 26h32M10 18h28M10 34h28M24 10c-6 5-6 27 0 32M24 10c6 5 6 27 0 32"/><path d="M41 6l2 3M44 13h-3"/>`,
  // admit-one ticket stub (Broke People Play Festival)
  ticket: `<path d="M5 14h38v7a4 4 0 0 0 0 8v7H5v-7a4 4 0 0 0 0-8z"/><path d="M33 14v22" stroke-dasharray="2.5 3"/><path d="M12 22h14M12 28h10"/>`,
};
