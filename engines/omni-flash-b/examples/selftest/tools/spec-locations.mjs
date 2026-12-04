// LOCATIONS of the self-test slice, with the space plan of each (source/spatial-model.json). Same format as a real spec; see the comments in production-template/tools/spec-locations.mjs.
// Under the spatial model LOCATION_LAYOUT and anchors are computed from `space` (tools/space.mjs), so neither is written here.

export const L = (id, name, intExt, o) => ({ id, name, intExt, finish: 'B', inferred: [], ...o });

export const LOCATIONS = [
  {
    "id": "LOC-WESTBRIDGE-HIGH-HALLWAY",
    "name": "Westbridge High hallway",
    "intExt": "INT",
    "finish": "B",
    "inferred": [
      "pale polished floor",
      "windows along one long wall above a low run of lockers",
      "trophy case, bulletin board and water fountain",
      "the corner toward the library and auditorium",
      "the restroom door among the lockers near the far end"
    ],
    "facts": [
      {
        "scene": "EP01-S1",
        "quote": "a wide hallway lined with navy-blue lockers"
      },
      {
        "scene": "EP01-S1",
        "quote": "A banner hangs from the ceiling: WESTBRIDGE HAWKS — GO FOR GOLD!"
      },
      {
        "scene": "EP01-S3",
        "quote": "Morning light streams through large glass windows"
      }
    ],
    "core": "The main hallway of Westbridge High, a prestigious private school: a wide, long corridor with a pale polished floor worn into a soft path down the middle, navy-blue lockers with dented doors and combination dials, warm wood classroom doors with small wired-glass panes, large steel-framed glass windows, and a banner hanging from the ceiling reading WESTBRIDGE HAWKS — GO FOR GOLD!.",
    "light": "bright morning daylight through the glass windows, even school fluorescent fill in the corridor",
    "decor": "The trophy case with its shelves of cups and plaques, the bulletin board pinned with notices, the water fountain beside it, the ceiling banner.",
    "use": {
      "by": "students and teachers of a busy private school",
      "for": "getting between classes in the minutes before the first bell",
      "before": "the morning rush has just thinned out",
      "traces": "a few locker doors left ajar with a jacket sleeve hanging out of one, a backpack slumped against the lockers, notices on the board pinned over older ones with curled corners, a faint scuff path worn along the middle of the polished floor"
    },
    "space": {
      "orientation": "compass",
      "size": { "width": 5, "depth": 30 },
      "shape": "a long, wide corridor running north to south, with a ceiling of fluorescent panels",
      "sides": {
        "north": "the far corner turning toward the library",
        "east": "tall navy lockers and wood classroom doors",
        "south": "the double door to the entrance hall",
        "west": "tall glass windows over a low run of lockers"
      },
      "openings": [
        {
          "id": "MAIN-DOOR",
          "kind": "double door",
          "what": "the double door to the entrance hall",
          "side": "south",
          "along": "middle",
          "leadsTo": "the entrance hall",
          "basis": "inferred"
        },
        {
          "id": "RESTROOM-DOOR",
          "kind": "door",
          "what": "the door of the girls' restroom",
          "side": "east",
          "along": "north",
          "leadsTo": "LOC-GIRLS-RESTROOM",
          "basis": "inferred"
        },
        {
          "id": "WINDOWS",
          "kind": "window",
          "what": "the large glass windows",
          "side": "west",
          "along": "middle",
          "basis": "script"
        }
      ],
      "objects": [
        {
          "id": "BANNER",
          "what": "the hanging school banner",
          "at": "C",
          "fixed": true,
          "blocks": false,
          "basis": "script"
        },
        {
          "id": "TROPHY-CASE",
          "size": [0.5, 2], "height": 1.9,
          "what": "the glass trophy case of cups and plaques",
          "at": "SW",
          "against": "west",
          "fixed": true,
          "blocks": true,
          "basis": "inferred"
        },
        {
          "id": "NOTICE-BOARD",
          "what": "the bulletin board pinned with notices",
          "at": "W",
          "against": "west",
          "fixed": true,
          "blocks": false,
          "basis": "inferred"
        },
        {
          "id": "FOUNTAIN",
          "size": [0.5, 0.6],
          "what": "the steel water fountain",
          "at": "NW",
          "against": "west",
          "fixed": true,
          "blocks": true,
          "basis": "inferred"
        },
        {
          "id": "LOCKER-BANK",
          "size": [0.5, 10], "height": 1.9,
          "what": "the bank of navy lockers",
          "at": "E",
          "against": "east",
          "fixed": true,
          "blocks": true,
          "basis": "script"
        }
      ],
      "zones": [
        {
          "id": "MID-HALL",
          "what": "the open middle of the hallway under the banner",
          "at": "C",
          "use": "students walk through and gather"
        },
        {
          "id": "FAR-END",
          "what": "the floor at the far end by the water fountain",
          "at": "N",
          "use": "friends stand and watch"
        },
        {
          "id": "RESTROOM-FRONT",
          "what": "the floor in front of the girls' restroom door",
          "at": "RESTROOM-DOOR",
          "use": "people come and go"
        }
      ],
      "lights": [
        {
          "kind": "key",
          "source": "the large glass windows",
          "from": "west",
          "quality": "bright morning daylight falling across the floor in long bands, the locker wall opposite in softer light"
        },
        {
          "kind": "fill",
          "source": "the ceiling fluorescent panels",
          "from": "above",
          "quality": "even cool school light, darker toward the far corner"
        }
      ],
      "views": {
        "establishing": {
          "at": "MAIN-DOOR",
          "looks": "north"
        },
        "zone": "MID-HALL"
      }
    }
  },
  {
    "id": "LOC-GIRLS-RESTROOM",
    "name": "Girls' restroom",
    "intExt": "INT",
    "finish": "B",
    "inferred": [
      "four stalls, three sinks, wide mirror",
      "frosted window high on the far wall",
      "paper towel dispenser and bin"
    ],
    "facts": [
      {
        "scene": "EP01-S2",
        "quote": "A white-tiled girls' restroom, cold light, a dripping tap."
      },
      {
        "scene": "EP01-S2",
        "quote": "Clara sits curled up in the last stall"
      },
      {
        "scene": "EP01-S2",
        "quote": "Clara stands at the sink"
      }
    ],
    "core": "A school girls' restroom with white wall tiles, gray floor tiles with darker grout lines and a floor drain, a row of four stalls with pale gray doors, a long counter with three white sinks under a wide mirror with chrome taps (one tap dripping), a paper-towel dispenser and a trash bin, and a small frosted window set high.",
    "light": "cold white overhead fluorescent light with a single bar of morning sunlight from the high frosted window",
    "decor": "The paper-towel dispenser and the bin beside the sinks, a soap dispenser at each sink.",
    "use": {
      "by": "the girls of the school",
      "for": "a quick stop between classes",
      "before": "someone has just washed up and left",
      "traces": "crumpled paper towels heaped in the bin with one on the floor beside it, water beads on the counter around the middle sink, one stall door standing half open, the dripping tap"
    },
    "space": {
      "orientation": "compass",
      "size": { "width": 4, "depth": 8 },
      "shape": "a narrow rectangular room running north to south",
      "sides": {
        "north": "a white tiled wall with a small frosted window",
        "east": "the row of four gray stalls",
        "south": "the entrance door from the hallway",
        "west": "three white sinks under a wide mirror"
      },
      "openings": [
        {
          "id": "ENTRANCE-DOOR",
          "kind": "door",
          "what": "the entrance door from the hallway",
          "side": "south",
          "along": "middle",
          "leadsTo": "LOC-WESTBRIDGE-HIGH-HALLWAY",
          "basis": "inferred"
        },
        {
          "id": "HIGH-WINDOW",
          "kind": "window",
          "what": "the small frosted window set high",
          "side": "north",
          "along": "middle",
          "basis": "inferred"
        }
      ],
      "objects": [
        {
          "id": "STALL-ROW",
          "size": [1.5, 4], "height": 2.0,
          "what": "the row of stalls with pale gray doors",
          "at": "E",
          "against": "east",
          "fixed": true,
          "blocks": true,
          "basis": "script"
        },
        {
          "id": "LAST-STALL",
          "size": [1.5, 1.2], "height": 2.0,
          "what": "the last stall at the end of the row",
          "at": "NE",
          "against": "east",
          "faces": "west",
          "fixed": true,
          "blocks": true,
          "basis": "script"
        },
        {
          "id": "SINKS",
          "size": [0.6, 2.5],
          "what": "the sink counter under the wide mirror",
          "at": "W",
          "against": "west",
          "faces": "east",
          "fixed": true,
          "blocks": true,
          "basis": "script"
        },
        {
          "id": "TOWEL-BIN",
          "what": "the paper-towel dispenser and the bin",
          "at": "SW",
          "against": "west",
          "fixed": true,
          "blocks": true,
          "basis": "inferred"
        }
      ],
      "zones": [
        {
          "id": "SINK-FLOOR",
          "what": "the floor in front of the sinks and the mirror",
          "at": "C",
          "use": "stand at the mirror and wash"
        },
        {
          "id": "STALL-FLOOR",
          "what": "the floor before the last stall",
          "at": "N",
          "use": "come out of the stall"
        }
      ],
      "lights": [
        {
          "kind": "key",
          "source": "the ceiling fluorescent tubes",
          "from": "above",
          "quality": "cold white light, hard on faces from above"
        },
        {
          "kind": "practical",
          "source": "the small frosted window",
          "from": "HIGH-WINDOW",
          "quality": "one pale bar of morning sun lying across the floor tiles"
        }
      ],
      "views": {
        "establishing": {
          "at": "ENTRANCE-DOOR",
          "looks": "north"
        },
        "zone": "SINK-FLOOR"
      }
    }
  },
  {
    "id": "LOC-WESTBRIDGE-HIGH-FRONT-ENTRANCE",
    "name": "Westbridge High front entrance",
    "intExt": "EXT",
    "finish": "B",
    "inferred": [
      "stone pillars with an open iron gate",
      "curved drop-off lane",
      "brick-and-stone building with a projecting awning",
      "hedges, flagpole and lawn"
    ],
    "facts": [
      {
        "scene": "EP01-S4",
        "quote": "A luxury supercar pulls up in front of the Westbridge High gate."
      }
    ],
    "core": "The front of Westbridge High, a prestigious private school: a broad stone-paved forecourt worn smooth by years of feet, an open wrought-iron gate between two stone pillars at the curb, a brick-and-stone school building with tall windows and a wide entrance stair under a deep projecting awning on slim columns, trimmed hedges, a flagpole, a clipped lawn and a row of tall trees.",
    "light": "clear natural daylight, soft long shadows from the trees and the awning",
    "decor": "The trimmed hedges, the flagpole with its flag, the lawn and the school sign by the gate.",
    "use": {
      "by": "families dropping students off and the staff who keep the forecourt",
      "for": "the morning drop-off",
      "before": "the drop-off rush is ending",
      "traces": "the iron gate swung fully open and latched back, a traffic cone standing at the end of the drop-off lane, a few fallen leaves swept into a line along the curb"
    },
    "space": {
      "orientation": "compass",
      "size": { "width": 40, "depth": 25 },
      "shape": "a broad open forecourt between the street and the school building",
      "sides": {
        "north": "the school building and its entrance stair",
        "east": "a row of tall trees along the forecourt",
        "south": "the street and the open iron gate",
        "west": "a clipped lawn with the flagpole"
      },
      "openings": [
        {
          "id": "GATE",
          "kind": "gate",
          "what": "the open iron gate between two stone pillars",
          "side": "south",
          "along": "middle",
          "leadsTo": "the street",
          "basis": "script"
        },
        {
          "id": "SCHOOL-DOORS",
          "kind": "double door",
          "what": "the school doors at the top of the stair",
          "side": "north",
          "along": "middle",
          "basis": "inferred"
        }
      ],
      "objects": [
        {
          "id": "STAIR",
          "size": [10, 4],
          "what": "the wide entrance stair under the awning",
          "at": "N",
          "against": "north",
          "fixed": true,
          "blocks": false,
          "basis": "inferred"
        },
        {
          "id": "FLAGPOLE",
          "what": "the flagpole on the lawn",
          "at": "W",
          "fixed": true,
          "blocks": true,
          "basis": "inferred"
        },
        {
          "id": "CURB",
          "size": [20, 1],
          "what": "the curved drop-off curb inside the gate",
          "at": "S",
          "against": "south",
          "fixed": true,
          "blocks": false,
          "basis": "inferred"
        }
      ],
      "zones": [
        {
          "id": "DROP-OFF",
          "what": "the drop-off curb in front of the gate",
          "at": "CURB",
          "use": "cars stop, students get out"
        },
        {
          "id": "STEPS",
          "what": "the front steps of the school",
          "at": "STAIR",
          "use": "students wait and watch"
        }
      ],
      "lights": [
        {
          "kind": "key",
          "source": "the low morning sun",
          "from": "east",
          "quality": "clear daylight with long soft shadows of the trees across the paving"
        },
        {
          "kind": "fill",
          "source": "the open sky",
          "from": "above",
          "quality": "soft and even, the awning casting a deep shade over the stair"
        }
      ],
      "views": {
        "establishing": {
          "at": "GATE",
          "looks": "north"
        },
        "zone": "DROP-OFF"
      }
    }
  }
];

export const LOCATION_LAYOUT = {};
