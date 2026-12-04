// EP01-S4 · segments E01-22 … E01-23 (flash memory at the school gate: the billionaire heir arrives in a supercar)
export default [
  {
    seedId: 'E01-22', scene: 'EP01-S4',
    blocking: `In @LOC-WESTBRIDGE-HIGH-FRONT-ENTRANCE in a bright memory, @CHAR-CLARA stands beside the stone gate pillar with her books held to her chest, watching the road; a luxury supercar glides toward the gate`,
    startState: `@CHAR-CLARA with her face fallen in dread, her eyes locked on the person above her`,
    endState: `A luxury supercar halted at the school gate, its engine idling, glossy in the morning sun`,
    soundscape: `A hush of morning outside the gate, a low purring engine growing louder, tyres rolling slowly on asphalt`,
    voiceAcoustics: '',
    music: '',
    inner: [
      { who: 'CHAR-CLARA', feeling: 'idle waiting, with a flicker of curiosity about him', want: 'to understand why he has taken an interest in her', hides: 'how much she wants to be noticed', level: 3, to: { feeling: 'dazzled wonder at what he has asked of her', level: 5 } },
    ],
    cuts: [
      {
        beats: [1, 1], seconds: 2.5, size: 'medium', camera: 'static', stability: 'stable',
        lens: '35mm', setup: 'A', purpose: `sets the memory: she is waiting at the gate`, cutReason: `the sound of the engine reaches her; her face takes it`, composition: `@CHAR-CLARA at the left of frame beside the stone gate pillar with her books to her chest, the school gate and a bright road behind her, the whole image washed in a glowing memory haze`,
        characters: ['CHAR-CLARA'], incidentals: [], props: [],
        action: `A bright, hazy flash of memory at the school gate. @CHAR-CLARA waits beside the gate pillar with her books to her chest, her head turning toward the road as an engine sound swells.`,
        performance: [
          { who: 'CHAR-CLARA', level: 3, stimulus: `a low engine growing louder on the road`, reaction: `her eyes lift toward the road with bright curiosity as she turns her head, books held to her chest`, shift: `idle waiting turns to curious attention`, response: `she leans a half-step toward the road to see` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-CLARA looks along the road beyond the gate`, focus: `on @CHAR-CLARA, the gate and road soft with memory glow`, lighting: `a soft golden haze of morning sun, bright and dreamlike`, sfx: `a low engine swelling and a breath of wind`,
      },
      {
        beats: [2, 2], seconds: 4, size: 'close', camera: 'push-in', stability: 'stable', cameraMove: 'starts on her whole face and eases in until her awed eyes fill the frame as the engine hum reaches her',
        lens: '85mm', setup: 'B', purpose: `her wonder under the voice that says what he is`, cutReason: `the voice has named him; now the thing that arrives`, composition: `@CHAR-CLARA's face centred, her glasses catching the glow of the sun, a bright blur of road and gate behind`,
        characters: ['CHAR-CLARA'], incidentals: [],
        props: [],
        action: `@CHAR-CLARA gazes toward the road with wide, awed eyes as the engine hum reaches her. Her lips part and her hands tighten around her books, caught between curiosity and shyness.`,
        performance: [
          { who: 'CHAR-CLARA', level: 5, stimulus: `the sight of something grand arriving at the gate`, reaction: `her eyes widen and her lips part, her fingers curling tight into the cover of her books`, shift: `shy curiosity swells into dazzled wonder`, response: `she shrinks half behind the pillar while her gaze stays glued to the road` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-CLARA watches the road beyond the lens with awe`, focus: `on her eyes and parted lips, the gate glow soft behind`, lighting: `soft golden haze from the morning sun, warm on her cheek`, sfx: `a deep engine purr rolling closer`,
      },
      {
        beats: [3, 3], seconds: 3.5, size: 'wide', camera: 'tilt-up', stability: 'stable', cameraMove: 'starts very low on the asphalt at the gate and tilts up with the car as it rolls to the entrance',
        lens: '24mm', setup: 'C', purpose: `the car comes straight at the viewer, money arriving`, composition: `a gleaming luxury supercar nosing into the frame, its long bonnet and low headlights filling the lower frame, the school gate and morning sky above`,
        characters: [], incidentals: [],
        endHold: { seconds: 1, state: `the supercar halted at the gate, glossy and gleaming in the morning sun` }, props: [],
        action: `Seen from a low angle, a luxury supercar pulls up in front of the school gate and rolls to a stop, its polished paint blazing in the morning sun as the camera tilts up its sweeping body.`,
        performance: [],
        dialogueDelivery: {},
        eyeline: `no one in frame, the headlights aimed straight at the lens`, focus: `on the gleaming nose of the car, the gate soft behind`, lighting: `hard bright morning sun, blazing reflections along the bodywork`, sfx: `a deep engine growl easing down and the crunch of tyres coming to rest`,
      },
    ],
  },
  {
    seedId: 'E01-23', scene: 'EP01-S4',
    blocking: `In @LOC-WESTBRIDGE-HIGH-FRONT-ENTRANCE, the supercar waits at the gate with a chauffeur in a suit holding the rear door; @CHAR-LIAM steps out onto the pavement`,
    startState: `A luxury supercar halted at the school gate, its engine idling, glossy in the morning sun`,
    endState: `The luxury watch glittering on @CHAR-LIAM's wrist as he settles his cuff`,
    soundscape: `An idling engine, a heavy car door swinging wide, a polished shoe meeting the pavement, a metallic glint of a watch`,
    voiceAcoustics: '',
    music: '',
    inner: [
      { who: 'CHAR-LIAM', feeling: 'entitled ease at arriving at a place that belongs to his family', want: 'to be treated as the person everyone expects', hides: 'that he is checking who is watching', level: 3, to: { feeling: 'the casual habit of a boy used to wealth', level: 3 } },
    ],
    cuts: [
      {
        beats: [4, 4], seconds: 2.5, size: 'medium', camera: 'push-in', stability: 'stable', cameraMove: 'starts at chest height beside the car and closes to his shoulders as he steps out and straightens',
        lens: '50mm', setup: 'D', purpose: `the door and the man who steps out of it`, cutReason: `he straightens his cuff; the picture goes to what is on it`, composition: `the chauffeur in a suit at the left holding the door wide, @CHAR-LIAM stepping out at the centre with one hand rising to his cuff, the supercar gleaming behind them`,
        characters: ['CHAR-LIAM'], incidentals: [], props: [],
        travel: [{ who: 'CHAR-LIAM', to: 'the pavement beside the open rear door', arrives: true }],
        action: `A chauffeur in a suit opens the rear door and @CHAR-LIAM steps out into the sun with easy, unhurried poise, then straightens his cuff with a tug, never glancing at the man holding the door. The camera pushes in as he steps out and straightens.`,
        performance: [
          { who: 'CHAR-LIAM', level: 3, stimulus: `the door held wide for him as he arrives at school`, reaction: `he steps out with his chin high, tugs his cuff straight and rolls his shoulders as the sun hits him`, shift: `entitled ease settles into polished command of the pavement`, response: `he strides forward without a glance at the chauffeur` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-LIAM looks ahead toward the school gate, his gaze above everyone`, focus: `on @CHAR-LIAM, the car and the chauffeur soft behind`, lighting: `hard bright morning sun, a rim of light along his shoulder`, sfx: `a heavy car door swinging wide and a polished shoe on the pavement`,
      },
      {
        beats: [5, 5], seconds: 3.5, size: 'extreme-close', camera: 'static', stability: 'stable',
        lens: '100mm', setup: 'new', cameraPosition: `very close at his wrist, level with the cuff`, purpose: `the watch says what he is without anyone saying it`, turn: 5, composition: `the luxury watch filling the centre of frame, its steel case and dial catching the sun, the edge of a tailored cuff around it`,
        characters: ['CHAR-LIAM'], incidentals: [],
        endHold: { seconds: 1, state: `the luxury watch gleaming on his wrist in the sun` }, props: [],
        action: `The luxury watch glitters on @CHAR-LIAM's wrist as he settles his cuff over it, a blade of sunlight flashing across the polished case and dial.`,
        performance: [
          { who: 'CHAR-LIAM', level: 3, stimulus: `the sun striking his wrist as he adjusts his cuff`, reaction: `his fingers settle the cuff with a precise tug, the assured, entitled look of a boy used to wealth carried in the unhurried turn of the wrist`, shift: `casual habit of a boy used to wealth`, response: `he lets his hand drop, the watch swinging with it` },
        ],
        dialogueDelivery: {},
        eyeline: `@CHAR-LIAM looks off ahead, his wrist all that is in frame`, focus: `on the face of the watch, the cuff soft at the edges`, lighting: `hard bright morning sun, a flash of light off the steel`, sfx: `a soft metallic glint of the watch and a rustle of fabric`,
      },
    ],
  },
];
