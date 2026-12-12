export type ScreenId =
  | 'splash'
  | 'main_menu'
  | 'story_intro'
  | 'tutorial'
  | 'gameplay'
  | 'defeat_recovery';

export type OverlayId =
  | null
  | 'inventory'
  | 'crafting'
  | 'building'
  | 'farming'
  | 'map'
  | 'skills'
  | 'missions'
  | 'pause_settings'
  | 'shelter'
  | 'voyage';

export type RegionId =
  | 'main'
  | 'mist_reef'
  | 'shadow_hollow'
  | 'ashpeak_isle'
  | 'emerald_jungle'
  | 'sunken_vault';

export type LanguageCode = 'en' | 'fa';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'nightmare';

export type ResolvedGraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type GraphicsQuality = 'auto' | ResolvedGraphicsQuality;
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';
export type VfxQuality = 'low' | 'medium' | 'high';
export type CrosshairStyle = 'classic' | 'tactical' | 'dot' | 'circle';
export type CrosshairSize = 'sm' | 'md' | 'lg';
export type WaterReflectionQuality = 'standard' | 'high' | 'ultra';
export type RoadTrafficAggression = 'calm' | 'standard' | 'intense';

export type WeatherType = 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'ashfall';

export type ItemCategory = 'resources' | 'food' | 'tools' | 'equipment' | 'seeds' | 'ammo';

export type ItemId =
  | 'wood'
  | 'stone'
  | 'metal'
  | 'plants'
  | 'berries'
  | 'carrots'
  | 'wheat'
  | 'stew'
  | 'egg'
  | 'wool'
  | 'coconut'
  | 'tropical_fish'
  | 'grilled_fish'
  | 'jade_shard'
  | 'carrot_seed'
  | 'berry_seed'
  | 'wheat_seed'
  | 'wood_axe'
  | 'stone_axe'
  | 'steel_axe'
  | 'stone_pickaxe'
  | 'obsidian_pickaxe'
  | 'wood_spear'
  | 'iron_spear'
  | 'watering_can'
  | 'torch'
  | 'lantern'
  | 'bandage'
  | 'obsidian'
  | 'obsidian_spear'
  | 'leather_vest'
  | 'explorer_cloak'
  | 'obsidian_armor'
  | 'boat_kit'
  | 'hunter_bow'
  | 'flintlock_pistol'
  | 'island_carbine'
  | 'blunderbuss_shotgun'
  | 'tactical_smg'
  | 'heavy_revolver'
  | 'marksman_rifle'
  | 'flare_launcher'
  | 'bullet_ammo'
  | 'shotgun_shell'
  | 'arrow_bundle'
  | 'smg_ammo'
  | 'sniper_ammo'
  | 'heavy_ammo'
  | 'opt_scope'
  | 'ext_mag'
  | 'suppressor'
  | 'tac_grip'
  | 'citadel_blade'
  | 'citadel_armor';

export type WeaponModId = 'opt_scope' | 'ext_mag' | 'suppressor' | 'tac_grip';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  description: string;
  usageNote: string;
  edible?: {
    hunger?: number;
    thirst?: number;
    health?: number;
    energy?: number;
  };
  equipSlot?: 'tool' | 'armor';
  attachmentSlot?: 'optic' | 'magazine' | 'muzzle' | 'underbarrel';
  toolPower?: {
    chop?: number;
    mine?: number;
    attack?: number;
    lightRadius?: number;
    ranged?: boolean;
    bow?: boolean;
    firearm?: 'pistol' | 'rifle' | 'shotgun' | 'smg' | 'revolver' | 'sniper' | 'launcher';
    magSize?: number;
    fireRate?: number; // shots per second
    reloadSec?: number;
    spread?: number;
    pellets?: number;
    ammoId?: ItemId;
    projectileSpeed?: number;
    explosiveRadius?: number;
    automatic?: boolean;
  };
  defenseBonus?: number;
  weatherProtect?: boolean;
}

export interface RecipeDef {
  id: string;
  outputId: ItemId;
  outputQty: number;
  category: 'tools' | 'camp_gear' | 'food';
  description: string;
  ingredients: { itemId: ItemId; qty: number }[];
  requiresWorkshop?: boolean;
  xpReward: number;
}

