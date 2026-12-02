/*
  The shape of a saved game: everything in `G.s`, as a fresh hero starts it.
  First drawn from a new save, then kept by hand. Values that start empty (null, [], {}) are typed loosely
  until the code that fills them is moved to TypeScript. A key added to the save is added here too: a test
  compares this list with a fresh save, so two systems can never pick the same name by mistake.
*/
export interface SaveState {
  version: number
  created: number
  integrity: {
    status: string
  }
  lastTick: number
  name: string
  role: string
  avatar: string
  tint: string
  difficulty: string
  origin: string
  race: string
  gold: number
  skills: Record<string, {
    xp: number
    // experience earned past the 200M cap, still counted by tasks that ask for experience
    over?: number
  }>
  hero: {
    xp: number
    attrs: {
      str: number
      dex: number
      int: number
      vit: number
      wis: number
      luck: number
    }
    talents: Record<string, unknown>
  }
  mastery: Record<string, unknown>
  inventory: Record<string, number>
  equipment: Record<string, unknown>
  tools: Record<string, unknown>
  farm: {
    plots: unknown[]
    auto: boolean
    buildings: Record<string, unknown>
    made: Record<string, unknown>
    almanac: Record<string, unknown>
  }
  bait: unknown
  food: string
  potion: unknown
  spell: string
  combatStyle: string
  autoEatPct: number
  activity: unknown
  hp: number
  hpRegen: number
  buffs: Record<string, unknown>
  blessings: Record<string, unknown>
  killsBy: Record<string, unknown>
  quests: Record<string, unknown>
  achievements: Record<string, unknown>
  rooms: Record<string, unknown>
  prestige: Record<string, unknown>
  slayer: {
    task: unknown
    points: number
    completed: number
    streak: number
    offers: unknown[]
    perks: Record<string, unknown>
    blocked: unknown[]
  }
  tower: {
    best: number
    tokens: number
    cleared: Record<string, unknown>
  }
  stats: {
    actions: number
    kills: number
    goldEarned: number
    deaths: number
    burnt: number
    rares: number
    playTime: number
    harvests: number
  }
  log: unknown[]
  tutorial: {
    step: number
    done: boolean
    base: unknown
  }
  tavern: {
    level: number
    board: unknown[]
    boardAt: number
    workers: unknown[]
    trips: unknown[]
    tokens: number
    orders: unknown[]
    ordersDay: string
    drink: unknown
    uid: number
    reports: unknown[]
    dice: {
      played: number
      won: number
      net: number
    }
    patrons: unknown[]
    patronAt: number
    rep: number
  }
  queue: unknown[]
  locked: Record<string, unknown>
  loadouts: unknown[]
  prayer: unknown
  prayerTimer: number
  grace: number
  event: unknown
  history: unknown[]
  settings: {
    sound: boolean
    notify: boolean
    autoChain: boolean
    music: boolean
    ambience: boolean
    masterVol: number
    musicVol: number
    ambienceVol: number
    sfxVol: number
    voices: boolean
    voiceVol: number
    voiceSpeed: string
    muteHidden: boolean
    reduceMotion: boolean
    compactNumbers: boolean
    quietToasts: boolean
    muted: boolean
    backupReminder: boolean
    lastExport: number
    remindedAt: number
    textSize: string
    toasts: string
    goalBar: boolean
    offlineSummary: boolean
    colorBlind: boolean
    highContrast: boolean
    plainFont: boolean
    sfxPack: string
    palette: string
    tempo: number
    density: number
    musicMode: string
    musicTheme: string
    areaAmbience: boolean
    subtitles: boolean
    visualCues: boolean
    softTone: boolean
    mono: boolean
    cues: Record<string, unknown>
    audioProfile: string
    customProfile: unknown
  }
  dungeonsBy: Record<string, unknown>
  pets: Record<string, unknown>
  enchant: Record<string, unknown>
  daily: {
    day: string
    tasks: unknown[]
    week: string
    weekly: unknown[]
    streak: number
    bestStreak: number
    lastDone: string
    claimed: number
  }
  ascension: {
    shards: number
    total: number
    count: number
    upgrades: Record<string, unknown>
    trial: unknown
    trials: Record<string, unknown>
    lives: unknown[]
    lifeAt: unknown
    races: Record<string, unknown>
    treeV: number
    crowns: Record<string, unknown>
    oaths: Record<string, unknown>
    gems: unknown[]
    sockets: Record<string, unknown>
    gemSeq: number
    pacts: Record<string, unknown>
    pactsNext: Record<string, unknown>
    mementos: unknown[]
    ascendancy: unknown
    ascNodes: number
    records: Record<string, unknown>
    peak: number
    rev: number
  }
  lodge: {
    posters: unknown[]
    nextPoster: number
    posterSeq: number
    trophies: Record<string, unknown>
    beast: unknown
    beastKills: number
    craft: {
      task: unknown
      offers: unknown[]
      streak: number
      done: number
    }
  }
  bestiary: {
    kills: Record<string, unknown>
    drops: Record<string, unknown>
    claimed: Record<string, unknown>
    moves: Record<string, unknown>
  }
  cosmetics: {
    title: unknown
    owned: Record<string, unknown>
  }
  omens: {
    seen: Record<string, unknown>
    kills: Record<string, unknown>
    wishes: Record<string, unknown>
    boon: unknown
    offering: boolean
    relics: Record<string, unknown>
  }
  companions: {
    active: unknown
    care: Record<string, unknown>
    eggs: unknown[]
    basket: unknown[]
    giftAt: number
  }
  weekly: {
    week: number
    boss: string
    cl: number
    max: number
    hp: number
    dealt: number
    best: number
    attempts: number
    claimed: unknown[]
    killed: boolean
    slain: Record<string, unknown>
  }
  relicForge: {
    heat: number
    reforged: number
    fused: number
    reshaped: number
    ascended: number
    forgedMythic: number
  }
  journal: {
    names: {
      keeper: string
      astrologer: string
      smith: string
      king: string
      priest: string
      captain: string
      winter: string
      edmund: string
      selene: string
    }
    chapters: {
      awakening: number
    }
    read: Record<string, unknown>
  }
  abilities: {
    bar: {
      melee: string[]
      ranged: string[]
      magic: string[]
    }
    auto: boolean
  }
  hunt: {
    streak: number
    best: number
  }
  stances: {
    melee: string
    ranged: string
    magic: string
  }
  tactics: {
    retreat: boolean
    retreatPct: number
    stopOnTask: boolean
    brace: boolean
    interrupt: boolean
    lowHp: boolean
    lowHpPct: number
    breakHeal: boolean
  }
  company: {
    members: unknown[]
    party: unknown[]
  }
  guilds: {
    list: unknown[]
    founded: number
    member: unknown
    joined: number
    rep: Record<string, unknown>
    marks: number
    trial: unknown
    contracts: unknown[]
    period: number
    leftAt: number
    best: Record<string, unknown>
    affair: unknown
    affairAt: number
    talked: Record<string, unknown>
    leader: unknown
    seals: Record<string, unknown>
    challenge: unknown
    led: Record<string, unknown>
  }
  codex: {
    items: {
      shrimp: number
      bronze_pickaxe: number
      bronze_axe: number
      rod: number
      bronze_sword: number
      bronze_shield: number
      potato_seed: number
    }
    grades: Record<string, unknown>
    claimed: Record<string, unknown>
    seeded: boolean
  }
  crown: {
    found: Record<string, unknown>
    sockets: unknown[]
    ready: Record<string, unknown>
    active: Record<string, unknown>
  }
  legacy: {
    endings: Record<string, unknown>
  }
  routines: {
    on: boolean
    rules: unknown[]
    log: unknown[]
    manualAt: number
    lastKey: string
  }
  technique: {
    vein: number
    fell: Record<string, unknown>
    momentum: {
      skill: unknown
      n: number
      at: number
    }
    bonfire: number
    last: unknown
  }
  realm: {
    regions: Record<string, unknown>
    cleansed: number
  }
  unlocks: {
    open: Record<string, unknown>
    seen: Record<string, unknown>
  }
  records: {
    week: string
    start: {
      kills: number
      gold: number
      actions: number
      slayer: number
    }
    floor: number
    best: {
      kills: number
      gold: number
      actions: number
      slayer: number
      floor: number
      damage: number
    }
    last: unknown
    beaten: Record<string, unknown>
  }
  mythics: Record<string, unknown>
  mythicStreak: Record<string, unknown>
  church: {
    favour: number
    day: string
    offering: unknown
    given: boolean
  }
  trophies: Record<string, unknown>
  homeWork: Record<string, unknown>
  thief: {
    heat: number
    heatAt: number
    jailUntil: number
    heists: Record<string, unknown>
    done: Record<string, unknown>
  }
  festival: {
    key: unknown
    tokens: number
    earned: number
    points: number
    claimed: Record<string, unknown>
    bought: Record<string, unknown>
    act: Record<string, unknown>
  }
  fair: {
    key: unknown
    points: number
    claimed: Record<string, unknown>
    market: Record<string, unknown>
  }
}

