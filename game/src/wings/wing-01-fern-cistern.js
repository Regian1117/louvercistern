export function getFernCisternCourts() {
  // Survey coordinates use a 1000 by 600 floor, with north at y = 0.
  // Walls and surfaces use [left, top, width, height]. Points use [x, y].
  // Patrols cycle in order. The third waypoint coordinate is dwell in seconds.
  const courts = [
    {
      number: 1,
      roomTitle: "Fiddlehead Landing",
      description: "A short brick screen shelters the first crank. Young ferns curl over a shallow collecting tank beneath the north arcade.",
      parSeconds: 85,
      recommendedShift: "DUSK",
      walls: [[220, 140, 30, 180], [630, 360, 170, 30]],
      pillars: [[370, 210], [550, 410]],
      waterBasin: [430, 160, 150, 110],
      gravel: [300, 360, 160, 80],
      brassCrank: [160, 230],
      orchidSeal: [860, 150],
      relicChalices: [[340, 140], [730, 470]],
      bellWire: [[650, 240], [650, 360]],
      guards: [
        [[290, 320, 2], [780, 320, 3], [780, 100, 1], [290, 100, 2]]
      ],
      contracts: [
        ["Closed Frond", "alarms", 100],
        ["Soft Landing", "gravelSteps", 125],
        ["First Pressing", "par", 150]
      ]
    },
    {
      number: 2,
      roomTitle: "Copper Drip",
      description: "A copper gutter runs down the west buttress into a square pool. A break in the southern parapet exposes the lower cup.",
      parSeconds: 78,
      recommendedShift: "NOON",
      walls: [[310, 170, 180, 32], [510, 350, 32, 170]],
      pillars: [[220, 320], [700, 240], [700, 410]],
      waterBasin: [310, 250, 150, 150],
      gravel: [580, 280, 210, 65],
      brassCrank: [410, 460],
      orchidSeal: [820, 420],
      relicChalices: [[240, 120], [610, 490]],
      bellWire: [[542, 440], [670, 440]],
      guards: [
        [[150, 90, 1], [830, 90, 2], [830, 310, 2], [830, 90, 0]]
      ],
      contracts: [
        ["Dry Copper", "splashes", 135],
        ["Gutter Runner", "par", 155],
        ["Both Measures", "relics", 170]
      ]
    },
    {
      number: 3,
      roomTitle: "Hart's Tongue Gallery",
      description: "Two limewashed ribs frame a long strip of black water. The watch walks the far bank past an open niche in the east wall.",
      parSeconds: 81,
      recommendedShift: "NIGHT",
      walls: [[210, 140, 32, 270], [740, 180, 32, 240]],
      pillars: [[320, 170], [650, 410]],
      waterBasin: [340, 240, 310, 90],
      gravel: [380, 380, 160, 90],
      brassCrank: [310, 430],
      orchidSeal: [880, 260],
      relicChalices: [[510, 150], [690, 500]],
      bellWire: [[740, 420], [740, 540]],
      guards: [
        [[280, 90, 3], [690, 90, 1], [690, 360, 2], [280, 360, 1]]
      ],
      contracts: [
        ["Still Tongue", "bells", 155],
        ["Gallery Ghost", "detections", 200],
        ["Black Mirror", "splashes", 120]
      ]
    },
    {
      number: 4,
      roomTitle: "Sporangium Steps",
      description: "Broad steps descend between offset sandstone fins. A spore drying rack casts a narrow shadow along the western gravel bed.",
      parSeconds: 76,
      recommendedShift: "DUSK",
      walls: [[280, 130, 220, 32], [470, 410, 230, 32]],
      pillars: [[200, 250], [420, 340], [780, 360]],
      waterBasin: [540, 200, 170, 130],
      gravel: [260, 240, 95, 180],
      brassCrank: [370, 210],
      orchidSeal: [810, 110],
      relicChalices: [[230, 480], [610, 370]],
      bellWire: [[500, 162], [500, 290]],
      guards: [
        [[120, 370, 2], [360, 370, 1], [360, 510, 3], [120, 510, 1]],
        [[860, 110, 2], [860, 470, 2]]
      ],
      contracts: [
        ["Unbroken Sleep", "alarms", 165],
        ["Dustless Hem", "gravelSteps", 180],
        ["Two Spores", "relics", 195]
      ]
    },
    {
      number: 5,
      roomTitle: "The Split Font",
      description: "A central pier divides the approach to a baptismal font. The northern branch ends in a low service hatch behind the crank.",
      parSeconds: 74,
      recommendedShift: "NOON",
      walls: [[470, 190, 60, 220], [660, 140, 150, 35]],
      pillars: [[310, 200], [310, 410], [760, 400]],
      waterBasin: [610, 240, 200, 95],
      gravel: [160, 280, 250, 60],
      brassCrank: [570, 100],
      orchidSeal: [910, 360],
      relicChalices: [[380, 310], [650, 470]],
      bellWire: [[530, 390], [680, 390]],
      guards: [
        [[120, 120, 1], [400, 120, 2], [400, 470, 2], [120, 470, 1]],
        [[580, 500, 1], [890, 500, 3]]
      ],
      contracts: [
        ["Clean Baptism", "splashes", 155],
        ["Divided Watch", "detections", 215],
        ["Hatch Sprint", "par", 190]
      ]
    },
    {
      number: 6,
      roomTitle: "Maidenhair Weir",
      description: "Black stems spill from a high western weir. The overflow passes under the middle walkway and resurfaces beside the east colonnade.",
      parSeconds: 82,
      recommendedShift: "NIGHT",
      walls: [[180, 190, 220, 28], [610, 290, 30, 210]],
      pillars: [[480, 160], [480, 430], [790, 280]],
      waterBasin: [190, 300, 190, 130],
      gravel: [680, 370, 150, 85],
      brassCrank: [140, 390],
      orchidSeal: [850, 180],
      relicChalices: [[330, 110], [560, 470]],
      bellWire: [[640, 340], [790, 340]],
      guards: [
        [[110, 260, 3], [560, 260, 1], [560, 90, 1], [110, 90, 2]],
        [[710, 100, 1], [710, 510, 3]]
      ],
      contracts: [
        ["Fine Thread", "bells", 180],
        ["Weir Keeper", "relics", 220],
        ["Black Stem", "alarms", 190]
      ]
    },
    {
      number: 7,
      roomTitle: "The Potting Bench",
      description: "A brick bench stretches across the southern aisle. Ranks of terracotta pots shelter the crank from the watch at the head of the tank.",
      parSeconds: 73,
      recommendedShift: "DUSK",
      walls: [[240, 400, 350, 40], [690, 100, 35, 200]],
      pillars: [[220, 210], [400, 310], [810, 420]],
      waterBasin: [330, 110, 230, 120],
      gravel: [470, 270, 170, 95],
      brassCrank: [490, 500],
      orchidSeal: [880, 140],
      relicChalices: [[150, 160], [760, 360]],
      bellWire: [[590, 420], [730, 420]],
      guards: [
        [[140, 355, 2], [640, 355, 2], [640, 65, 1], [140, 65, 1]],
        [[890, 460, 3], [890, 220, 1]]
      ],
      contracts: [
        ["Clay Soles", "gravelSteps", 205],
        ["Early Harvest", "par", 210],
        ["Empty Shelf", "relics", 230]
      ]
    },
    {
      number: 8,
      roomTitle: "Bracken Mill",
      description: "A disused mill race hugs the southern foundations. Two narrow masonry cheeks hold the axle above a strip of pale crushed shell.",
      parSeconds: 80,
      recommendedShift: "NOON",
      walls: [[340, 160, 30, 190], [620, 160, 30, 190]],
      pillars: [[220, 370], [500, 200], [790, 190]],
      waterBasin: [310, 410, 400, 95],
      gravel: [420, 270, 145, 90],
      brassCrank: [500, 310],
      orchidSeal: [850, 440],
      relicChalices: [[200, 110], [730, 260]],
      bellWire: [[370, 165], [470, 165]],
      guards: [
        [[270, 100, 2], [730, 100, 2], [730, 380, 1], [270, 380, 1]],
        [[155, 450, 1], [155, 180, 2]]
      ],
      contracts: [
        ["Idle Wheel", "alarms", 205],
        ["Sound Race", "bells", 175],
        ["Shell Walker", "gravelSteps", 220]
      ]
    },
    {
      number: 9,
      roomTitle: "Staghorn Loggia",
      description: "Mounted ferns spread above the loggia like antlers. A tall partition leaves a bright northern opening and a longer route below the pool.",
      parSeconds: 77,
      recommendedShift: "NIGHT",
      walls: [[390, 120, 38, 300], [600, 180, 210, 30]],
      pillars: [[210, 180], [300, 390], [680, 400]],
      waterBasin: [490, 275, 130, 195],
      gravel: [730, 270, 100, 180],
      brassCrank: [250, 290],
      orchidSeal: [900, 110],
      relicChalices: [[540, 130], [790, 480]],
      bellWire: [[410, 420], [410, 530]],
      guards: [
        [[140, 240, 1], [335, 240, 2], [335, 500, 1], [140, 500, 2]],
        [[465, 80, 2], [870, 80, 1], [870, 240, 2], [465, 240, 1]]
      ],
      contracts: [
        ["Unseen Antlers", "detections", 250],
        ["High Passage", "splashes", 180],
        ["Loggia Express", "par", 215]
      ]
    },
    {
      number: 10,
      roomTitle: "Glasshouse Drain",
      description: "Roof panes drain into a narrow trench along the east aisle. Two staggered plinths force the west patrol to turn on bare stone.",
      parSeconds: 71,
      recommendedShift: "DUSK",
      walls: [[180, 190, 200, 40], [360, 350, 220, 40]],
      pillars: [[230, 380], [510, 190], [830, 300]],
      waterBasin: [660, 130, 95, 310],
      gravel: [420, 250, 175, 70],
      brassCrank: [580, 140],
      orchidSeal: [850, 470],
      relicChalices: [[290, 290], [470, 480]],
      bellWire: [[580, 370], [660, 370]],
      guards: [
        [[130, 280, 1], [615, 280, 1], [615, 80, 2], [130, 80, 2]],
        [[300, 525, 2], [890, 525, 1]]
      ],
      contracts: [
        ["Polished Pane", "alarms", 220],
        ["Dry Trench", "splashes", 190],
        ["Clear Span", "bells", 185]
      ]
    },
    {
      number: 11,
      roomTitle: "The Root Archive",
      description: "Slate dividers separate the seed ledgers from their soaking trays. A low shelf at the back carries the second ceremonial vessel.",
      parSeconds: 79,
      recommendedShift: "NOON",
      walls: [[270, 100, 30, 240], [530, 250, 30, 230], [710, 150, 120, 30]],
      pillars: [[175, 320], [440, 380], [740, 390]],
      waterBasin: [355, 145, 140, 145],
      gravel: [615, 235, 175, 85],
      brassCrank: [390, 460],
      orchidSeal: [880, 250],
      relicChalices: [[180, 160], [805, 465]],
      bellWire: [[560, 440], [690, 440]],
      guards: [
        [[115, 400, 1], [365, 400, 1], [365, 520, 2], [115, 520, 2]],
        [[615, 80, 2], [615, 510, 1], [900, 510, 1], [900, 80, 2]]
      ],
      contracts: [
        ["Sealed Ledger", "detections", 260],
        ["Full Inventory", "relics", 255],
        ["Loose Leaves", "gravelSteps", 200]
      ]
    },
    {
      number: 12,
      roomTitle: "The Green Overflow",
      description: "Three spillway walls bracket the final fern tank. Beyond the eastern break a flight of green glazed steps leads down to the cloister.",
      parSeconds: 70,
      recommendedShift: "NIGHT",
      walls: [[200, 140, 200, 32], [450, 350, 30, 165], [660, 220, 30, 205]],
      pillars: [[250, 345], [535, 140], [790, 330], [365, 465]],
      waterBasin: [350, 220, 240, 90],
      gravel: [730, 390, 155, 75],
      brassCrank: [560, 430],
      orchidSeal: [875, 125],
      relicChalices: [[145, 230], [765, 180]],
      bellWire: [[480, 385], [660, 385]],
      guards: [
        [[120, 300, 1], [300, 300, 2], [300, 510, 1], [120, 510, 1]],
        [[315, 75, 2], [825, 75, 1]],
        [[730, 270, 1], [900, 270, 2], [900, 510, 1], [730, 510, 2]]
      ],
      contracts: [
        ["Fern Phantom", "detections", 295],
        ["Last Drop", "par", 250],
        ["Cloister Tithe", "relics", 275]
      ]
    }
  ]

  return courts.map(court => ({
    ...court,
    wing: "Fern Cistern",
    pillarSides: 8,
    pillarRadius: 19,
    gravelGain: 1.45,
    contracts: court.contracts.map(([name, objective, bonus]) => ({ name, objective, bonus }))
  }))
}
