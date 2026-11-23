// Music (omni-prompt/4, the gate pinned by input.musicGate from source/music-gate.json; the cue sheet pinned by source/music-cues.json in the production tools).
// Decided 2026-11-05 (owner, docs/audit-2026-11-05/KE-HOACH-DIEU-CHINH.md section 3): a clip never generates music; the music of the film is laid on the shared
// edit timeline. A scene with music in the script keeps its picture (who presses play, the band playing on the stage, the couple dancing, guests turning to the
// stage); what the clip HEARS is only sound that is not music: the dialogue, people, footsteps, glasses, a button click, the ambience of the place.
// The audit found prompts that forbid music in the fixed AUDIO sentence and ask for it in the plan's own sound text ("a soft melody from a small speaker",
// "the first notes of a live melody"): the gate reads the plan text that reaches the prompt and refuses that contradiction.
//
// What the gate does NOT do (on purpose, see the audit's hypotheses H2-H6): it does not judge pitched ambience (a lamp humming, a chime, string lights humming,
// a radio crackling), it adds no prohibition sentence to the prompt and it never touches the genre sentence. Its words are read in context, never alone:
//   - the field: a SOUND field (soundscape, sfx, voiceAcoustics, dialogueDelivery) is what the clip hears; every other field is picture text;
//   - performers and instruments (a band, a quartet, a piano, a DJ) are a picture: allowed in picture text ("the band plays on the stage"), refused in sound text;
//   - music itself (music, a melody, a song, a tune, a soundtrack, notes of an instrument, a device playing) and singing are sound wherever they are written,
//     except a physical object in picture text (sheet music, a music stand, a music box on a shelf, a song title on a screen);
//   - "band" counts only with a music context (a live / jazz band, the band plays, the band's set, the band on the stage); a ring (the band on her finger, a
//     wedding band), a rubber band, a headband, a band of light are not music;
//   - a clause that denies music ("no music", "without music", "a jazz-less hum", "music-free") is not caught; "the music stops / fades / cuts out" IS caught,
//     because it tells the model that music was playing (the stop is a cue of the edit, written in the cue sheet, not in the clip).

export const musicGateOn = (input) => Number(input?.musicGate) >= 1;

/** How to rewrite a refused text (printed once per failing gate). Words of the v6 rule: "a band becomes the crowd, glasses, footsteps". */
export const MUSIC_RULE = 'Omni clips carry no music: the music is laid on the shared edit timeline. Keep the picture (who presses play on the speaker, the band playing on the stage, the couple dancing, guests turning to the stage) and write in the sound only what is not music: voices, footsteps, glasses, a button click, the ambience of the place (a band becomes the crowd, glasses, footsteps). A dance or a performance gives its visible rhythm in words that are not music, for example: they sway in an unhurried rhythm, about one step a second. The script\'s music cue goes to the "Cue nhạc" sheet of voice-overlay.xlsx, never into the prompt';

/** Fields whose text the clip hears. Every other author field is picture text. */
export const SOUND_FIELDS = new Set(['soundscape', 'sfx', 'voiceAcoustics', 'dialogueDelivery']);

/* ---- preparation: what is never music ---- */
const IDIOMS = [
  /\bsing[- ]?song\b/gi, // a voice quality ("a mocking sing-song")
  /\b(?:sings?|sang|singing)\s+out\b/gi, // calls out loudly
  /\bbird\s?songs?\b/gi, // birds: ambience
  /\bswan song\b/gi, /\bsong and dance\b/gi, // figures of speech
  /\blike (?:a|an|the) (?:song|tune|melody)\b[^,;.]*/gi, // a simile in a script line ("Like a song with the bridge cut out")
  /\b(?:in|out of) tune\b/gi, /\btunes? (?:in|out|into|up)\b/gi, // tuning a radio / being in tune with somebody
  /\b(?:on|off|for) the record\b/gi, // "worth putting on the record" (Heard Chef E01-54)
];
const TAGS = /@(?:CHAR|LOC|PROP|KEYFRAME|INC)-[A-Z0-9][A-Z0-9-]*/g;
const prep = (text, field) => {
  let t = String(text ?? '').replace(TAGS, ' ');
  if (field === 'dialogueDelivery') t = t.replace(/‘[^‘’]*’/g, ' '); // stress marks quote words of the line, not the delivery
  for (const re of IDIOMS) t = t.replace(re, ' ');
  return t;
};
const NEGATION = /\b(?:no|without|not|never|nor|none|zero|free of|instead of|rather than|absence of)\b/i;
/**
 * The clauses of a text: [{ text, denied }]. A short clause (four words or fewer) that follows a clause denying MUSIC in the same sentence carries the denial
 * ("no background music, score, song, singing or instruments"); a clause after a denial of something else does not ("no dialogue, a soft melody").
 */
