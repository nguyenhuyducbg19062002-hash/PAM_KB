// LOCATIONS of LEAVE HER, each with its space plan (source/spatial-model.json is pinned; tools/space.mjs).
// Format: see the comments of production-template/tools/spec-locations.mjs and examples/selftest/tools/spec-locations.mjs.
// Under the spatial model LOCATION_LAYOUT and anchors are computed from `space`, so neither is written here.
//
// Compass convention of this film (one rule for all three places): the script's establishing description is taken as seen by a camera that stands at the
// SOUTH and looks NORTH. So the script's "back wall" = north, "right wall / right" = east, "left wall / left" = west, "centre" = the middle of the floor.
// Every later camera keeps these sides because they are data, not words.
// The curated props (envelope, cheque, note, ring, silver photo frame) and the place cards are scene items (staging), never part of these images.

export const L = (id, name, intExt, o) => ({ id, name, intExt, finish: 'B', inferred: [], ...o });

export const LOCATIONS = [
  L('LOC-ROWE-FARMHOUSE-KITCHEN', 'Rowe farmhouse kitchen', 'INT', {
    finish: 'A',
    facts: [
      { scene: 'EP01-S1', quote: 'An old farmhouse kitchen, the night before a wedding.' },
      { scene: 'EP01-S1', quote: 'Back wall: a window above a white sink, a small silver photo frame on the windowsill.' },
      { scene: 'EP01-S1', quote: 'Centre: a long oak table under a brass pendant lamp, a row of white place cards on it.' },
      { scene: 'EP01-S1', quote: 'Right wall: the wooden porch door.' },
      { scene: 'EP01-S1', quote: 'Left wall: a tall blue dresser of plates.' },
      { scene: 'EP01-S4', quote: 'The window above the sink is black, the photo frame still on the sill.' },
      { scene: 'EP01-S4', quote: 'Porch door right, blue dresser left.' },
    ],
    core: 'An old family farmhouse kitchen: wide worn pine floorboards, plastered walls painted a warm cream with exposed dark ceiling beams, a deep white ceramic farmhouse sink with an old brass tap under a single wood-framed window with a deep painted sill, a long solid oak table with ladder-back chairs under a brass pendant lamp, a tall painted blue plate dresser, a plain wooden porch door with an iron latch, and an old cream enamel range cooker set into a run of painted cupboards.',
    light: 'night: the window above the sink black; warm amber light from the brass pendant lamp pooled over the oak table and falling off into soft brown shadow toward the walls, a small warm lamp glowing on the dresser shelf',
    decor: 'Walls: rows of blue-and-white plates standing on the dresser shelves with cups hanging from hooks under them, a plain round wall clock with no numbers, a row of iron hooks by the porch door with a waxed farm jacket and a wool scarf. Surfaces: an earthenware jar of wooden spoons and a folded tea towel beside the sink, a potted herb on the inner sill, a stoneware fruit bowl of apples on the dresser counter, a dented copper kettle on the range. Floor: a faded red woven runner along the sink, a pair of muddy rubber boots on a mat by the porch door. Ceiling and light: dark wooden beams, the brass pendant lamp on a chain, a small amber lamp on the dresser. Textiles: a short checked curtain on a rod across the lower half of the window, a linen runner folded at one end of the table, flat cushions tied on the ladder-back chairs. Owner and region: a basket of eggs on the counter, a bundle of dried lavender hung upside down from a beam, a rack of old leather-bound farm ledgers on a dresser shelf.',
    use: {
      by: 'the farmer and his two grown daughters, the family of an old working farm',
      for: 'cooking, family meals and, tonight, preparing the wedding table',
      before: 'the evening washing-up is done and the family has been getting the wedding ready',
      traces: 'two clean plates still in the dish rack by the sink, a half-drunk mug of tea on the dresser counter, one ladder-back chair pulled out at an angle from the table, a small open box of ribbon and a pair of scissors at one end of the table, the kettle pushed to the cool side of the range',
    },
    inferred: [
      'room size about 6 m by 5 m and the run of cupboards with an old cream enamel range on the camera-side wall',
      'pine floorboards, cream plaster walls, dark ceiling beams, ladder-back chairs',
      'the hooks with a farm jacket, the rubber boots by the door, the wall clock with no numbers, the ledgers, eggs, lavender',
      'the small amber lamp on the dresser as a second warm practical (the script names only the pendant lamp)',
      'finish A (an old, lived-in farmhouse); the script only says "old farmhouse kitchen"',
      'the table runs across the room, its long sides facing the window wall and the camera-side wall, so its two ends point at the dresser and the porch door',
    ],
    space: {
      orientation: 'compass',
      size: { width: 6, depth: 5 },
      shape: 'a nearly square farmhouse kitchen under low dark beams',
      sides: {
        north: 'the window wall above the white sink',
        east: 'the cream wall with the wooden porch door',
        south: 'painted cupboards around an old cream enamel range',
        west: 'the wall with the tall blue plate dresser',
      },
      openings: [
        { id: 'PORCH-DOOR', kind: 'door', what: 'the wooden porch door with an iron latch', side: 'east', along: 'middle', leadsTo: 'LOC-ROWE-FARMHOUSE-PORCH', state: 'closed', basis: 'script' },
        { id: 'WINDOW', kind: 'window', what: 'the window above the sink with its deep sill', side: 'north', along: 'middle', state: 'closed', basis: 'script' },
      ],
      objects: [
        { id: 'SINK', what: 'the white ceramic farmhouse sink under the window', at: 'N', against: 'north', faces: 'south', size: [1.2, 0.6], height: 0.9, fixed: true, blocks: true, basis: 'script' },
        { id: 'OAK-TABLE', what: 'the long oak table with ladder-back chairs', at: 'C', size: [2.4, 1.0], height: 0.76, fixed: true, blocks: true, basis: 'script' },
        { id: 'PENDANT-LAMP', what: 'the brass pendant lamp hanging over the table', at: 'C', size: [0.4, 0.4], fixed: true, blocks: false, basis: 'script' },
        { id: 'DRESSER', what: 'the tall blue plate dresser', at: 'W', against: 'west', faces: 'east', size: [0.45, 1.6], height: 2.1, fixed: true, blocks: true, basis: 'script' },
        { id: 'RANGE', what: 'the old cream enamel range cooker', at: 'SE', against: 'south', faces: 'north', size: [1.0, 0.65], height: 0.9, fixed: true, blocks: true, basis: 'inferred' },
      ],
      zones: [
        { id: 'TABLE-DRESSER-END', what: 'the floor at the end of the table by the dresser', at: [1.35, 2.5], use: 'stand and lay out the place cards' },
        { id: 'TABLE-FAR-SIDE', what: 'the chair and floor on the window side of the table', at: [3.0, 3.35], use: 'sit at the table' },
        { id: 'TABLE-DOOR-END', what: 'the floor at the end of the table by the porch door', at: [4.85, 2.5], use: 'stand and face across the table' },
        { id: 'SINK-FLOOR', what: 'the floor in front of the sink under the window', at: [3.0, 4.15], use: 'stand and watch' },
        { id: 'DOOR-FLOOR', what: 'the floor just inside the porch door', at: 'PORCH-DOOR', use: 'come in and go out' },
      ],
      lights: [
        { kind: 'key', source: 'the brass pendant lamp over the table', from: 'above', quality: 'warm amber tungsten light pooled on the oak table and on faces leaning over it, falling off quickly toward the walls' },
        { kind: 'practical', source: 'the small amber lamp on the dresser shelf', from: 'DRESSER', quality: 'a low warm glow on the blue plates and the floor beside the dresser' },
        { kind: 'fill', source: 'the black night window', from: 'WINDOW', quality: 'almost nothing: a faint cool blue edge on the sink and the sill, the glass reflecting the lamp' },
      ],
      views: { establishing: { at: 'S', looks: 'north' }, zone: 'TABLE-FAR-SIDE' },
    },
  }),

  L('LOC-JONAH-S-WORKSHOP', 'Jonah\'s workshop', 'INT', {
    finish: 'A',
    facts: [
      { scene: 'EP01-S2', quote: 'A converted barn workshop.' },
      { scene: 'EP01-S2', quote: 'Left wall: tall wooden double barn doors.' },
      { scene: 'EP01-S2', quote: 'Centre: a heavy workbench under a hanging lamp, one drawer in its front.' },
      { scene: 'EP01-S2', quote: 'Right: a half-finished wooden rocking chair on a pale dust sheet.' },
      { scene: 'EP01-S2', quote: 'Back wall: a pegboard of brushes and clamps.' },
      { scene: 'EP01-S6', quote: 'The same workshop at dawn, grey light at the barn doors on the left.' },
      { scene: 'EP01-S6', quote: 'The rocking chair stands on the right.' },
    ],
    core: 'A converted timber barn turned into a furniture maker\'s workshop: rough vertical plank walls, a packed earth-and-board floor swept around a heavy old workbench of thick scarred hardwood with one drawer in its front and a vice at one end, a tall pair of wooden barn doors on iron strap hinges, a pegboard wall of brushes and clamps, a half-finished wooden rocking chair standing on a pale canvas dust sheet, a single enamel-shaded lamp hanging on a long flex over the bench, and high open rafters.',
    light: 'night: one warm pool of tungsten light from the hanging lamp over the workbench, the rafters and corners in deep brown shadow, thin black gaps around the shut barn doors',
    decor: 'Walls: the pegboard of brushes, bar clamps and hand saws hung by size, a shelf of glass jars of screws and a row of hand planes, offcuts of pale oak leaning in a corner rack, a broom on a nail. Surfaces: chisels laid in a canvas roll on the bench, a wooden mallet and a block plane, a tin of wax and folded rags on a low shelf under the bench. Floor: a dusting of pale shavings around the bench legs, a low wooden stool, a stack of rough planks along the plank wall. Ceiling and light: open rafters with a coil of rope over one beam, the enamel-shaded lamp hanging on its flex. Textiles: the pale canvas dust sheet under the rocking chair, a canvas apron hook by the doors. Owner: a few finished chair spindles standing in a bucket, a pencil behind a clamp, a mug of cold coffee on the low shelf.',
    use: {
      by: 'a furniture carpenter who works alone and late',
      for: 'building furniture by hand, tonight the rocking chair',
      before: 'he has been sanding the curved arm of the rocking chair for hours',
      traces: 'a sanding block and a few sheets of fine sandpaper on the dust sheet beside the chair, fine pale dust along one curved arm, the bench cleared in the middle with tools pushed to its ends, curls of shavings under the vice',
    },
    inferred: [
      'room size about 9 m by 7 m, rough plank walls, high open rafters, packed earth-and-board floor',
      'the barn doors lead out to the farmyard (not named in the script)',
      'the drawer is in the side of the bench that faces the camera of the establishing shot',
      'the vice, chisel roll, jars of screws, planks, spindles, the low stool (the stool is used in EP01-S6)',
      'finish A (a working barn)',
      'one light state for the image: night (EP01-S2); EP01-S6 at dawn says its own grey light at the barn doors in its design block',
    ],
    space: {
      orientation: 'compass',
      size: { width: 9, depth: 7 },
      shape: 'a long timber barn with plank walls and high open rafters',
      sides: {
        north: 'the plank wall with a pegboard of brushes and clamps',
        east: 'a plank wall with small high windows above stacked timber',
        south: 'a plank wall with shelves of jars and hand planes',
        west: 'the tall wooden double barn doors on iron hinges',
      },
      openings: [
        { id: 'HIGH-WINDOWS', kind: 'window', what: 'the row of small square windows high under the rafters', side: 'east', along: 'middle', state: 'closed', basis: 'inferred' },
        { id: 'BARN-DOORS', kind: 'double door', what: 'the tall wooden double barn doors', side: 'west', along: 'middle', leadsTo: 'the farmyard', state: 'closed', basis: 'script' },
      ],
      objects: [
        { id: 'WORKBENCH', what: 'the heavy hardwood workbench with one front drawer', at: 'C', faces: 'south', size: [2.4, 0.9], height: 0.9, fixed: true, blocks: true, basis: 'script' },
        { id: 'BENCH-LAMP', what: 'the enamel-shaded lamp hanging over the workbench', at: 'C', size: [0.4, 0.4], fixed: true, blocks: false, basis: 'script' },
        { id: 'ROCKING-CHAIR', what: 'the half-finished wooden rocking chair', at: [7.2, 3.5], faces: 'west', size: [0.7, 1.0], height: 1.1, fixed: true, blocks: true, basis: 'script' },
        { id: 'DUST-SHEET', what: 'the pale canvas dust sheet on the floor', at: [7.2, 3.5], size: [2.4, 2.4], fixed: true, blocks: false, basis: 'script' },
        { id: 'PEGBOARD', what: 'the pegboard of brushes and clamps', at: 'N', against: 'north', size: [4.0, 0.1], height: 2.2, fixed: true, blocks: false, basis: 'script' },
        { id: 'TIMBER-STACK', what: 'the stack of rough planks', at: 'NE', against: 'east', size: [0.6, 2.0], height: 1.0, fixed: true, blocks: true, basis: 'inferred' },
      ],
      zones: [
        { id: 'BENCH-FRONT', what: 'the floor in front of the workbench drawer', at: [4.5, 2.5], use: 'stand at the bench and face each other across its end' },
        { id: 'BENCH-STOOL', what: 'the stool at the workbench', at: [4.5, 2.6], use: 'sit at the bench' },
        { id: 'CHAIR-SIDE', what: 'the dust sheet beside the rocking chair', at: [6.6, 3.0], use: 'kneel and sand the chair' },
        { id: 'DOORWAY', what: 'the floor inside the barn doors', at: 'BARN-DOORS', use: 'come in and stand in the doorway' },
      ],
      lights: [
        { kind: 'key', source: 'the enamel-shaded lamp over the workbench', from: 'above', quality: 'warm tungsten light in one hard pool on the bench, faces lit from above, falling off fast into brown shadow' },
        { kind: 'fill', source: 'the gaps around the barn doors', from: 'BARN-DOORS', quality: 'a thin cold edge of dark blue night, barely there' },
      ],
      views: { establishing: { at: 'S', looks: 'north' }, zone: 'BENCH-FRONT' },
    },
  }),

  L('LOC-ROWE-FARMHOUSE-PORCH', 'Rowe farmhouse porch', 'EXT', {
    finish: 'A',
    facts: [
      { scene: 'EP01-S3', quote: 'The covered front porch, boards wet after the rain.' },
      { scene: 'EP01-S3', quote: 'Centre: three wooden steps up from the yard.' },
      { scene: 'EP01-S3', quote: 'Right: the door into the kitchen, a glowing lantern beside it.' },
      { scene: 'EP01-S3', quote: 'Left: an old wooden swing on two chains.' },
      { scene: 'EP01-S5', quote: 'The porch again, with the steps centre, the lantern-lit door right and the swing left.' },
    ],
    core: 'The covered front porch of an old white clapboard farmhouse: grey-painted floorboards, a wooden porch roof on square white posts, a plain wooden railing, three wide wooden steps going down to the yard, a wooden house door with a small square glass pane and an iron lantern on the wall beside it, and an old slatted wooden porch swing hanging on two chains from the roof beam.',
    light: 'night: the iron lantern beside the door glowing warm amber on the boards and the door, the yard beyond the steps falling into blue-black darkness under a cloudy night sky',
    decor: 'Walls: white clapboard house front with a curtained window glowing faintly, the iron lantern by the door, a boot scraper fixed by the door. Floor: grey-painted boards, a coir doormat before the door, a pair of potted geraniums at the top of the steps, a tin watering can by a post. Roof and light: white beadboard ceiling, the lantern on the wall. Textiles: a faded patchwork cushion on the swing and a folded wool blanket over its arm. Through the open front: the dark farmyard, a picket gate and the black shapes of a barn roof and trees against the sky.',
    use: {
      by: 'the family of the farm',
      for: 'coming and going, and sitting out on the swing in the evening',
      before: 'the family has gone in for the night and left the lantern lit',
      traces: 'the swing cushion pressed flat on one side, a mud-scraped boot print on the doormat, the blanket slipped half off the swing arm, a pair of gardening gloves left on the top rail',
    },
    inferred: [
      'porch about 8 m long and 3 m deep, with a strip of the front yard (about 4 m) inside the plan so cameras can stand in the yard; white clapboard farmhouse, square white posts, beadboard ceiling, grey-painted boards',
      'the railing runs along the open front of the porch on both sides of the steps; the rain barrel and the lilac bush at the porch ends',
      'the kitchen door is set in the house front at the far end from the swing; the steps come up through the open front edge',
      'the geraniums, watering can, boot scraper, cushion, blanket, picket gate, barn shape in the dark',
      'finish A (an old farmhouse)',
      'the wet boards after the rain (EP01-S3) are a scene state, not part of the image',
    ],
    space: {
      orientation: 'compass',
      size: { width: 8, depth: 7 },
      shape: 'a long covered porch along the house front, with the open yard before it',
      sides: {
        north: 'the white clapboard house front',
        east: 'a rain barrel beyond the end of the porch',
        south: 'the dark farmyard and a picket gate',
        west: 'a lilac bush beyond the end of the porch',
      },
      openings: [
        { id: 'YARD-PATH', kind: 'path', what: 'the path across the dark yard', side: 'south', along: 'middle', leadsTo: 'the farmyard', basis: 'inferred' },
        { id: 'KITCHEN-DOOR', kind: 'door', what: 'the wooden door into the kitchen', side: 'north', along: 'east', leadsTo: 'LOC-ROWE-FARMHOUSE-KITCHEN', state: 'closed', basis: 'script' },
      ],
      objects: [
        { id: 'PORCH-DECK', what: 'the covered porch of grey-painted boards', at: [4.0, 5.5], size: [8.0, 3.0], height: 0.5, fixed: true, blocks: false, basis: 'script' },
        { id: 'STEPS', what: 'the three wooden steps up to the porch', at: [4.0, 3.7], size: [1.5, 0.7], fixed: true, blocks: false, basis: 'script' },
        { id: 'RAIL-WEST', what: 'the porch railing beside the swing', at: [1.6, 4.05], size: [3.2, 0.1], height: 0.9, fixed: true, blocks: true, basis: 'inferred' },
        { id: 'RAIL-EAST', what: 'the porch railing beside the door', at: [6.4, 4.05], size: [3.2, 0.1], height: 0.9, fixed: true, blocks: true, basis: 'inferred' },
        { id: 'SWING', what: 'the old wooden porch swing on two chains', at: [1.4, 5.6], faces: 'south', size: [1.5, 0.6], height: 0.9, fixed: true, blocks: true, basis: 'script' },
        { id: 'LANTERN', what: 'the glowing iron lantern on the wall', at: [7.4, 6.95], size: [0.3, 0.1], fixed: true, blocks: false, basis: 'script' },
      ],
      zones: [
        { id: 'SWING-SEAT', what: 'the seat of the swing', at: 'SWING', use: 'sit side by side' },
        { id: 'TOP-OF-STEPS', what: 'the boards at the top of the steps', at: [4.0, 4.5], use: 'come up from the yard and go down' },
        { id: 'DOOR-FRONT', what: 'the boards in front of the kitchen door', at: 'KITCHEN-DOOR', use: 'stand at the door and go in' },
        { id: 'YARD', what: 'the wet grass of the yard below the steps', at: [4.0, 2.4], use: 'walk up to the steps and run off into the dark' },
      ],
      lights: [
        { kind: 'practical', source: 'the iron lantern beside the door', from: 'LANTERN', quality: 'warm amber glow on the boards and the door, fading toward the swing' },
        { kind: 'fill', source: 'the cloudy night sky over the yard', from: 'south', quality: 'faint cold blue-grey, just enough to read faces and the swing chains' },
      ],
      views: { establishing: { at: 'S', looks: 'north' }, zone: 'SWING-SEAT' },
    },
  }),
];

export const LOCATION_LAYOUT = {};
