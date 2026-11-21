// EP01-S4 · segment E01-21 (flash memory at the school gate: the billionaire heir arrives in a supercar, the watch on his wrist)
export default [
  {
    seedId: 'E01-18', scene: 'EP01-S4',
    blocking: `In @LOC-WESTBRIDGE-HIGH-FRONT-ENTRANCE in a bright memory, @CHAR-CLARA stands on the wide entrance stair under the awning facing the open iron gate, her phone in her hand; a luxury supercar glides through the gate to the curved drop-off curb far below her, where a chauffeur in a suit opens its door and @CHAR-LIAM steps out beside it, facing the school`,
    startState: `@CHAR-CLARA on the wide entrance stair under the awning in a bright memory of the morning, facing the open iron gate, her phone in her hand`,
    endState: `The luxury watch glittering on @CHAR-LIAM's wrist under his settled cuff, @CHAR-LIAM beside the open door of the supercar at the curb`,
    soundscape: `A hush of morning outside the gate, a low purring engine growing louder, tyres rolling slowly on asphalt, a heavy car door swinging wide`,
    voiceAcoustics: '',
    music: '',
    inner: [
      { who: 'CHAR-CLARA', feeling: 'shy curiosity about the boy everyone talks about', want: 'to see him without being seen', hides: 'how much she wants to be noticed', level: 4, to: { feeling: 'dazzled wonder at the money arriving at the gate', level: 5 } },
      { who: 'CHAR-LIAM', feeling: 'entitled ease at arriving at a place that belongs to his family', want: 'to be treated as the person everyone expects', hides: 'that he is checking who is watching', level: 3, to: { feeling: 'the casual habit of a boy used to wealth', level: 3 } },
    ],
    cuts: [
      {
        beats: [1, 3], seconds: 1.5, split: true, size: 'close', camera: 'static', stability: 'stable',
        lens: '85mm', setup: 'B', purpose: `opens the memory on her eyes, the eyes that will see the money arrive`, cutReason: `her eyes go to the road; the thing that arrives`, composition: `@CHAR-CLARA's face centred, her glasses catching the morning sun, the school building and its stair soft behind her in a glowing memory haze`,
        characters: ['CHAR-CLARA'], incidentals: [], props: [],
        action: `A bright, hazy flash of memory. @CHAR-CLARA stands on the stair with her phone in her hand and turns her face toward the gate as an engine sound swells from the road.`,
        performance: [
          { who: 'CHAR-CLARA', level: 4, stimulus: `a low engine growing louder beyond the gate`, reaction: `her eyes lift toward the gate and widen with bright, shy curiosity, her lips parting`, shift: `shy curiosity swells into dazzled wonder`, response: `she leans a half-step forward on the stair to see` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-CLARA looks down the forecourt toward the gate, past the lens`, focus: `on her eyes and parted lips, the building soft behind`, lighting: `low morning sun from the side, warm and hazy like a memory, the awning shade above her`, sfx: `a low engine swelling and a breath of wind`,
      },
      {
        beats: [1, 3], seconds: 2.5, split: true, continues: true, size: 'wide', camera: 'tilt-up', stability: 'stable', cameraMove: 'starts very low on the asphalt at the gate and tilts up with the car until it ends on the whole car halted at the curb',
        lens: '24mm', setup: 'C', purpose: `the car comes straight at the viewer, money arriving`, cutReason: `the car has halted; the door and the man who comes out of it`, composition: `a gleaming luxury supercar nosing through the open iron gate, its long bonnet and low headlights filling the lower frame, the street and the morning sky beyond`,
        characters: [], incidentals: [], props: [],
        action: `Seen from a low angle, a luxury supercar pulls up in front of the school gate and rolls to a stop at the curb, its polished paint blazing in the morning sun.`,
        performance: [],
        dialogueDelivery: {},
        eyeline: `no one in frame, the headlights aimed straight at the lens`, focus: `on the gleaming nose of the car, the gate soft behind`, lighting: `low morning sun from the side, blazing reflections along the bodywork, long soft shadows of the trees across the paving`, sfx: `a deep engine growl easing down and the crunch of tyres coming to rest`,
      },
      {
        beats: [4, 5], seconds: 2.5, split: true, size: 'medium', camera: 'push-in', stability: 'stable', cameraMove: 'starts at chest height on the opening car door and closes to his shoulders as he steps out and reaches for his cuff',
        lens: '50mm', setup: 'D', purpose: `the door opened for him and the man who steps out of it`, cutReason: `his hand goes to his cuff; the picture goes to what is on it`, composition: `the chauffeur in a suit at the left of frame holding the car door wide, @CHAR-LIAM stepping out at the centre with one hand rising to his cuff, the gleaming supercar beside them and the open iron gate behind, @CHAR-CLARA out of the frame far up on the entrance stair`,
        characters: ['CHAR-LIAM'], incidentals: [], props: [],
        action: `A chauffeur in a suit opens the car door and @CHAR-LIAM steps out into the sun with easy, unhurried poise, then tugs at his cuff, never glancing at the man holding the door.`,
        performance: [
          { who: 'CHAR-LIAM', level: 3, stimulus: `the door held wide for him as he arrives at school`, reaction: `he steps out with his chin high and a cool, smug look, tugging his cuff as the sun hits him`, shift: `entitled ease settles into polished command of the pavement`, response: `he straightens to his full height without a glance at the chauffeur` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-LIAM looks ahead toward the school, his gaze above everyone`, focus: `on @CHAR-LIAM, the car and the chauffeur soft beside him`, lighting: `low morning sun from the side, a rim of light along his shoulder`, sfx: `a heavy car door swinging wide and a polished shoe on the pavement`,
      },
      {
        beats: [4, 5], seconds: 3, split: true, continues: true, size: 'extreme-close', camera: 'static', stability: 'stable',
        lens: '100mm', setup: 'new', cameraPosition: `very close at his wrist, level with the cuff`, purpose: `the watch says what he is without anyone saying it`, turn: 5, composition: `the luxury watch on @CHAR-LIAM's wrist filling the centre of frame, its steel case and dial catching the sun, the edge of his cuff around it`,
        characters: ['CHAR-LIAM'], incidentals: [],
        endHold: { seconds: 1, state: `the luxury watch gleaming on @CHAR-LIAM's wrist in the sun` }, props: [],
        action: `The luxury watch glitters on @CHAR-LIAM's wrist as he settles his cuff over it, a blade of sunlight flashing across the polished case and dial.`,
        performance: [
          { who: 'CHAR-LIAM', level: 3, stimulus: `the sun striking his wrist as he adjusts his cuff`, reaction: `his fingers settle the cuff with a precise tug, the smug ease of a boy used to wealth carried in the unhurried turn of the wrist`, shift: `casual habit of a boy used to wealth`, response: `he lets his hand drop, the watch swinging with it` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-LIAM gazes ahead toward the school above the picture`, focus: `on the face of the watch, the cuff soft at the edges`, lighting: `low morning sun from the side, a flash of light off the steel`, sfx: `a soft metallic glint of the watch and a rustle of fabric`,
      },
    ],
  },
];