export type StructureType =
  | 'house'
  | 'storage'
  | 'farm'
  | 'workshop'
  | 'wall'
  | 'watchtower'
  | 'campfire'
  | 'well'
  | 'torch_post'
  | 'bridge'
  | 'arrow_tower';

export interface StructureDef {
  type: StructureType;
  name: string;
  description: string;
  width: number;
  height: number;
  costs: { itemId: ItemId; qty: number }[];
  xpReward: number;
}

export interface PlacedStructure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export type ResourceNodeType =
  | 'oak_tree'
  | 'pine_tree'
  | 'palm_tree'
  | 'stone_rock'
  | 'metal_vein'
  | 'berry_bush'
  | 'herb_patch'
  | 'fresh_pond'
  | 'waterfall'
  | 'fishing_spot'
  | 'waystone'
  | 'treasure_buried'
  | 'ruin_relic'
  | 'shore_dock'
  | 'driftwood'
  | 'supply_crate'
  | 'tide_pool'
  | 'reef_crystal'
  | 'mist_obelisk'
  | 'cavern_entrance'
  | 'cavern_exit'
  | 'obsidian_vein'
  | 'ancient_chest'
  | 'abandoned_camp'
  | 'lantern_shrine'
  | 'swamp_pool'
  | 'lava_vent';

export interface ResourceNode {
  id: string;
  type: ResourceNodeType;
  region?: RegionId;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  clueId?: string;
  bookId?: string;
  label?: string;
  hitShake: number;
}

export type CropState = 'empty' | 'needs_water' | 'growing' | 'ready';

export interface CropPlot {
  id: string;
  name: string;
  cropId: 'carrots' | 'berries' | 'wheat' | null;
  state: CropState;
  progress: number; // 0..100
}

export type AnimalSpecies = 'hen' | 'sheep' | 'rabbit';

export interface WorldAnimal {
  id: string;
  species: AnimalSpecies;
  name: string;
  region?: RegionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tamed: boolean;
  hunger: number; // 0..100
  happy: boolean;
  produceReady: boolean;
  produceTimer: number;
  moveTimer: number;
}

export type EnemySpecies =
  | 'wolf'
  | 'bear'
  | 'goblin'
  | 'shadow_beast'
  | 'bandit'
  | 'bandit_scout'
  | 'bandit_brute'
  | 'bandit_gunner'
  | 'bandit_sniper'
  | 'arctic_wolf'
  | 'frost_golem'
  | 'desert_raider'
  | 'scorpion_stalker'
  | 'jungle_panther'
  | 'stone_golem';

export type EnemyAIState = 'patrol' | 'investigate' | 'chase' | 'guard' | 'return' | 'windup' | 'flank' | 'strafe';

export interface WorldEnemy {
  id: string;
  species: EnemySpecies;
  name: string;
  region?: RegionId;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  nightOnly?: boolean;
  aggro: boolean;
  attackCooldown: number;
  windupTimer?: number;
  hitFlash: number;
  respawnTimer: number;
  aiState?: EnemyAIState;
  patrolPoints?: [number, number][];
  patrolIndex?: number;
  targetX?: number;
  targetY?: number;
  alertTimer?: number;
  isLeader?: boolean;
  ranged?: boolean;
  shootRange?: number;
  strafeSign?: number;
  detectionRange?: number;
}

export interface StoryClue {
  id: string;
  number: number;
  title: string;
  summary: string;
  locationHint: string;
  discovered: boolean;
}

export interface LearningBook {
  id: string;
  title: string;
  skillKey: keyof SkillLevels;
  bonusText: string;
  locationHint: string;
  discovered: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  target: number;
  category: 'survival' | 'exploration' | 'combat' | 'craft';
}

export interface WaystoneDef {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  y: number;
}

export interface SkillLevels {
  gathering: number;
  crafting: number;
  farming: number;
  combat: number;
}

export interface SurvivalMeters {
  health: number;
  hunger: number;
  thirst: number;
  energy: number;
}

export type GrassDetail = 'standard' | 'dense' | 'ultra' | 'extreme';
export type ViewDistanceMode = 'standard' | 'far' | 'crystal';
export type WindStrengthMode = 'calm' | 'breezy' | 'gale';
export type RaidIntensityMode = 'classic' | 'fierce' | 'relentless';
export type ControlSize = 'compact' | 'standard' | 'large';
export type CameraMode = 'third_person' | 'first_person' | 'isometric';