const clausesOf = (t) => {
  const out = [];
  for (const sentence of t.split(/[.;!?]/)) {
    let carry = false;
    for (const raw of sentence.split(/[,:()]|\s[—–-]\s|—/)) {
      const c = raw.trim();
      if (!c) continue;
      const denied = carry && c.split(/\s+/).length <= 4;
      out.push({ text: c, denied });
      carry = denied || (NEGATION.test(c) && [MUSIC_SOUND, SINGING, PERFORMERS].some((list) => list.some((re) => re.test(c))));
    }
  }
  return out;
};

/* ---- what is music ---- */
// music itself: sound wherever it is written (picture text keeps only the physical objects in OBJECT)
const MUSIC_SOUND = [
  /\bmusic\b/i,
  /\bmusical (?:instruments?|notes?|phrases?|score|numbers?|interludes?|cues?|accompaniment|stings?|chords?)\b/i,
  /\bmelod(?:y|ies)\b/i,
  /\bsongs?\b/i,
  /\b(?:a|an|the|that|this|his|her|their|its|old|same|familiar|soft|faint|little|catchy|cheerful|happy|sad|slow|lilting|jaunty|merry|mournful|haunting) (?:\w+ )?tunes?\b/i,
  /\bhum(?:s|med|ming)? (?:a |the )?(?:\w+ )?tunes?\b/i,
  /\b(?:whistl(?:es|ed|ing)?) (?:a |the )?(?:\w+ )?tunes?\b/i,
  /\bsoundtrack\b/i, /\blullab(?:y|ies)\b/i, /\banthems?\b/i, /\bhymns?\b/i, /\bballads?\b/i, /\bserenade\b/i, /\barias?\b/i, /\bchords?\b/i,
  /\bbass ?line\b/i, /\bdrum ?(?:beats?|rolls?)\b/i, /\bjingles? (?:plays?|playing)\b/i,
  /\b(?:musical|film|orchestral|swelling|rising) score\b/i, /\bscore (?:swells|swelling|rises|rising|builds|building|plays|playing|soars|soaring|kicks in)\b/i,
  /\b(?:bass|dance|club|techno|drum|musical|music|disco) beats?\b/i,
  /\bto the (?:beat|tempo)\b/i, /\bto the rhythm\b(?! of)/i, /\bin time (?:with|to) the (?:beat|band|rhythm)\b/i,
  /\b(?:piano|string|violin|cello|guitar|harp|trumpet|organ|saxophone|bass) (?:notes?|chords?|melod(?:y|ies)|riffs?|solo|music|lines?)\b/i,
  /\bstrings (?:swell|swelling|rise|rising|play|playing|soar|soaring)\b/i, /\bstring (?:section|quartet|notes?)\b/i,
  /\b(?:speakers?|stereo|radio|jukebox|gramophone|record player|music box|phone|laptop|playlist|sound system) (?:plays?|playing|played|blares?|blaring|pumps?|pumping|thumps?|thumping|tinkles?|tinkling)\b(?! (?:a |the )?(?:clip|video|message|voicemail|recording of (?:a |her |his |their )?voice))/i,
  /\b(?:plays?|playing|played|puts? on|putting on|starts?|starting) (?:a|the|some|her|his|their) (?:\w+ )?(?:record|vinyl|playlist|track)\b/i, // a record is a noun here: "a phone starting to record" is not music
];
// singing: vocal music, wherever it is written (the scripts so far have none; when one does, the owner decides: see the report)
const SINGING = [/\b(?:sing|sings|singing|sang|sung)\b/i];
// performers and instruments: a picture. Refused only in sound text (the band is SEEN; what is HEARD is the crowd, glasses, footsteps)
const PERFORMERS = [
  /\b(?:live|jazz|brass|rock|swing|marching|big|cover|house|dance|string|pop|folk|mariachi|polka|hired|wedding-party|four-piece|five-piece|three-piece|piece) bands?\b/i,
  /\bbands?(?:'s)? (?:plays?|playing|played|strikes? up|starting up|starts? (?:up|playing)|kicks? in|launch(?:es)? into|tun(?:es|ing) up|performs?|performing|sets?|music|stage|on (?:the )?stage|leader|members?|stand|onstage|swells?|swelling)\b/i,
  /\bthe band\b(?= (?:on|at|beside|behind) the (?:stage|bandstand|dais|platform))/i,
  /\borchestra(?:l)?\b/i, /\bquartet\b/i, /\bchoir\b/i, /\bmusicians?\b/i, /\b(?:pianist|violinist|cellist|guitarist|drummer|trumpeter|saxophonist|harpist|singer|vocalist)s?\b/i, /\bDJs?\b/,
  /\bpianos?\b/i, /\bviolins?\b/i, /\bcellos?\b/i, /\bguitars?\b/i, /\bharps?\b/i, /\btrumpets?\b/i, /\bsaxophones?\b/i, /\baccordions?\b/i, /\bjazz\b/i, /\bwaltz(?:es)?\b/i,
  /\b(?:the|a|bass|snare|kettle|steel|war|tribal|distant) drums?\b(?! of\b)(?! (?:on|against|his|her|their)\b)/i, /\bdrum ?kit\b/i,
  /\b(?:musical|string|brass|wind|percussion) instruments?\b/i, /\binstruments? (?:play|plays|playing|tuning)\b/i,
  /\bjukebox\b/i, /\bgramophone\b/i, /\brecord player\b/i,
];
// a physical object of music in picture text: never refused there
const OBJECT = /\b(?:sheet music|music (?:stands?|sheets?|box(?:es)?|rooms?|school|teacher|app|player|video|folders?|books?|stool)|song (?:titles?|lists?|sheets?|books?|requests?)|songbooks?|setlists?)\b/gi;

const NOT_A_RING = /\b(?:rubber|head|hair|waist|wrist|arm|elastic|sweat|wedding|gold|golden|silver|platinum|diamond|engagement|eternity|watch|tension|frequency|broad|narrow|thin|wide)[- ]?bands?\b|\bbands? of\b|\bbands? (?:on|around|round|off|from) (?:her|his|their|the|a|my) (?:finger|hand|wrist|arm)\b/i;

function hitIn(clause, list) {
  for (const re of list) {
    const m = clause.match(re);
    if (!m) continue;
    const before = clause.slice(0, m.index).split(/\s+/).slice(-6).join(' ');
    const after = clause.slice(m.index + m[0].length);
    if (NEGATION.test(before) || /^-?(?:less|free)\b/i.test(after)) continue; // "no music", "without the band", "a jazz-less hum", "music-free"
    if (/\bband/i.test(m[0]) && NOT_A_RING.test(clause) && !/\b(?:plays?|playing|stage|live|jazz|brass|music)\b/i.test(clause)) continue;
    return m[0];
  }
  return '';
}

/**
 * The music a piece of author text asks for. field = the author field (authorTexts). Returns [{ hit, clause, sound }] (sound = it is a sound field).
 * Sound fields: music, singing, performers and instruments are refused. Picture fields: music and singing are refused (performers and physical objects stay).
 */
export function musicHits(text, field) {
  const sound = SOUND_FIELDS.has(field);
  const out = [];
  for (const { text: clause, denied } of clausesOf(prep(text, field))) {
    if (denied) continue;
    const lists = sound ? [MUSIC_SOUND, SINGING, PERFORMERS] : [MUSIC_SOUND, SINGING];
    const probe = sound ? clause : clause.replace(OBJECT, ' ');
    for (const list of lists) {
      const hit = hitIn(probe, list);
      if (hit) { out.push({ hit, clause, sound }); break; }
    }
  }
  return out;
}

/**
 * The music gate: texts = authorTexts(seg) of every segment ({ where, field, text }). The `music` field is left to protocol-clean (it already refuses any
 * text there). Returns one message per refused clause.
 */
export function musicIssues(texts) {
  const bad = [];
  for (const t of texts) {
    if (t.field === 'music') continue;
    for (const h of musicHits(t.text, t.field)) {
      bad.push(`${t.where} ${t.field}: "${h.clause.slice(0, 90)}" ${h.sound ? `asks the clip for music ("${h.hit}")` : `names music the clip would have to play ("${h.hit}")`}`);
    }
  }
  return bad;
}

/* ---- the script: music events for the cue sheet (no gate) ---- */
// a dance happens (a verb); "she looks at the dancers" is a look, not a dance event, and a dance floor is a place
const DANCE = /\b(?:dance|dances|danced|dancing|waltz(?:es|ed|ing)?|sway(?:s|ed|ing)? to)\b(?![- ]?floor)/i;
const NOT_A_DANCE = /\b(?:eyes? (?:dance|dances|dancing)|first[- ]dance (?:mics?|song)|dance (?:card|studio|class))\b/i;
const PERFORM = /\b(?:band|orchestra|quartet|choir|musicians?|pianist|violinist|guitarist|drummer|singers?|DJ)\b[^.;]*\b(?:plays?|playing|performs?|performing|strikes? up|on (?:the )?stage)\b|\b(?:plays?|playing) (?:the )?(?:piano|violin|cello|guitar|harp|trumpet|saxophone|drums)\b/i;
export const BEAT_SYNC = /\b(?:on the beat|on every beat|every beat|to the beat|in time (?:with|to) the (?:music|beat|song|band|rhythm)|in step with the (?:music|beat|song)|choreograph\w*|beat drops|match(?:es|ing)? the beat|synchron\w*)\b/i;
// tempo words only (how fast), never colour or register ("a cold string note", "a low pulse" give no tempo)
const TEMPO = /\b\d{2,3}\s*bpm\b|\b(?:slow|slower|fast|faster|quick|upbeat|lively|driving|steady|unhurried|brisk|languid|pounding|thumping|jaunty)\s+(?:pulse|waltz|beat|tempo|rhythm|melody|piano|song|music|ballad|strings?|tune|drums?|dance)\b/i;

/** The sentences of a script ACTION beat that carry a music event: [{ sentence, kind: 'music' | 'dance' | 'perform', beatSync, tempo }]. */
export function scriptMusicEvents(text) {
  const sentences = String(text ?? '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const out = [];
  for (const s of sentences) {
    const t = prep(s, 'script');
    let kind = '';
    if (clausesOf(t).some((c) => !c.denied && hitIn(c.text, [...MUSIC_SOUND, ...SINGING]))) kind = 'music';
    else if (PERFORM.test(t)) kind = 'perform';
    else if (DANCE.test(t) && !NOT_A_DANCE.test(t)) kind = 'dance';
    if (kind) out.push({ sentence: s.trim(), kind, beatSync: BEAT_SYNC.test(s), tempo: (s.match(TEMPO) ?? [''])[0] });
  }
  return out;
}

/** The tempo words of a music cue ("a low pulse", "a slow piano", "60 BPM"), or ''. */
export const tempoOf = (text) => (String(text ?? '').match(TEMPO) ?? [''])[0];
