// Prop reference-sheet specs. One entry per prop listed in source/props.curated.json.
// EMPTY TEMPLATE (a story with no recurring prop leaves PROP_SHEET empty and source/props.curated.json `props: []`).
// Worked example (a referenced vehicle prop): examples/selftest-v6/tools/spec-props.mjs and examples/selftest-v6/source/props.curated.json.
//
//   'PROP-ID': { core: 'what the object is', views: ['first = main view', '3/4 view', ...], tones: ['true colours of the object itself'] }
// Text visible on a prop is kept out of the sheet unless the script states it.
// When the script DOES state it (a boat's name on the bow, a shop sign, a name on a door), the prop's core says it exactly: the words letter for letter, one line
// or two, the colour, the letter style and where they sit ('MARGARET ANN in navy capitals on ONE line along both sides of the bow'). Without it every video shot
// invents its own lettering (IDE 31 video 012: the name was drawn on two lines and could not be painted out in one stroke).

export const PROP_SHEET = {
};
export const PROP_FINISH_OF = {};