export interface Projectile {
  id: string;
  x: number;
  y: number;
  z?: number; // elevation in game units (0 = ground)
  vx: number;
  vy: number;
  vz?: number;
  damage: number;
  fromPlayer: boolean;
  color: string;
  life: number;
  kind: 'arrow' | 'firebolt' | 'bullet' | 'pellet' | 'flare';
  isCharged?: boolean;
  explosiveRadius?: number;
}

export interface GameSettings {
  language?: LanguageCode;
  difficulty: Difficulty;
  masterVolume?: number; // 0 .. 100
  musicVolume: number;
  sfxVolume: number;
  vehicleVolume?: number; // 0 .. 100
  largeControls: boolean;
  controlSize?: ControlSize;
  touchControlOpacity?: number; // 50 .. 100
  highContrastMeters: boolean;
  graphicsQuality: GraphicsQuality;
  shadowQuality?: ShadowQuality;
  resolutionScale?: number; // 0.65 | 0.85 | 1.0 | 1.25
  vfxQuality?: VfxQuality;
  showMinimap?: boolean;
  grassDetail?: GrassDetail;
  viewDistance?: ViewDistanceMode;
  windStrength?: WindStrengthMode;
  raidIntensity?: RaidIntensityMode;
  dynamicShadows?: boolean;
  waterEffects?: boolean;
  waterReflectionQuality?: WaterReflectionQuality;
  bloomGlow?: boolean;
  weatherParticles?: boolean;
  screenShake?: boolean;
  showFloatingNumbers?: boolean;
  cameraZoom?: number; // 0.85 | 1.0 | 1.15 | 1.3
  cameraFov?: number; // 56 .. 82
  cameraMode?: CameraMode;
  lookSensitivity?: number; // 0.5 .. 1.8
  aimSensitivity?: number; // 0.3 .. 1.5
  invertLookY?: boolean;
  showCrosshair?: boolean;
  crosshairStyle?: CrosshairStyle;
  crosshairSize?: CrosshairSize;
  crosshairColor?: string;
  crosshairAssist?: boolean;
  autoReload?: boolean;
  aimZoomStrength?: number; // 1.0 .. 1.6
  recoilIntensity?: number; // 0 .. 1.5
  muzzleFlashFx?: boolean;
  vehicleSteeringAssist?: boolean;
  vehicleMaxCruiseGear?: number; // 1 .. 4
  vehicleCameraChase?: number; // 0.85 .. 1.35
  roadTrafficAggression?: RoadTrafficAggression;
  settingsVersion?: number;
  autoSprint?: boolean;
  ambientWildlife?: boolean;
}

export interface ShockwaveRing {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
}

