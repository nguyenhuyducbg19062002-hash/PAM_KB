// Prop reference-sheet specs of LEAVE HER. One entry per prop listed in source/props.curated.json. Format: see production-template/tools/spec-props.mjs.
// Text on a prop only where the script writes it: the single letter J. on the envelope, and LEAVE HER. — W. on the note. The cheque carries no readable text.

export const PROP_SHEET = {
  'PROP-ENVELOPE': {
    core: 'a plain cream paper envelope about 16 cm by 11 cm, landscape, with a pointed back flap, sealed, slightly thick because something stiff is folded inside; on the front, in the middle, one handwritten capital letter and a full stop reading exactly J. in black ink, nothing else written or printed anywhere, no stamp, no logo',
    views: ['the front of the sealed envelope, flat and straight on, showing the single handwritten J. in the middle', 'the back with the pointed flap sealed down', 'the envelope seen at a slight angle showing its thickness', 'the same envelope torn open along its top edge, the torn paper ragged, empty'],
    tones: ['cream paper', 'black ink letter', 'a slightly darker cream shadow under the flap'],
  },
  'PROP-CHEQUE': {
    core: 'a plain fictional paper cheque about 18 cm by 8 cm, pale green with a faint fine wavy security pattern, a blank signature line and a few handwritten lines that are soft and unreadable; no bank name, no logo, no readable words or numbers; one fold line across the middle where it sat in the envelope',
    views: ['the front of the cheque, flat and straight on', 'the cheque seen at an angle showing the fold line', 'the cheque torn into two halves lying side by side'],
    tones: ['pale green paper', 'faint grey-green pattern', 'soft blue-black ink marks'],
  },
  'PROP-NOTE': {
    core: 'a small sheet of plain off-white writing paper about 15 cm by 10 cm, folded once in half; unfolded, it carries two lines of shaky, uneven handwritten capitals in black ink, the first line reading exactly LEAVE HER. and the line below reading exactly — W. , nothing else on the paper',
    views: ['the note unfolded flat and straight on, the two handwritten lines readable', 'the note folded in half, blank outside', 'the folded note half open at an angle'],
    tones: ['off-white paper', 'black ink', 'a soft grey crease line'],
  },
  'PROP-RING': {
    core: 'a thin plain yellow-gold ring with one small round emerald-green stone in a simple four-claw setting, delicate, about 2 cm across; no engraving visible',
    views: ['3/4 view of the ring standing upright, the green stone on top', 'top view looking down onto the stone and claws', 'side view of the thin band'],
    tones: ['warm yellow gold', 'deep clear emerald green stone'],
  },
  'PROP-PHOTO-FRAME': {
    core: 'a small plain silver photo frame about 13 cm by 18 cm, portrait format, with a narrow polished edge slightly tarnished in the corners and a fold-out easel stand at the back; behind its glass an old warm-toned family photograph of a smiling young woman with long wavy auburn hair holding a little girl of about four on her hip, outdoors in soft daylight; no writing on the frame or the photo',
    views: ['the front of the frame standing on its easel, the photograph visible', 'the back of the frame with the velvet backing and fold-out stand', 'the frame lying face down, only the backing visible', 'a 3/4 view showing the thickness of the silver edge'],
    tones: ['tarnished silver', 'dark grey velvet backing', 'warm faded colours of the old photograph', 'auburn hair in the photograph'],
  },
};
export const PROP_FINISH_OF = { 'PROP-PHOTO-FRAME': 'A' };