export type SaveKey = keyof SaveState

// Every top-level key of a save, checked against SaveState by the compiler and against a fresh save by a test
export const SAVE_KEYS = [
  'version',
  'created',
  'integrity',
  'lastTick',
  'name',
  'role',
  'avatar',
  'tint',
  'difficulty',
  'origin',
  'race',
  'gold',
  'skills',
  'hero',
  'mastery',
  'inventory',
  'equipment',
  'tools',
  'farm',
  'bait',
  'food',
  'potion',
  'spell',
  'combatStyle',
  'autoEatPct',
  'activity',
  'hp',
  'hpRegen',
  'buffs',
  'blessings',
  'killsBy',
  'quests',
  'achievements',
  'rooms',
  'prestige',
  'slayer',
  'tower',
  'stats',
  'log',
  'tutorial',
  'tavern',
  'queue',
  'locked',
  'loadouts',
  'prayer',
  'prayerTimer',
  'grace',
  'event',
  'history',
  'settings',
  'dungeonsBy',
  'pets',
  'enchant',
  'daily',
  'ascension',
  'lodge',
  'bestiary',
  'cosmetics',
  'omens',
  'companions',
  'weekly',
  'relicForge',
  'journal',
  'abilities',
  'hunt',
  'stances',
  'tactics',
  'company',
  'guilds',
  'codex',
  'crown',
  'legacy',
  'routines',
  'technique',
  'realm',
  'unlocks',
  'records',
  'mythics',
  'mythicStreak',
  'church',
  'trophies',
  'homeWork',
  'thief',
  'festival',
  'fair',
] as const satisfies readonly SaveKey[]

// Fails to compile if SaveState gains a key the list above is missing
type Missing = Exclude<SaveKey, (typeof SAVE_KEYS)[number]>
export const SAVE_KEYS_COMPLETE: Missing extends never ? true : Missing = true