export interface IslandEvent {
  id: string;
  title: string;
  subtitle: string;
  kind: 'meteor' | 'crate' | 'frenzy' | 'raid';
  x: number;
  y: number;
  expiresAt: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export type BoatKind = 'cruiser' | 'outrigger' | 'gunboat' | 'catamaran' | 'schooner';

export interface BoatState {
  id: string;
  kind: BoatKind;
  region?: RegionId;
  nameEn: string;
  nameFa: string;
  x: number;
  y: number;
  heading: number; // radians in world XY plane (cos(heading)=+X, sin(heading)=+Y)
  speed: number; // game units/sec (0..440)
  targetSpeed: number; // desired progressive speed in gu/sec
  turnRate: number; // current smooth angular velocity in rad/s
  occupant: 'none' | 'player';
}

export type VehicleKind = 'buggy' | 'suv' | 'rally_car' | 'pickup';

export interface VehicleState {
  id: string;
  kind: VehicleKind;
  region?: RegionId;
  nameEn: string;
  nameFa: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  heading: number; // radians in world XY plane
  speed: number; // game units/sec (signed: negative = reverse)
  steerAngle: number; // front wheel angle (-0.65..0.65 rad)
  maxSpeedGear: number; // adjustable gear limiter 1..4 (e.g. 40%, 62%, 82%, 100% top speed)
  hp: number;
  maxHp: number;
  occupant: 'none' | 'player' | 'enemy';
  enemyName?: string;
  enemyNameFa?: string;
  aiMode?: 'patrol' | 'pursuit' | 'ram';
  patrolPoints?: [number, number][];
  patrolIndex?: number;
  shootCooldown?: number;
  respawnTimer?: number;
  hitFlash?: number;
  headlightsOn?: boolean;
  colorHex?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  floor?: number; // 0 = ground/outside, 1 = second palace floor, 2 = third palace floor
  elevation?: number; // smooth elevation offset in game units (e.g. 0..192)
  facingX: number;
  facingY: number;
  walkPhase: number;
  swingTimer: number;
  hurtFlash: number;
  jumpTimer?: number;
  jumpCooldown?: number;
  isSprinting?: boolean;
  isSwimming?: boolean;
  boatMode?: 'on_foot' | 'boarding' | 'driving' | 'exiting';
  boatId?: string | null;
  boatAnimTimer?: number;
  boatAnimFromX?: number;
  boatAnimFromY?: number;
  boatAnimFromHeading?: number;
  vehicleMode?: 'on_foot' | 'driving_car';
  vehicleId?: string | null;
  actionKind?: 'chop' | 'mine' | 'attack' | 'interact' | 'shoot' | 'reload' | 'bow_draw';
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  equippedTool: ItemId;
  equippedArmor: ItemId | null;
  hotbar: (ItemId | null)[];
  activeHotbarIndex: number;
  magazine?: Partial<Record<ItemId, number>>;
  weaponMods?: Partial<Record<ItemId, WeaponModId[]>>;
  reloadTimer?: number;
  bowCharge?: number;
}

export interface CompanionState {
  x: number;
  y: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  walkPhase: number;
  shootTimer: number;
  reloadTimer: number;
  mag: number;
  maxMag: number;
  muzzleFlash: number;
  hurtFlash: number;
  mode: 'follow' | 'combat' | 'boat' | 'vehicle' | 'recover';
  recoverTimer: number;
  targetId?: string | null;
  targetKind?: 'enemy' | 'vehicle' | null;
  inBoatId?: string | null;
  inVehicleId?: string | null;
}

export interface DrivingObstacleDef {
  id: string;
  kind: 'barrier' | 'bunker' | 'tower' | 'cover_crate' | 'hesco';
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  rotation?: number;
}

export interface GameState {
  version: number;
  day: number;
  timeOfDay: number; // 0..1 (0.0 dawn, 0.25 noon, 0.65 dusk, 0.75-0.99 night)
  meters: SurvivalMeters;
  player: PlayerState;
  companion?: CompanionState;
  inventory: Record<ItemId, number>;
  skills: SkillLevels;
  structures: PlacedStructure[];
  nodes: ResourceNode[];
  plots: CropPlot[];
  animals: WorldAnimal[];
  enemies: WorldEnemy[];
  boats?: BoatState[];
  vehicles?: VehicleState[];
  clues: StoryClue[];
  books: LearningBook[];
  discoveredZones: string[];
  discoveredWaystones?: string[];
  achievementsUnlocked?: string[];
  boatBuilt: boolean;
  mistReefUnlocked: boolean;
  shadowHollowUnlocked?: boolean;
  ashpeakUnlocked?: boolean;
  emeraldJungleUnlocked?: boolean;
  sunkenVaultUnlocked?: boolean;
  activeRegion: RegionId;
  scoutTimer: number;
  weather?: WeatherType;
  weatherTimer?: number;
  tensionLevel?: number;
  stats: {
    cropsHarvested: number;
    animalsTamed: number;
    enemiesDefeated: number;
    itemsCrafted: number;
    fishCaught?: number;
    chestsLooted?: number;
    waystonesActivated?: number;
    structuresBuilt?: number;
  };
  lastSavedAt: string | null;
}

export interface MilestoneBanner {
  title: string;
  subtitle: string;
  kind: 'clue' | 'level' | 'island' | 'book' | 'achievement' | 'waystone';
}

export interface InteractionTarget {
  kind: 'node' | 'animal' | 'structure' | 'enemy' | 'palace_object';
  id: string;
  label: string;
  actionLabel: string;
  icon: string;
  x: number;
  y: number;
  palaceAction?: 'rest' | 'feast' | 'fountain' | 'treasure' | 'library';
  palaceId?: string;
}
