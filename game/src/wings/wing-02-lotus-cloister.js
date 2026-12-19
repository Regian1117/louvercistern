export function getLotusCloisterCourts() {
  // The channel spans the nave from west to east. Bridge decks are submerged
  // a few centimetres. Each bank patrol looks across the channel at its stops.
  const courts = [
    {
      number: 13,
      roomTitle: "Blue Lotus Walk",
      description: "A single drowned limestone causeway crosses the blue lotus beds. Two opposing arcades leave the middle of the deck in full view.",
      parSeconds: 84,
      recommendedShift: "DUSK",
      walls: [[180, 110, 200, 32], [630, 450, 180, 30]],
      pillars: [[430, 125], [570, 475]],
      waterBasin: [120, 210, 760, 180],
      sunkenBridges: [[450, 210, 90, 180]],
      gravel: [210, 440, 170, 80],
      brassCrank: [340, 475],
      orchidSeal: [830, 105],
      relicChalices: [[140, 165], [740, 525]],
      bellWire: [[450, 320], [540, 320]],
      guards: [
        [[170, 175, 1], [490, 175, 3], [780, 175, 2]],
        [[800, 420, 1], [510, 420, 3], [240, 420, 1]]
      ],
      contracts: [
        ["Floating Petal", "bells", 200],
        ["Arcade Shadow", "detections", 275],
        ["Blue Offering", "relics", 230]
      ]
    },
    {
      number: 14,
      roomTitle: "Twinned Reflections",
      description: "Two slate spans mirror one another across a deep central reach. The southern bank bends around a pair of broken prayer screens.",
      parSeconds: 79,
      recommendedShift: "NIGHT",
      walls: [[310, 445, 140, 30], [540, 480, 130, 32]],
      pillars: [[360, 100], [650, 100], [810, 470]],
      waterBasin: [150, 190, 700, 190],
      sunkenBridges: [[235, 190, 75, 190], [685, 190, 80, 190]],
      gravel: [440, 80, 140, 65],
      brassCrank: [175, 105],
      orchidSeal: [895, 460],
      relicChalices: [[455, 520], [790, 120]],
      bellWire: [[685, 250], [765, 250]],
      guards: [
        [[110, 155, 2], [275, 155, 2], [810, 155, 1]],
        [[890, 410, 2], [260, 410, 2], [130, 410, 1]]
      ],
      contracts: [
        ["Paired Gifts", "relics", 260],
        ["Unlit Screens", "alarms", 210],
        ["Mirror Race", "par", 240]
      ]
    },
    {
      number: 15,
      roomTitle: "The Reed Chapel",
      description: "A reed roof shades the western crossing. Narrow clerestory windows send shafts of light down the open return along the northern quay.",
      parSeconds: 75,
      recommendedShift: "NOON",
      walls: [[370, 90, 235, 30], [230, 465, 280, 34]],
      pillars: [[205, 125], [730, 470], [820, 120]],
      waterBasin: [100, 200, 790, 200],
      sunkenBridges: [[155, 200, 100, 200]],
      gravel: [590, 465, 90, 80],
      brassCrank: [635, 505],
      orchidSeal: [725, 95],
      relicChalices: [[310, 125], [845, 485]],
      bellWire: [[255, 200], [355, 200]],
      guards: [
        [[650, 160, 1], [210, 160, 4], [90, 160, 1]],
        [[120, 430, 1], [225, 430, 3], [675, 430, 2]]
      ],
      contracts: [
        ["Reed Whistle", "bells", 195],
        ["Quay Courier", "par", 250],
        ["Covered Passage", "detections", 290]
      ]
    },
    {
      number: 16,
      roomTitle: "Porcelain Ferry",
      description: "White tiles outline an old ferry landing. A broad bridge fills its eastern slip and a much narrower plank path serves the west stairs.",
      parSeconds: 87,
      recommendedShift: "DUSK",
      walls: [[190, 85, 145, 32], [430, 455, 210, 40], [790, 95, 90, 34]],
      pillars: [[510, 120], [260, 480]],
      waterBasin: [130, 205, 740, 175],
      sunkenBridges: [[350, 205, 55, 175], [665, 205, 130, 175]],
      gravel: [680, 445, 195, 75],
      brassCrank: [395, 105],
      orchidSeal: [910, 420],
      relicChalices: [[145, 465], [690, 130]],
      bellWire: [[350, 300], [405, 300]],
      guards: [
        [[155, 165, 2], [730, 165, 3], [900, 165, 1]],
        [[860, 415, 1], [720, 415, 3], [320, 415, 2]],
        [[95, 120, 2], [95, 500, 2]]
      ],
      contracts: [
        ["Ferry Toll", "relics", 280],
        ["White Wake", "splashes", 245],
        ["Porcelain Feet", "gravelSteps", 220]
      ]
    },
    {
      number: 17,
      roomTitle: "The Pilgrim's Elbow",
      description: "A bent approach wraps around the southern guest house. The crossing begins behind its last pillar and ends below a shallow votive shelf.",
      parSeconds: 80,
      recommendedShift: "NIGHT",
      walls: [[260, 450, 250, 35], [260, 480, 35, 70], [610, 90, 195, 30]],
      pillars: [[555, 480], [320, 115], [865, 455]],
      waterBasin: [110, 180, 770, 200],
      sunkenBridges: [[570, 180, 85, 200]],
      gravel: [350, 500, 160, 60],
      brassCrank: [425, 535],
      orchidSeal: [870, 95],
      relicChalices: [[155, 110], [755, 490]],
      bellWire: [[570, 345], [655, 345]],
      guards: [
        [[235, 150, 2], [600, 150, 2], [875, 150, 1]],
        [[830, 415, 2], [625, 415, 3], [165, 415, 1]]
      ],
      contracts: [
        ["Pilgrim's Vow", "alarms", 255],
        ["Last Guest", "par", 270],
        ["Quiet Elbow", "bells", 215]
      ]
    },
    {
      number: 18,
      roomTitle: "Red Wax Jetty",
      description: "Wax from the shrine candles marks the lip of a red brick jetty. Three submerged runs of masonry fan out along the waterline.",
      parSeconds: 83,
      recommendedShift: "NOON",
      walls: [[175, 455, 170, 36], [445, 100, 140, 32], [670, 470, 180, 30]],
      pillars: [[240, 130], [465, 475], [765, 125]],
      waterBasin: [125, 215, 740, 175],
      sunkenBridges: [[195, 215, 70, 175], [430, 215, 90, 175], [740, 215, 65, 175]],
      gravel: [305, 75, 95, 70],
      brassCrank: [615, 505],
      orchidSeal: [905, 145],
      relicChalices: [[290, 530], [675, 110]],
      bellWire: [[430, 285], [520, 285]],
      guards: [
        [[125, 175, 1], [475, 175, 3], [690, 175, 1]],
        [[720, 420, 1], [460, 420, 3], [135, 420, 2]],
        [[790, 420, 2], [790, 175, 2]]
      ],
      contracts: [
        ["Unmelted Wax", "detections", 310],
        ["Red Brick Run", "par", 280],
        ["Candle Tax", "relics", 290]
      ]
    },
    {
      number: 19,
      roomTitle: "The Moon Gate",
      description: "A circular gate opens onto the east end of a long flooded nave. A pair of freestanding piers marks the axis of the distant shrine.",
      parSeconds: 76,
      recommendedShift: "NIGHT",
      walls: [[340, 460, 310, 32], [200, 75, 265, 35]],
      pillars: [[690, 115], [690, 475], [170, 490]],
      waterBasin: [145, 190, 740, 215],
      sunkenBridges: [[720, 190, 95, 215]],
      gravel: [755, 455, 115, 85],
      brassCrank: [540, 100],
      orchidSeal: [905, 490],
      relicChalices: [[250, 145], [425, 530]],
      bellWire: [[720, 205], [815, 205]],
      guards: [
        [[460, 150, 1], [770, 150, 3], [905, 150, 2]],
        [[895, 435, 1], [765, 435, 4], [245, 435, 1]]
      ],
      contracts: [
        ["New Moon", "detections", 315],
        ["Silent Orbit", "gravelSteps", 245],
        ["Eclipse", "par", 285]
      ]
    },
    {
      number: 20,
      roomTitle: "Bellflower Strand",
      description: "Violet flowers grow from joints between the paving slabs. A stranded raft of cut stone joins the banks beside the western bell tower.",
      parSeconds: 82,
      recommendedShift: "DUSK",
      walls: [[170, 85, 130, 42], [395, 450, 155, 35], [690, 85, 170, 40]],
      pillars: [[400, 120], [305, 490], [740, 485]],
      waterBasin: [115, 205, 795, 175],
      sunkenBridges: [[260, 205, 110, 175], [585, 205, 60, 175]],
      gravel: [470, 85, 155, 65],
      brassCrank: [155, 475],
      orchidSeal: [810, 530],
      relicChalices: [[345, 95], [655, 155]],
      bellWire: [[260, 250], [370, 250]],
      guards: [
        [[150, 170, 1], [320, 170, 3], [850, 170, 1]],
        [[730, 415, 2], [315, 415, 2], [205, 415, 1]],
        [[615, 420, 1], [615, 180, 2]]
      ],
      contracts: [
        ["Sleeping Tower", "bells", 240],
        ["Stone Raft", "splashes", 270],
        ["Violet Pair", "relics", 300]
      ]
    },
    {
      number: 21,
      roomTitle: "Abbot's Wash",
      description: "A long washing pool separates the linen room from a cloister of dark oak. The only steps are set into the centre of its marble rim.",
      parSeconds: 74,
      recommendedShift: "NOON",
      walls: [[255, 95, 145, 32], [580, 85, 135, 35], [290, 470, 130, 30]],
      pillars: [[210, 475], [625, 490], [835, 115]],
      waterBasin: [90, 195, 820, 205],
      sunkenBridges: [[455, 195, 75, 205]],
      gravel: [690, 465, 165, 85],
      brassCrank: [785, 510],
      orchidSeal: [775, 100],
      relicChalices: [[145, 125], [510, 485]],
      bellWire: [[455, 370], [530, 370]],
      guards: [
        [[225, 155, 1], [500, 155, 3], [865, 155, 2]],
        [[795, 435, 1], [485, 435, 3], [105, 435, 1]],
        [[55, 95, 1], [55, 470, 2]]
      ],
      contracts: [
        ["Clean Linen", "alarms", 280],
        ["Oak Shadow", "detections", 325],
        ["Wash Day", "par", 295]
      ]
    },
    {
      number: 22,
      roomTitle: "Heron Court",
      description: "Bronze herons stand at the feet of the northern columns. A thin causeway runs under each beak across the widest stretch of the canal.",
      parSeconds: 78,
      recommendedShift: "NIGHT",
      walls: [[335, 80, 270, 32], [180, 485, 175, 35], [640, 465, 200, 32]],
      pillars: [[220, 105], [720, 100], [485, 510]],
      waterBasin: [120, 175, 755, 240],
      sunkenBridges: [[245, 175, 65, 240], [650, 175, 55, 240]],
      gravel: [400, 450, 155, 35],
      brassCrank: [585, 505],
      orchidSeal: [865, 90],
      relicChalices: [[150, 95], [795, 535]],
      bellWire: [[650, 305], [705, 305]],
      guards: [
        [[170, 140, 1], [680, 140, 3], [880, 140, 1]],
        [[850, 445, 1], [670, 445, 2], [375, 445, 1]],
        [[275, 445, 3], [275, 140, 1]]
      ],
      contracts: [
        ["Bronze Plumage", "relics", 320],
        ["One Leg", "gravelSteps", 240],
        ["Low Flight", "bells", 255]
      ]
    },
    {
      number: 23,
      roomTitle: "The Sunken Choir",
      description: "Floodwater covers the choir stalls up to their carved armrests. The central riser and a strip of western flagstones remain just below the surface.",
      parSeconds: 73,
      recommendedShift: "DUSK",
      walls: [[215, 95, 170, 40], [620, 90, 150, 35], [455, 455, 225, 40]],
      pillars: [[505, 110], [310, 475], [805, 475]],
      waterBasin: [105, 220, 790, 165],
      sunkenBridges: [[155, 220, 70, 165], [465, 220, 115, 165]],
      gravel: [155, 445, 105, 80],
      brassCrank: [370, 510],
      orchidSeal: [855, 130],
      relicChalices: [[125, 105], [715, 535]],
      bellWire: [[465, 325], [580, 325]],
      guards: [
        [[105, 175, 1], [525, 175, 3], [810, 175, 2]],
        [[875, 420, 1], [515, 420, 3], [300, 420, 1]],
        [[190, 175, 2], [190, 420, 2]]
      ],
      contracts: [
        ["Rest Between Notes", "alarms", 295],
        ["Muted Choir", "bells", 260],
        ["Final Verse", "par", 310]
      ]
    },
    {
      number: 24,
      roomTitle: "Lotus Confluence",
      description: "Three stone ribbons cross the collecting channel before it narrows into the palm aqueduct. The outer decks disappear under a fringe of leaves.",
      parSeconds: 71,
      recommendedShift: "NOON",
      walls: [[275, 80, 200, 36], [515, 475, 145, 35], [755, 80, 130, 34]],
      pillars: [[175, 105], [600, 115], [255, 495], [765, 490]],
      waterBasin: [95, 190, 810, 215],
      sunkenBridges: [[190, 190, 60, 215], [420, 190, 85, 215], [730, 190, 70, 215]],
      gravel: [305, 465, 165, 70],
      brassCrank: [675, 95],
      orchidSeal: [890, 510],
      relicChalices: [[145, 480], [510, 135]],
      bellWire: [[420, 290], [505, 290]],
      guards: [
        [[165, 155, 1], [465, 155, 3], [870, 155, 1]],
        [[845, 440, 1], [455, 440, 3], [165, 440, 1]],
        [[220, 155, 1], [220, 440, 2]],
        [[765, 440, 2], [765, 155, 1]]
      ],
      contracts: [
        ["Lotus Ghost", "detections", 360],
        ["Three Ribbons", "par", 335],
        ["Last Alms", "relics", 345]
      ]
    }
  ]

  return courts.map(court => ({
    ...court,
    wing: "Lotus Cloister",
    pillarSides: 8,
    pillarRadius: 18,
    gravelGain: 1.55,
    bridgeDepthCm: 6,
    visionRange: 260,
    coneDegrees: 74,
    dwellFacingDegrees: [90, 270, 0, 180],
    contracts: court.contracts.map(([name, objective, bonus]) => ({ name, objective, bonus }))
  }))
}
