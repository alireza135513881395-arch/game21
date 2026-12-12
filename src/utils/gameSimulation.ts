import {
  ACHIEVEMENTS,
  ASHPEAK_MARGIN,
  ASHPEAK_WORLD_HEIGHT,
  ASHPEAK_WORLD_WIDTH,
  DRIVING_COVER_STRUCTURES,
  DRIVING_ISLAND_ELLIPSE,
  EMERALD_MARGIN,
  EMERALD_WORLD_HEIGHT,
  EMERALD_WORLD_WIDTH,
  ISLAND_MARGIN,
  ITEMS,
  MAIN_OCEAN_BOUNDS,
  MIST_MARGIN,
  MIST_WORLD_HEIGHT,
  MIST_WORLD_WIDTH,
  NORTHERN_ISLAND_ELLIPSE,
  REGION_META,
  SHADOW_MARGIN,
  SHADOW_WORLD_HEIGHT,
  SHADOW_WORLD_WIDTH,
  SOUTHERN_ISLAND_ELLIPSE,
  STARTER_ISLAND_ELLIPSE,
  STORMFANG_ISLAND_ELLIPSE,
  STRUCTURES,
  VAULT_MARGIN,
  VAULT_WORLD_HEIGHT,
  VAULT_WORLD_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/gameData';
import {
  AchievementDef,
  BoatState,
  CompanionState,
  GameSettings,
  GameState,
  InteractionTarget,
  LanguageCode,
  MilestoneBanner,
  Projectile,
  RegionId,
  StructureType,
  VehicleKind,
  VehicleState,
  WeatherType,
} from '../types/game';
import {
  checkPalaceCollision,
  getPalaceAt,
  getPalaceNearbyInteractives,
} from '../three/palaces';
import { trAnimal, trStructure, trWaystone } from '../i18n/translations';

export interface DayNightInfo {
  phaseName: 'Dawn' | 'Noon' | 'Dusk' | 'Night';
  isNight: boolean;
  darknessAlpha: number;
}

export const MAIN_STREAM_POINTS: [number, number][] = [
  [2020, 810],
  [2090, 960],
  [2060, 1110],
  [2140, 1250],
  [2160, 1360],
];

export const CASCADE_STREAM_POINTS: [number, number][] = [
  [2820, 840],
  [2690, 990],
  [2510, 1140],
  [2310, 1260],
  [2160, 1360],
];

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function getDayNightInfo(timeOfDay: number): DayNightInfo {
  const tod = ((timeOfDay % 1) + 1) % 1;
  if (tod < 0.16) {
    const k = smoothstep01(tod / 0.16);
    const darknessAlpha = 0.78 * (1 - k);
    return { phaseName: 'Dawn', isNight: tod < 0.045, darknessAlpha };
  }
  if (tod < 0.56) {
    return { phaseName: 'Noon', isNight: false, darknessAlpha: 0 };
  }
  if (tod < 0.74) {
    const k = smoothstep01((tod - 0.56) / 0.18);
    const darknessAlpha = k * 0.78;
    return { phaseName: 'Dusk', isNight: tod > 0.695, darknessAlpha };
  }
  return { phaseName: 'Night', isNight: true, darknessAlpha: 0.78 };
}

export function getEffectiveDarkness(
  timeOfDay: number,
  region: RegionId = 'main',
  weather: WeatherType = 'clear'
): { phaseName: DayNightInfo['phaseName'] | 'Subterranean'; isNight: boolean; darknessAlpha: number } {
  if (region === 'sunken_vault') {
    return { phaseName: 'Subterranean', isNight: true, darknessAlpha: 0.87 };
  }
  const base = getDayNightInfo(timeOfDay);
  let extra = 0;
  if (region === 'shadow_hollow') extra += base.isNight ? 0.08 : 0.16;
  if (region === 'ashpeak_isle') extra += base.isNight ? 0.05 : 0.08;
  if (region === 'emerald_jungle') extra += base.isNight ? 0.04 : 0.05;
  if (weather === 'storm') extra += 0.13;
  else if (weather === 'rain') extra += 0.08;
  else if (weather === 'mist') extra += 0.06;
  else if (weather === 'cloudy') extra += 0.04;
  return {
    ...base,
    darknessAlpha: Math.min(0.86, base.darknessAlpha + extra),
  };
}

export function getMainIslandScaleAtAngle(angle: number): number {
  return (
    1 +
    0.06 * Math.cos(2 * angle - 0.4) -
    0.055 * Math.sin(3 * angle) +
    0.035 * Math.cos(5 * angle + 0.5)
  );
}

export function getMistReefScaleAtAngle(angle: number): number {
  return 1 + 0.08 * Math.cos(2 * angle + 0.6) + 0.055 * Math.sin(3 * angle);
}

export function getShadowHollowScaleAtAngle(angle: number): number {
  return (
    1 +
    0.07 * Math.cos(2 * angle + 0.2) -
    0.06 * Math.sin(4 * angle - 0.3) +
    0.04 * Math.cos(5 * angle + 1.1)
  );
}

export function getAshpeakScaleAtAngle(angle: number): number {
  return (
    1 +
    0.075 * Math.cos(3 * angle - 0.5) +
    0.05 * Math.sin(5 * angle + 0.4) -
    0.035 * Math.cos(2 * angle)
  );
}

export function getEmeraldJungleScaleAtAngle(angle: number): number {
  return (
    1 +
    0.065 * Math.cos(2 * angle - 0.7) +
    0.05 * Math.sin(3 * angle + 0.2) -
    0.03 * Math.cos(4 * angle)
  );
}

export function getSunkenVaultScaleAtAngle(angle: number): number {
  return 1 + 0.05 * Math.cos(4 * angle) + 0.03 * Math.sin(2 * angle - 0.4);
}

export function getNorthernScaleAtAngle(angle: number): number {
  return (
    1 +
    0.055 * Math.cos(2 * angle + 0.5) -
    0.045 * Math.sin(3 * angle - 0.4) +
    0.03 * Math.cos(5 * angle + 0.2)
  );
}

export function getSouthernScaleAtAngle(angle: number): number {
  return (
    1 +
    0.05 * Math.cos(3 * angle - 0.3) +
    0.045 * Math.sin(2 * angle + 0.7) -
    0.025 * Math.cos(4 * angle)
  );
}

export function getDrivingScaleAtAngle(angle: number): number {
  return (
    1 +
    0.042 * Math.cos(2 * angle - 0.2) +
    0.032 * Math.sin(3 * angle + 0.5)
  );
}

export function getScaleAtAngleForRegion(region: RegionId, angle: number): number {
  switch (region) {
    case 'mist_reef':
      return getMistReefScaleAtAngle(angle);
    case 'shadow_hollow':
      return getShadowHollowScaleAtAngle(angle);
    case 'ashpeak_isle':
      return getAshpeakScaleAtAngle(angle);
    case 'emerald_jungle':
      return getEmeraldJungleScaleAtAngle(angle);
    case 'sunken_vault':
      return getSunkenVaultScaleAtAngle(angle);
    default:
      return getMainIslandScaleAtAngle(angle);
  }
}

export const MAIN_SEA_BRIDGE = {
  xMin: 3500,
  xMax: 4340,
  yCenter: 1350,
  halfWidth: 68,
} as const;

export function isOnMainSeaBridge(x: number, y: number): boolean {
  return (
    x >= MAIN_SEA_BRIDGE.xMin &&
    x <= MAIN_SEA_BRIDGE.xMax &&
    Math.abs(y - MAIN_SEA_BRIDGE.yCenter) <= MAIN_SEA_BRIDGE.halfWidth
  );
}

export const INTER_ISLAND_HIGHWAY = {
  xCenter: 2200,
  halfWidth: 122,
  yMin: -4320,
  yMax: 240,
  northShoreY: -4040,
  starterShoreY: -15,
} as const;

export function isOnInterIslandHighway(x: number, y: number): boolean {
  return (
    y >= INTER_ISLAND_HIGHWAY.yMin &&
    y <= INTER_ISLAND_HIGHWAY.yMax &&
    Math.abs(x - INTER_ISLAND_HIGHWAY.xCenter) <= INTER_ISLAND_HIGHWAY.halfWidth
  );
}

export function getStormfangScaleAtAngle(angle: number): number {
  return 1 + 0.055 * Math.cos(2 * angle + 0.3) + 0.04 * Math.sin(3 * angle - 0.2);
}

export function getStarterDistSq(x: number, y: number): number {
  const { cx, cy, rx, ry } = STARTER_ISLAND_ELLIPSE;
  const angle = Math.atan2(y - cy, x - cx);
  const scale = getMainIslandScaleAtAngle(angle);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export function getStormfangDistSq(x: number, y: number): number {
  const { cx, cy, rx, ry } = STORMFANG_ISLAND_ELLIPSE;
  const angle = Math.atan2(y - cy, x - cx);
  const scale = getStormfangScaleAtAngle(angle);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export function getNorthernDistSq(x: number, y: number): number {
  const { cx, cy, rx, ry } = NORTHERN_ISLAND_ELLIPSE;
  const angle = Math.atan2(y - cy, x - cx);
  const scale = getNorthernScaleAtAngle(angle);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export function getSouthernDistSq(x: number, y: number): number {
  const { cx, cy, rx, ry } = SOUTHERN_ISLAND_ELLIPSE;
  const angle = Math.atan2(y - cy, x - cx);
  const scale = getSouthernScaleAtAngle(angle);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export function getDrivingDistSq(x: number, y: number): number {
  const { cx, cy, rx, ry } = DRIVING_ISLAND_ELLIPSE;
  const angle = Math.atan2(y - cy, x - cx);
  const scale = getDrivingScaleAtAngle(angle);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export type SurfaceIslandId = 'starter' | 'stormfang' | 'northern' | 'southern' | 'driving' | 'ocean';

export function getSurfaceIslandIdAt(x: number, y: number): SurfaceIslandId {
  if (y < -2800) {
    return getNorthernDistSq(x, y) <= 1.0 ? 'northern' : 'ocean';
  }
  if (y > 5600) {
    return getSouthernDistSq(x, y) <= 1.0 ? 'southern' : 'ocean';
  }
  if (x > 8400) {
    return getDrivingDistSq(x, y) <= 1.0 ? 'driving' : 'ocean';
  }
  if (x > 3900 && getStormfangDistSq(x, y) <= 1.0) return 'stormfang';
  if (getStarterDistSq(x, y) <= 1.0) return 'starter';
  if (getStormfangDistSq(x, y) <= 1.0) return 'stormfang';
  return 'ocean';
}

export type RoadSurfaceType = 'asphalt' | 'dirt' | 'cobble' | 'none';

export function getRoadSurfaceAt(x: number, y: number, region: RegionId = 'main'): RoadSurfaceType {
  if (region !== 'main') return 'none';

  // Inter-Island Modern Expressway connecting Starter Main Island directly to the 10x Northern Island
  if (isOnInterIslandHighway(x, y)) {
    return 'asphalt';
  }

  // Expanded 5x Driving Island ("Motor Isle"): Multi-lane oval asphalt speedway, highways, & S-curve dirt rally circuit
  if (x > 8500 && y > -4600 && y < 8200) {
    const dSq = getDrivingDistSq(x, y);
    if (dSq > 0.96) return 'none';
    const dcx = x - DRIVING_ISLAND_ELLIPSE.cx;
    const dcy = y - DRIVING_ISLAND_ELLIPSE.cy;
    // Outer Asphalt Speedway Oval (rx = 5300, ry = 4250)
    const ang = Math.atan2(dcy / 4250, dcx / 5300);
    const closestX = DRIVING_ISLAND_ELLIPSE.cx + Math.cos(ang) * 5300;
    const closestY = DRIVING_ISLAND_ELLIPSE.cy + Math.sin(ang) * 4250;
    if (Math.hypot(x - closestX, y - closestY) <= 158) {
      return 'asphalt';
    }
    // East-West Harbor-to-Pit-to-Overlook Highway
    if (Math.abs(dcy) <= 125 && x >= 9420 && x <= 23300) {
      return 'asphalt';
    }
    // North-South Pit Lane Highway
    if (Math.abs(dcx) <= 115 && y >= -2550 && y <= 6150) {
      return 'asphalt';
    }
    // Infield S-Curve Off-Road Dirt Rally Circuit
    if (x >= 11400 && x <= 21600) {
      const rallyY1 = 1800 + Math.sin((x - 16500) * 0.001) * 1900;
      const rallyY2 = 1800 - Math.sin((x - 16500) * 0.001) * 1900;
      if (Math.abs(y - rallyY1) <= 95 || Math.abs(y - rallyY2) <= 95) {
        return 'dirt';
      }
    }
    return 'none';
  }

  // Northern Island Scenic Cobble & Lighthouse Trail
  if (y < -3500) {
    if (getNorthernDistSq(x, y) > 0.9) return 'none';
    const nAng = Math.atan2((y + 8200) / 2450, (x - 2200) / 3350);
    const nClosestX = 2200 + Math.cos(nAng) * 3350;
    const nClosestY = -8200 + Math.sin(nAng) * 2450;
    if (Math.hypot(x - nClosestX, y - nClosestY) <= 84) {
      return 'cobble';
    }
    if (Math.abs(x - 2200) <= 72 && y >= -10750 && y <= -4260) {
      return 'cobble';
    }
    // Western Lighthouse Cape Dirt Trail
    const lhDist = distanceToPolyline(x, y, [[-860, -5680], [200, -6300], [1080, -6850]]);
    if (lhDist.dist <= 68) return 'dirt';
    return 'none';
  }

  // Southern Island Canyon & Oasis Dirt Roads
  if (y > 6400) {
    if (getSouthernDistSq(x, y) > 0.9) return 'none';
    const sAng = Math.atan2((y - 11400) / 2400, (x - 2200) / 3300);
    const sClosestX = 2200 + Math.cos(sAng) * 3300;
    const sClosestY = 11400 + Math.sin(sAng) * 2400;
    if (Math.hypot(x - sClosestX, y - sClosestY) <= 86) {
      return 'dirt';
    }
    if (Math.abs(x - 2200) <= 74 && y >= 7050 && y <= 13800) {
      return 'dirt';
    }
    if (Math.abs(y - 11400) <= 74 && x >= 1120 && x <= 4250) {
      return 'dirt';
    }
    return 'none';
  }

  return 'none';
}

export function getSecondaryMainIslandCoastlinePoints(
  steps = 96,
  paddingPx = 0
): { x: number; y: number }[] {
  const { cx, cy, rx, ry } = STORMFANG_ISLAND_ELLIPSE;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const scale = getStormfangScaleAtAngle(angle);
    pts.push({
      x: cx + Math.cos(angle) * (rx * scale + paddingPx),
      y: cy + Math.sin(angle) * (ry * scale + paddingPx),
    });
  }
  return pts;
}

export function getExpansionCoastlinePoints(
  island: 'northern' | 'southern' | 'driving',
  steps = 96,
  paddingPx = 0
): { x: number; y: number }[] {
  const ellipse =
    island === 'northern'
      ? NORTHERN_ISLAND_ELLIPSE
      : island === 'southern'
      ? SOUTHERN_ISLAND_ELLIPSE
      : DRIVING_ISLAND_ELLIPSE;
  const scaleFn =
    island === 'northern'
      ? getNorthernScaleAtAngle
      : island === 'southern'
      ? getSouthernScaleAtAngle
      : getDrivingScaleAtAngle;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const scale = scaleFn(angle);
    pts.push({
      x: ellipse.cx + Math.cos(angle) * (ellipse.rx * scale + paddingPx),
      y: ellipse.cy + Math.sin(angle) * (ellipse.ry * scale + paddingPx),
    });
  }
  return pts;
}

export function getRegionEllipse(region: RegionId) {
  switch (region) {
    case 'mist_reef':
      return {
        cx: MIST_WORLD_WIDTH / 2,
        cy: MIST_WORLD_HEIGHT / 2,
        rx: MIST_WORLD_WIDTH / 2 - MIST_MARGIN - 60,
        ry: MIST_WORLD_HEIGHT / 2 - MIST_MARGIN - 35,
      };
    case 'shadow_hollow':
      return {
        cx: SHADOW_WORLD_WIDTH / 2,
        cy: SHADOW_WORLD_HEIGHT / 2,
        rx: SHADOW_WORLD_WIDTH / 2 - SHADOW_MARGIN - 90,
        ry: SHADOW_WORLD_HEIGHT / 2 - SHADOW_MARGIN - 45,
      };
    case 'ashpeak_isle':
      return {
        cx: ASHPEAK_WORLD_WIDTH / 2,
        cy: ASHPEAK_WORLD_HEIGHT / 2,
        rx: ASHPEAK_WORLD_WIDTH / 2 - ASHPEAK_MARGIN - 90,
        ry: ASHPEAK_WORLD_HEIGHT / 2 - ASHPEAK_MARGIN - 45,
      };
    case 'emerald_jungle':
      return {
        cx: EMERALD_WORLD_WIDTH / 2,
        cy: EMERALD_WORLD_HEIGHT / 2,
        rx: EMERALD_WORLD_WIDTH / 2 - EMERALD_MARGIN - 70,
        ry: EMERALD_WORLD_HEIGHT / 2 - EMERALD_MARGIN - 40,
      };
    case 'sunken_vault':
      return {
        cx: VAULT_WORLD_WIDTH / 2,
        cy: VAULT_WORLD_HEIGHT / 2,
        rx: VAULT_WORLD_WIDTH / 2 - VAULT_MARGIN - 40,
        ry: VAULT_WORLD_HEIGHT / 2 - VAULT_MARGIN - 20,
      };
    default:
      return STARTER_ISLAND_ELLIPSE;
  }
}

export function getIslandRadiusScaleAtPoint(x: number, y: number, region: RegionId): number {
  const { cx, cy } = getRegionEllipse(region);
  const angle = Math.atan2(y - cy, x - cx);
  return getScaleAtAngleForRegion(region, angle);
}

export function getIslandNormalizedDistSq(x: number, y: number, region: RegionId = 'main'): number {
  if (region === 'main') {
    let minD = getStarterDistSq(x, y);
    if (x > 3600 && x < 8600 && y > -200 && y < 3400) {
      minD = Math.min(minD, getStormfangDistSq(x, y));
    }
    if (y < -2400) {
      minD = Math.min(minD, getNorthernDistSq(x, y));
    }
    if (y > 5000) {
      minD = Math.min(minD, getSouthernDistSq(x, y));
    }
    if (x > 7800) {
      minD = Math.min(minD, getDrivingDistSq(x, y));
    }
    return minD;
  }
  const { cx, cy, rx, ry } = getRegionEllipse(region);
  const scale = getIslandRadiusScaleAtPoint(x, y, region);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny;
}

export function getIslandCoastlinePoints(
  region: RegionId,
  steps = 120,
  paddingPx = 0
): { x: number; y: number }[] {
  const { cx, cy, rx, ry } = getRegionEllipse(region);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const scale = getScaleAtAngleForRegion(region, angle);
    pts.push({
      x: cx + Math.cos(angle) * (rx * scale + paddingPx),
      y: cy + Math.sin(angle) * (ry * scale + paddingPx),
    });
  }
  return pts;
}

export function isWaterAt(x: number, y: number, region: RegionId = 'main'): boolean {
  return getIslandNormalizedDistSq(x, y, region) > 1.0;
}

export function isShallowWaterAt(x: number, y: number, region: RegionId = 'main'): boolean {
  if (region === 'sunken_vault') return false;
  const distSq = getIslandNormalizedDistSq(x, y, region);
  return distSq > 1.0 && distSq <= 1.11;
}

export function isDeepWaterAt(x: number, y: number, region: RegionId = 'main'): boolean {
  const distSq = getIslandNormalizedDistSq(x, y, region);
  if (region === 'sunken_vault') return distSq > 1.0;
  return distSq > 1.11;
}

export function isBeachAt(x: number, y: number, region: RegionId = 'main'): boolean {
  if (region === 'sunken_vault') return false;
  const dist = getIslandNormalizedDistSq(x, y, region);
  return dist > 0.74 && dist <= 1.0;
}

function distanceToPolyline(
  x: number,
  y: number,
  pts: [number, number][]
): { dist: number; nearestX: number; nearestY: number } {
  let minDist = Infinity;
  let nearestX = pts[0][0];
  let nearestY = pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lenSq));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const d = Math.hypot(x - cx, y - cy);
    if (d < minDist) {
      minDist = d;
      nearestX = cx;
      nearestY = cy;
    }
  }
  return { dist: minDist, nearestX, nearestY };
}

export function distanceToStream(x: number, y: number): { dist: number; nearestX: number; nearestY: number } {
  const a = distanceToPolyline(x, y, MAIN_STREAM_POINTS);
  const b = distanceToPolyline(x, y, CASCADE_STREAM_POINTS);
  return a.dist <= b.dist ? a : b;
}

export function isNearStream(x: number, y: number): boolean {
  return distanceToStream(x, y).dist <= 26;
}

export function isOnBridge(x: number, y: number, state: GameState): boolean {
  if ((state.activeRegion || 'main') !== 'main') return false;
  if (isOnMainSeaBridge(x, y) || isOnInterIslandHighway(x, y)) return true;
  for (const st of state.structures) {
    if (st.type !== 'bridge') continue;
    const def = STRUCTURES.bridge;
    if (Math.abs(x - st.x) <= def.width * 0.54 && Math.abs(y - st.y) <= def.height * 0.54) {
      return true;
    }
  }
  return false;
}

export function checkDrivingObstacleCollision(
  x: number,
  y: number,
  radius: number,
  region: RegionId = 'main'
): boolean {
  if (region !== 'main' || x < 9000) return false;
  for (const obs of DRIVING_COVER_STRUCTURES) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const maxSpan = Math.max(obs.width, obs.depth) * 0.72 + radius;
    if (Math.abs(dx) > maxSpan || Math.abs(dy) > maxSpan) continue;
    const rot = obs.rotation || 0;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (Math.abs(lx) < obs.width * 0.5 + radius && Math.abs(ly) < obs.depth * 0.5 + radius) {
      return true;
    }
  }
  return false;
}

export function checkObstacleProjectileHit(
  x: number,
  y: number,
  z = 0,
  region: RegionId = 'main'
): boolean {
  if (region !== 'main' || x < 9000) return false;
  for (const obs of DRIVING_COVER_STRUCTURES) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const maxSpan = Math.max(obs.width, obs.depth) * 0.72 + 8;
    if (Math.abs(dx) > maxSpan || Math.abs(dy) > maxSpan) continue;
    if (z > obs.height * 0.05 + 0.8) continue;
    const rot = obs.rotation || 0;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (Math.abs(lx) < obs.width * 0.5 + 4 && Math.abs(ly) < obs.depth * 0.5 + 4) {
      return true;
    }
  }
  return false;
}

export function isSwimmingAt(x: number, y: number, state: GameState): boolean {
  const region = state.activeRegion || 'main';
  if (isOnBridge(x, y, state)) return false;
  if (isShallowWaterAt(x, y, region)) return true;
  if (region === 'main' && x > 1800 && x < 3100 && y > 650 && y < 1600 && isNearStream(x, y)) return true;
  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (node.type === 'fresh_pond') {
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= (node.radius * 0.62) * (node.radius * 0.62)) {
        return true;
      }
    }
  }
  return false;
}

export function isInSwampPool(x: number, y: number, state: GameState): boolean {
  if (isOnBridge(x, y, state)) return false;
  const region = state.activeRegion || 'main';
  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.type !== 'swamp_pool' || node.hp <= 0) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= (node.radius * 0.85) * (node.radius * 0.85)) {
      return true;
    }
  }
  return false;
}

export function getNearbyLavaVent(x: number, y: number, state: GameState): boolean {
  const region = state.activeRegion || 'main';
  if (region !== 'ashpeak_isle') return false;
  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.type !== 'lava_vent' || node.hp <= 0) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= (node.radius * 0.72) * (node.radius * 0.72)) {
      return true;
    }
  }
  return false;
}

export const BOAT_BOARD_RANGE = 148;
export const BOAT_MAX_SPEED = 420; // game units/sec (= 25.2 knots)
export const BOAT_SPEED_TO_KNOTS = 0.06;
export const BOAT_OCEAN_MIN_X = MAIN_OCEAN_BOUNDS.minX;
export const BOAT_OCEAN_MAX_X = MAIN_OCEAN_BOUNDS.maxX;
export const BOAT_OCEAN_MIN_Y = MAIN_OCEAN_BOUNDS.minY;
export const BOAT_OCEAN_MAX_Y = MAIN_OCEAN_BOUNDS.maxY;

export function getOceanBoundsForRegion(region: RegionId) {
  if (region === 'main') return MAIN_OCEAN_BOUNDS;
  const w =
    region === 'mist_reef'
      ? MIST_WORLD_WIDTH
      : region === 'shadow_hollow'
      ? SHADOW_WORLD_WIDTH
      : region === 'ashpeak_isle'
      ? ASHPEAK_WORLD_WIDTH
      : region === 'emerald_jungle'
      ? EMERALD_WORLD_WIDTH
      : VAULT_WORLD_WIDTH;
  const h =
    region === 'mist_reef'
      ? MIST_WORLD_HEIGHT
      : region === 'shadow_hollow'
      ? SHADOW_WORLD_HEIGHT
      : region === 'ashpeak_isle'
      ? ASHPEAK_WORLD_HEIGHT
      : region === 'emerald_jungle'
      ? EMERALD_WORLD_HEIGHT
      : VAULT_WORLD_HEIGHT;
  return {
    minX: -900,
    maxX: w + 900,
    minY: -900,
    maxY: h + 900,
  };
}

export function getNearestBoardableBoat(
  px: number,
  py: number,
  state: GameState
): { boat: BoatState; dist: number } | null {
  const region = state.activeRegion || 'main';
  if (region === 'sunken_vault') return null;
  if ((state.player.boatMode || 'on_foot') !== 'on_foot') return null;
  if ((state.player.vehicleMode || 'on_foot') !== 'on_foot') return null;
  if ((state.player.floor || 0) > 0) return null;
  const boats = state.boats || [];
  let best: { boat: BoatState; dist: number } | null = null;
  for (const b of boats) {
    if ((b.region || 'main') !== region) continue;
    const d = Math.hypot(b.x - px, b.y - py);
    if (d <= BOAT_BOARD_RANGE && (!best || d < best.dist)) {
      best = { boat: b, dist: d };
    }
  }
  return best;
}

export function checkBoatCollision(
  x: number,
  y: number,
  boatId: string,
  allBoats: BoatState[],
  region: RegionId = 'main',
  hullRadius = 38
): boolean {
  if (getIslandNormalizedDistSq(x, y, region) < 1.028) return true;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    if (
      getIslandNormalizedDistSq(x + Math.cos(ang) * hullRadius, y + Math.sin(ang) * hullRadius, region) <
      1.018
    ) {
      return true;
    }
  }
  if (region === 'main') {
    if (
      x >= MAIN_SEA_BRIDGE.xMin - 40 &&
      x <= MAIN_SEA_BRIDGE.xMax + 40 &&
      Math.abs(y - MAIN_SEA_BRIDGE.yCenter) <= MAIN_SEA_BRIDGE.halfWidth + hullRadius
    ) {
      return true;
    }
    if (
      y >= INTER_ISLAND_HIGHWAY.northShoreY + 25 &&
      y <= INTER_ISLAND_HIGHWAY.starterShoreY - 20 &&
      Math.abs(x - INTER_ISLAND_HIGHWAY.xCenter) <= INTER_ISLAND_HIGHWAY.halfWidth + hullRadius
    ) {
      return true;
    }
    if (getPalaceAt(x, y)) return true;
  }
  for (const other of allBoats) {
    if (other.id === boatId) continue;
    if ((other.region || 'main') !== region) continue;
    if (Math.hypot(x - other.x, y - other.y) < 88) return true;
  }
  return false;
}

export function stepBoatPhysics(
  boat: BoatState,
  allBoats: BoatState[],
  steerInput: number,
  throttleInput: number,
  dt: number,
  region: RegionId = 'main'
): BoatState {
  const isDriven = boat.occupant === 'player';
  const kindMaxMult =
    boat.kind === 'gunboat'
      ? 1.15
      : boat.kind === 'catamaran'
      ? 1.1
      : boat.kind === 'schooner'
      ? 1.05
      : boat.kind === 'cruiser'
      ? 1.0
      : 0.92;
  const maxBoatSpd = BOAT_MAX_SPEED * kindMaxMult;

  let targetSpeed = isDriven ? boat.targetSpeed : 0;
  if (isDriven && Math.abs(throttleInput) > 0.15) {
    targetSpeed = Math.max(0, Math.min(maxBoatSpd, targetSpeed + throttleInput * 210 * dt));
  }

  const accelRate = targetSpeed >= boat.speed ? 155 : 205;
  let speed = boat.speed;
  if (speed < targetSpeed) {
    speed = Math.min(targetSpeed, speed + accelRate * dt);
  } else if (speed > targetSpeed) {
    speed = Math.max(targetSpeed, speed - accelRate * dt);
  }
  if (!isDriven && speed < 1.5) speed = 0;

  const clampedSteer = isDriven ? Math.max(-1, Math.min(1, steerInput)) : 0;
  const speedNorm = Math.min(1, speed / maxBoatSpd);
  const turnMult = boat.kind === 'outrigger' ? 1.15 : boat.kind === 'schooner' ? 0.88 : 1.0;
  const desiredTurnRate = clampedSteer * (0.48 + 0.95 * (0.25 + 0.75 * speedNorm)) * turnMult;
  const turnRate = boat.turnRate + (desiredTurnRate - boat.turnRate) * Math.min(1, dt * 6.5);
  const heading = boat.heading + turnRate * dt;

  let vx = Math.cos(heading) * speed;
  let vy = Math.sin(heading) * speed;

  const oceanBounds = getOceanBoundsForRegion(region);
  const margin = 420;
  if (boat.x < oceanBounds.minX + margin && vx < 0) {
    const push = Math.max(0, 1 - (boat.x - oceanBounds.minX) / margin);
    vx *= 1 - push;
  } else if (boat.x > oceanBounds.maxX - margin && vx > 0) {
    const push = Math.max(0, 1 - (oceanBounds.maxX - boat.x) / margin);
    vx *= 1 - push;
  }
  if (boat.y < oceanBounds.minY + margin && vy < 0) {
    const push = Math.max(0, 1 - (boat.y - oceanBounds.minY) / margin);
    vy *= 1 - push;
  } else if (boat.y > oceanBounds.maxY - margin && vy > 0) {
    const push = Math.max(0, 1 - (oceanBounds.maxY - boat.y) / margin);
    vy *= 1 - push;
  }

  let nx = boat.x;
  let ny = boat.y;
  let collided = false;

  const candX = Math.max(oceanBounds.minX, Math.min(oceanBounds.maxX, boat.x + vx * dt));
  const candY = Math.max(oceanBounds.minY, Math.min(oceanBounds.maxY, boat.y + vy * dt));

  if (!checkBoatCollision(candX, boat.y, boat.id, allBoats, region)) {
    nx = candX;
  } else {
    collided = true;
  }
  if (!checkBoatCollision(nx, candY, boat.id, allBoats, region)) {
    ny = candY;
  } else {
    collided = true;
  }

  if (collided) {
    speed *= Math.max(0.35, 1 - dt * 5.0);
  }

  return {
    ...boat,
    x: nx,
    y: ny,
    heading,
    speed,
    targetSpeed,
    turnRate,
  };
}

export function findSafeBoatExitSpot(
  boat: BoatState,
  state: GameState
): { x: number; y: number; inOceanWater: boolean } {
  const region = boat.region || state.activeRegion || 'main';
  const oceanBounds = getOceanBoundsForRegion(region);
  const radii = [56, 78, 104, 132, 162];
  const baseAngle = boat.heading;
  const angleOffsets = [
    Math.PI * 0.5,
    -Math.PI * 0.5,
    Math.PI * 0.3,
    -Math.PI * 0.3,
    Math.PI * 0.72,
    -Math.PI * 0.72,
    0,
    Math.PI,
  ];

  for (const r of radii) {
    for (const off of angleOffsets) {
      const a = baseAngle + off;
      const cx = boat.x + Math.cos(a) * r;
      const cy = boat.y + Math.sin(a) * r;
      if (!isWaterAt(cx, cy, region) && !checkPlayerCollision(cx, cy, state, 18, true, 0)) {
        return { x: cx, y: cy, inOceanWater: false };
      }
    }
  }
  for (const r of radii) {
    for (const off of angleOffsets) {
      const a = baseAngle + off;
      const cx = boat.x + Math.cos(a) * r;
      const cy = boat.y + Math.sin(a) * r;
      if (!checkPlayerCollision(cx, cy, state, 18, true, 0)) {
        return { x: cx, y: cy, inOceanWater: false };
      }
    }
  }
  const diveAngle = baseAngle - Math.PI * 0.5;
  return {
    x: Math.max(oceanBounds.minX + 120, Math.min(oceanBounds.maxX - 120, boat.x + Math.cos(diveAngle) * 52)),
    y: Math.max(oceanBounds.minY + 120, Math.min(oceanBounds.maxY - 120, boat.y + Math.sin(diveAngle) * 52)),
    inOceanWater: true,
  };
}

// ======================= VEHICLE SYSTEM (DRIVING ISLE & SURFACE) =======================

export const VEHICLE_BOARD_RANGE = 138;
export const VEHICLE_SPEED_TO_KMH = 0.24; // 540 gu/s -> 130 km/h
export const VEHICLE_GEAR_FRACTIONS = [0, 0.42, 0.64, 0.84, 1.0] as const;

export const VEHICLE_SPECS: Record<
  VehicleKind,
  { topSpeed: number; accel: number; brake: number; reverseSpeed: number; turnGrip: number; offroadRetention: number }
> = {
  buggy: { topSpeed: 500, accel: 340, brake: 480, reverseSpeed: 190, turnGrip: 1.24, offroadRetention: 0.92 },
  suv: { topSpeed: 465, accel: 270, brake: 450, reverseSpeed: 175, turnGrip: 1.0, offroadRetention: 0.88 },
  rally_car: { topSpeed: 560, accel: 390, brake: 530, reverseSpeed: 210, turnGrip: 1.18, offroadRetention: 0.84 },
  pickup: { topSpeed: 445, accel: 255, brake: 430, reverseSpeed: 170, turnGrip: 0.94, offroadRetention: 0.86 },
};

export function getNearestBoardableVehicle(
  px: number,
  py: number,
  state: GameState
): { vehicle: VehicleState; dist: number } | null {
  const region = state.activeRegion || 'main';
  if (region !== 'main') return null;
  if ((state.player.vehicleMode || 'on_foot') !== 'on_foot') return null;
  if ((state.player.boatMode || 'on_foot') !== 'on_foot') return null;
  if ((state.player.floor || 0) > 0) return null;
  const vehicles = state.vehicles || [];
  let best: { vehicle: VehicleState; dist: number } | null = null;
  for (const v of vehicles) {
    if ((v.region || 'main') !== region) continue;
    if (v.occupant !== 'none' || v.hp <= 0) continue;
    const d = Math.hypot(v.x - px, v.y - py);
    if (d <= VEHICLE_BOARD_RANGE && (!best || d < best.dist)) {
      best = { vehicle: v, dist: d };
    }
  }
  return best;
}

export function checkVehicleCollision(
  x: number,
  y: number,
  vehicleId: string,
  state: GameState,
  region: RegionId = 'main',
  hullRadius = 33
): boolean {
  const onBridge = region === 'main' && (isOnMainSeaBridge(x, y) || isOnInterIslandHighway(x, y));
  if (!onBridge && isWaterAt(x, y, region)) return true;
  if (region === 'main') {
    // Highway bridge side concrete guardrails over open ocean water
    if (
      y > INTER_ISLAND_HIGHWAY.northShoreY + 12 &&
      y < INTER_ISLAND_HIGHWAY.starterShoreY - 12 &&
      Math.abs(x - INTER_ISLAND_HIGHWAY.xCenter) < INTER_ISLAND_HIGHWAY.halfWidth + 70 &&
      Math.abs(x - INTER_ISLAND_HIGHWAY.xCenter) > INTER_ISLAND_HIGHWAY.halfWidth - hullRadius - 6
    ) {
      return true;
    }
    if (
      x > MAIN_SEA_BRIDGE.xMin + 18 &&
      x < MAIN_SEA_BRIDGE.xMax - 18 &&
      Math.abs(y - MAIN_SEA_BRIDGE.yCenter) < MAIN_SEA_BRIDGE.halfWidth + 60 &&
      Math.abs(y - MAIN_SEA_BRIDGE.yCenter) > MAIN_SEA_BRIDGE.halfWidth - hullRadius - 4
    ) {
      return true;
    }
    if (getPalaceAt(x, y)) return true;
    if (checkDrivingObstacleCollision(x, y, hullRadius, region)) return true;
  }

  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.hp <= 0) continue;
    if (
      node.type === 'berry_bush' ||
      node.type === 'herb_patch' ||
      node.type === 'ruin_relic' ||
      node.type === 'shore_dock' ||
      node.type === 'tide_pool' ||
      node.type === 'cavern_entrance' ||
      node.type === 'cavern_exit' ||
      node.type === 'swamp_pool' ||
      node.type === 'lava_vent' ||
      node.type === 'fishing_spot' ||
      node.type === 'treasure_buried' ||
      node.type === 'fresh_pond'
    ) {
      continue;
    }
    const dx = x - node.x;
    const dy = y - node.y;
    if (Math.abs(dx) > 120 || Math.abs(dy) > 120) continue;
    const minDist = hullRadius + node.radius * 0.62;
    if (dx * dx + dy * dy < minDist * minDist) return true;
  }

  for (const other of state.vehicles || []) {
    if (other.id === vehicleId || other.hp <= 0) continue;
    if (Math.hypot(x - other.x, y - other.y) < hullRadius * 1.9) return true;
  }

  return false;
}

export function stepVehiclePhysics(
  vehicle: VehicleState,
  state: GameState,
  steerInput: number,
  throttleInput: number,
  handbrake: boolean,
  dt: number,
  steeringAssist = true
): { vehicle: VehicleState; impactSpeed: number } {
  const spec = VEHICLE_SPECS[vehicle.kind] || VEHICLE_SPECS.buggy;
  const region: RegionId = vehicle.region || 'main';
  const surface = getRoadSurfaceAt(vehicle.x, vehicle.y, region);
  const surfaceFactor =
    surface === 'asphalt' ? 1.04 : surface === 'cobble' ? 0.94 : surface === 'dirt' ? Math.max(0.88, spec.offroadRetention) : spec.offroadRetention * 0.8;

  const gear = Math.max(1, Math.min(4, vehicle.maxSpeedGear || 3));
  const topFwd = spec.topSpeed * VEHICLE_GEAR_FRACTIONS[gear] * surfaceFactor;
  const topRev = -spec.reverseSpeed * surfaceFactor;

  let speed = vehicle.speed;
  if (handbrake) {
    const decel = spec.brake * 1.45 * dt;
    if (Math.abs(speed) <= decel) speed = 0;
    else speed -= Math.sign(speed) * decel;
  } else if (throttleInput > 0.08) {
    if (speed < 0) {
      speed = Math.min(topFwd, speed + spec.brake * dt);
    } else {
      speed = Math.min(topFwd, speed + throttleInput * spec.accel * surfaceFactor * dt);
    }
  } else if (throttleInput < -0.08) {
    if (speed > 14) {
      speed = Math.max(0, speed - Math.abs(throttleInput) * spec.brake * dt);
    } else {
      speed = Math.max(topRev, speed + throttleInput * spec.accel * 0.72 * dt);
    }
  } else {
    // Natural rolling resistance
    const drag = (surface === 'asphalt' ? 78 : 135) * dt;
    if (Math.abs(speed) <= drag) speed = 0;
    else speed -= Math.sign(speed) * drag;
  }

  const speedFactor = Math.abs(speed) / spec.topSpeed;
  const maxSteer = steeringAssist ? Math.max(0.28, 0.58 - speedFactor * 0.24) : 0.56;
  const targetSteer = Math.max(-1, Math.min(1, steerInput)) * maxSteer;
  const steerAngle = vehicle.steerAngle + (targetSteer - vehicle.steerAngle) * Math.min(1, dt * 9.5);

  // Ackermann turn rate: proportional to forward/reverse speed so wheels grip cleanly
  const turnSign = speed >= -2 ? 1 : -1;
  const effectiveSpeedRatio = Math.min(1.0, Math.abs(speed) / 210);
  const driftBonus = handbrake && Math.abs(speed) > 90 ? 1.42 : 1.0;
  const yawRate = steerAngle * spec.turnGrip * 2.55 * effectiveSpeedRatio * turnSign * driftBonus;
  const heading = vehicle.heading + yawRate * dt;

  const vx = Math.cos(heading) * speed;
  const vy = Math.sin(heading) * speed;

  let nx = vehicle.x;
  let ny = vehicle.y;
  let impactSpeed = 0;

  const candX = vehicle.x + vx * dt;
  const candY = vehicle.y + vy * dt;

  if (!checkVehicleCollision(candX, vehicle.y, vehicle.id, state, region)) {
    nx = candX;
  } else {
    impactSpeed = Math.max(impactSpeed, Math.abs(speed));
  }
  if (!checkVehicleCollision(nx, candY, vehicle.id, state, region)) {
    ny = candY;
  } else {
    impactSpeed = Math.max(impactSpeed, Math.abs(speed));
  }

  if (impactSpeed > 0) {
    speed *= -0.22;
  }

  return {
    vehicle: {
      ...vehicle,
      x: nx,
      y: ny,
      heading,
      speed,
      steerAngle,
      hitFlash: Math.max(0, (vehicle.hitFlash || 0) - dt),
    },
    impactSpeed,
  };
}

export function findSafeVehicleExitSpot(
  vehicle: VehicleState,
  state: GameState
): { x: number; y: number } {
  const region: RegionId = vehicle.region || state.activeRegion || 'main';
  const offsets = [
    -Math.PI * 0.5,
    Math.PI * 0.5,
    -Math.PI * 0.75,
    Math.PI * 0.75,
    Math.PI,
    0,
  ];
  for (const r of [56, 78, 102]) {
    for (const off of offsets) {
      const ang = vehicle.heading + off;
      const cx = vehicle.x + Math.cos(ang) * r;
      const cy = vehicle.y + Math.sin(ang) * r;
      if (!isWaterAt(cx, cy, region) && !checkPlayerCollision(cx, cy, state, 18, true, 0)) {
        return { x: cx, y: cy };
      }
    }
  }
  return { x: vehicle.x, y: vehicle.y - 58 };
}

export function stepEnemyVehicleAI(
  vehicle: VehicleState,
  state: GameState,
  dt: number,
  settings: GameSettings
): {
  vehicle: VehicleState;
  spawnedProjectile: Projectile | null;
} {
  if (vehicle.occupant !== 'enemy') {
    return { vehicle, spawnedProjectile: null };
  }

  if (vehicle.hp <= 0) {
    const rem = (vehicle.respawnTimer ?? 42) - dt;
    if (rem <= 0) {
      return {
        vehicle: {
          ...vehicle,
          x: vehicle.homeX,
          y: vehicle.homeY,
          speed: 0,
          steerAngle: 0,
          hp: vehicle.maxHp,
          respawnTimer: 0,
          aiMode: 'patrol',
          hitFlash: 0,
        },
        spawnedProjectile: null,
      };
    }
    return {
      vehicle: { ...vehicle, respawnTimer: rem, speed: 0 },
      spawnedProjectile: null,
    };
  }

  const px = state.player.x;
  const py = state.player.y;
  const distToPlayer = Math.hypot(px - vehicle.x, py - vehicle.y);

  // Only actively simulate when player is within ~5200 gu (~260m)
  if (distToPlayer > 5200) {
    return { vehicle, spawnedProjectile: null };
  }

  const aggMode = settings.roadTrafficAggression || 'standard';
  const detectRange = aggMode === 'intense' ? 1950 : aggMode === 'calm' ? 1150 : 1550;
  const shootRange = aggMode === 'intense' ? 820 : aggMode === 'calm' ? 560 : 690;
  const playerOnDrivingIsle = getSurfaceIslandIdAt(px, py) === 'driving' || distToPlayer < detectRange;

  let aiMode: 'patrol' | 'pursuit' | 'ram' = vehicle.aiMode || 'patrol';
  if (playerOnDrivingIsle && distToPlayer < detectRange) {
    aiMode = distToPlayer < 420 && vehicle.kind === 'suv' ? 'ram' : 'pursuit';
  } else {
    aiMode = 'patrol';
  }

  let targetX = vehicle.homeX;
  let targetY = vehicle.homeY;
  let patrolIndex = vehicle.patrolIndex || 0;

  if (aiMode === 'patrol' && vehicle.patrolPoints && vehicle.patrolPoints.length > 0) {
    const wp = vehicle.patrolPoints[patrolIndex % vehicle.patrolPoints.length];
    targetX = wp[0];
    targetY = wp[1];
    if (Math.hypot(targetX - vehicle.x, targetY - vehicle.y) < 170) {
      patrolIndex = (patrolIndex + 1) % vehicle.patrolPoints.length;
    }
  } else if (aiMode === 'pursuit') {
    // Circle/orbit target offset slightly so interceptors shoot smoothly without constantly dead-stopping
    const orbitAng = Math.atan2(vehicle.y - py, vehicle.x - px) + 0.55;
    const desiredOrbit = vehicle.kind === 'buggy' ? 280 : 340;
    targetX = px + Math.cos(orbitAng) * desiredOrbit;
    targetY = py + Math.sin(orbitAng) * desiredOrbit;
  } else {
    targetX = px;
    targetY = py;
  }

  const desiredAng = Math.atan2(targetY - vehicle.y, targetX - vehicle.x);
  let angDiff = desiredAng - vehicle.heading;
  while (angDiff > Math.PI) angDiff -= Math.PI * 2;
  while (angDiff < -Math.PI) angDiff += Math.PI * 2;

  const steerInput = Math.max(-1, Math.min(1, angDiff * 1.9));
  let throttleInput = aiMode === 'patrol' ? 0.56 : Math.abs(angDiff) > 1.75 ? 0.35 : 0.85;
  if (aggMode === 'calm' && aiMode !== 'patrol') throttleInput *= 0.78;
  // Back away briefly if blocked head-on
  if (Math.abs(vehicle.speed) < 10 && Math.abs(angDiff) > 1.8 && distToPlayer < 400) {
    throttleInput = -0.65;
  }

  const stepped = stepVehiclePhysics(vehicle, state, steerInput, throttleInput, false, dt, true);
  let shootCd = Math.max(0, (vehicle.shootCooldown ?? 1.0) - dt);
  let spawnedProjectile: Projectile | null = null;

  if (aiMode !== 'patrol' && distToPlayer <= shootRange && shootCd <= 0) {
    const aimAng = Math.atan2(py - stepped.vehicle.y, px - stepped.vehicle.x) + (Math.random() - 0.5) * 0.14;
    const pSpd = 690;
    const dmgBase = settings.difficulty === 'easy' ? 7 : settings.difficulty === 'hard' ? 13 : settings.difficulty === 'nightmare' ? 17 : 10;
    spawnedProjectile = {
      id: `vproj_${Date.now()}_${Math.random()}`,
      x: stepped.vehicle.x + Math.cos(aimAng) * 34,
      y: stepped.vehicle.y + Math.sin(aimAng) * 34,
      vx: Math.cos(aimAng) * pSpd,
      vy: Math.sin(aimAng) * pSpd,
      damage: dmgBase,
      fromPlayer: false,
      color: '#fb923c',
      life: 1.35,
      kind: 'bullet',
    };
    shootCd = aggMode === 'intense' ? 0.92 : aggMode === 'calm' ? 1.25 : 1.0;
  }

  return {
    vehicle: {
      ...stepped.vehicle,
      aiMode,
      patrolIndex,
      shootCooldown: shootCd,
    },
    spawnedProjectile,
  };
}

export function createCompanionForPlayer(x: number, y: number): CompanionState {
  return {
    x: x - 45,
    y: y + 35,
    facingX: 0,
    facingY: 1,
    hp: 100,
    maxHp: 100,
    walkPhase: 0,
    shootTimer: 0,
    reloadTimer: 0,
    mag: 15,
    maxMag: 15,
    muzzleFlash: 0,
    hurtFlash: 0,
    mode: 'follow',
    recoverTimer: 0,
    targetId: null,
    targetKind: null,
    inBoatId: null,
    inVehicleId: null,
  };
}

export function stepCompanionAI(
  state: GameState,
  settings: GameSettings,
  dt: number
): {
  companion: CompanionState;
  spawnedProjectile: Projectile | null;
  firedShot: boolean;
  startedReload: boolean;
} {
  const region = state.activeRegion || 'main';
  const px = state.player.x;
  const py = state.player.y;
  let comp: CompanionState = state.companion
    ? { ...state.companion }
    : createCompanionForPlayer(px, py);

  comp.muzzleFlash = Math.max(0, comp.muzzleFlash - dt * 6);
  comp.hurtFlash = Math.max(0, comp.hurtFlash - dt * 4);
  comp.shootTimer = Math.max(0, comp.shootTimer - dt);

  if (comp.reloadTimer > 0) {
    comp.reloadTimer = Math.max(0, comp.reloadTimer - dt);
    if (comp.reloadTimer === 0) {
      comp.mag = comp.maxMag;
    }
  }

  if (comp.recoverTimer > 0) {
    comp.recoverTimer = Math.max(0, comp.recoverTimer - dt);
    if (comp.recoverTimer === 0) {
      comp.hp = comp.maxHp;
    }
  }

  // 1. Reliable Boat Boarding & Exit Sync
  const playerBoatMode = state.player.boatMode || 'on_foot';
  if ((playerBoatMode === 'driving' || playerBoatMode === 'boarding') && state.player.boatId) {
    const boat = (state.boats || []).find((b) => b.id === state.player.boatId);
    if (boat) {
      const sideAng = boat.heading - Math.PI * 0.55;
      comp.inBoatId = boat.id;
      comp.inVehicleId = null;
      comp.x = boat.x + Math.cos(sideAng) * 16;
      comp.y = boat.y + Math.sin(sideAng) * 16;
      comp.facingX = Math.cos(boat.heading);
      comp.facingY = Math.sin(boat.heading);
      comp.walkPhase = 0;
    }
  } else if (comp.inBoatId) {
    const exitedBoat = (state.boats || []).find((b) => b.id === comp.inBoatId);
    comp.inBoatId = null;
    if (exitedBoat) {
      const spot = findSafeBoatExitSpot(exitedBoat, state);
      const offsetX = spot.x - state.player.facingX * 42;
      const offsetY = spot.y - state.player.facingY * 42;
      if (!checkPlayerCollision(offsetX, offsetY, state, 16, true, state.player.floor || 0)) {
        comp.x = offsetX;
        comp.y = offsetY;
      } else {
        comp.x = spot.x;
        comp.y = spot.y;
      }
    } else {
      comp.x = px - state.player.facingX * 48;
      comp.y = py - state.player.facingY * 48;
    }
  }

  // 2. Reliable Vehicle Entry & Exit Sync
  const playerVehicleMode = state.player.vehicleMode || 'on_foot';
  if (playerVehicleMode === 'driving_car' && state.player.vehicleId) {
    const veh = (state.vehicles || []).find((v) => v.id === state.player.vehicleId);
    if (veh) {
      comp.inVehicleId = veh.id;
      comp.inBoatId = null;
      comp.x = veh.x;
      comp.y = veh.y;
      comp.facingX = Math.cos(veh.heading);
      comp.facingY = Math.sin(veh.heading);
      comp.walkPhase = 0;
      comp.mode = 'vehicle';
      return { companion: comp, spawnedProjectile: null, firedShot: false, startedReload: false };
    }
  } else if (comp.inVehicleId) {
    const exitedVeh = (state.vehicles || []).find((v) => v.id === comp.inVehicleId);
    comp.inVehicleId = null;
    if (exitedVeh) {
      const altAngle = exitedVeh.heading + Math.PI * 0.5;
      const candX = exitedVeh.x + Math.cos(altAngle) * 58;
      const candY = exitedVeh.y + Math.sin(altAngle) * 58;
      if (!isWaterAt(candX, candY, region) && !checkPlayerCollision(candX, candY, state, 16, true, 0)) {
        comp.x = candX;
        comp.y = candY;
      } else {
        const spot = findSafeVehicleExitSpot(exitedVeh, state);
        comp.x = spot.x;
        comp.y = spot.y;
      }
    } else {
      comp.x = px - state.player.facingX * 52;
      comp.y = py - state.player.facingY * 52;
    }
  }

  // 3. Anti-stuck & Leash Snap behind player if too far away or caught in deep sea
  if (!comp.inBoatId && !comp.inVehicleId) {
    const distFromPlayer = Math.hypot(px - comp.x, py - comp.y);
    const companionInDeepSea = region === 'main' && !isOnBridge(comp.x, comp.y, state) && isDeepWaterAt(comp.x, comp.y, 'main');
    const playerOnLand = region !== 'main' || isOnBridge(px, py, state) || !isDeepWaterAt(px, py, 'main');
    if (distFromPlayer > 460 || (companionInDeepSea && playerOnLand)) {
      const behindX = px - state.player.facingX * 56;
      const behindY = py - state.player.facingY * 56;
      if (!checkPlayerCollision(behindX, behindY, state, 16, true, state.player.floor || 0)) {
        comp.x = behindX;
        comp.y = behindY;
      } else {
        comp.x = px;
        comp.y = py;
      }
    }
  }

  // 4. Target Detection: hostile enemies + enemy vehicles (NEVER player or animals)
  const effectiveDark = getEffectiveDarkness(state.timeOfDay, region, state.weather);
  const detectRange = 760;
  let bestTarget: { id: string; kind: 'enemy' | 'vehicle'; x: number; y: number; dist: number } | null = null;

  for (const en of state.enemies) {
    if ((en.region || 'main') !== region) continue;
    if (en.hp <= 0 || en.respawnTimer > 0) continue;
    if (en.nightOnly && !effectiveDark.isNight) continue;
    const d = Math.hypot(en.x - comp.x, en.y - comp.y);
    if (d <= detectRange && (!bestTarget || d < bestTarget.dist)) {
      bestTarget = { id: en.id, kind: 'enemy', x: en.x, y: en.y, dist: d };
    }
  }

  if (region === 'main') {
    for (const veh of state.vehicles || []) {
      if ((veh.region || 'main') !== 'main') continue;
      if (veh.occupant !== 'enemy' || veh.hp <= 0) continue;
      const d = Math.hypot(veh.x - comp.x, veh.y - comp.y);
      if (d <= detectRange && (!bestTarget || d < bestTarget.dist)) {
        bestTarget = { id: veh.id, kind: 'vehicle', x: veh.x, y: veh.y, dist: d };
      }
    }
  }

  if (!bestTarget && comp.hp < comp.maxHp && comp.recoverTimer <= 0) {
    comp.hp = Math.min(comp.maxHp, comp.hp + 4.5 * dt);
  }

  // 5. Movement: follow behind player (or flank during active combat) when on foot
  if (!comp.inBoatId && !comp.inVehicleId && comp.recoverTimer <= 0) {
    const faceLen = Math.hypot(state.player.facingX, state.player.facingY) || 1;
    const fx = state.player.facingX / faceLen;
    const fy = state.player.facingY / faceLen;
    const followDist = 66;
    const sideOffset = bestTarget ? 34 : 18;
    const slotX = px - fx * followDist - fy * sideOffset;
    const slotY = py - fy * followDist + fx * sideOffset;

    const toSlotX = slotX - comp.x;
    const toSlotY = slotY - comp.y;
    const slotDist = Math.hypot(toSlotX, toSlotY);

    if (slotDist > 16) {
      const moveSpeed = slotDist > 210 ? 275 : slotDist > 90 ? 215 : 165;
      const vx = (toSlotX / slotDist) * moveSpeed;
      const vy = (toSlotY / slotDist) * moveSpeed;
      const playerFloor = state.player.floor || 0;
      const nextX = comp.x + vx * dt;
      const nextY = comp.y + vy * dt;

      let moved = false;
      if (!checkPlayerCollision(nextX, comp.y, state, 16, true, playerFloor)) {
        comp.x = nextX;
        moved = true;
      }
      if (!checkPlayerCollision(comp.x, nextY, state, 16, true, playerFloor)) {
        comp.y = nextY;
        moved = true;
      }
      if (moved) {
        comp.walkPhase += dt * (moveSpeed > 210 ? 11.5 : 8.2);
      } else if (slotDist > 180) {
        // Gentle step around obstacles toward player
        const toPlayerX = px - comp.x;
        const toPlayerY = py - comp.y;
        const pDist = Math.hypot(toPlayerX, toPlayerY) || 1;
        const altX = comp.x + (toPlayerX / pDist) * 140 * dt;
        const altY = comp.y + (toPlayerY / pDist) * 140 * dt;
        if (!checkPlayerCollision(altX, comp.y, state, 15, true, playerFloor)) comp.x = altX;
        if (!checkPlayerCollision(comp.x, altY, state, 15, true, playerFloor)) comp.y = altY;
      }
      if (!bestTarget) {
        comp.facingX = toSlotX / slotDist;
        comp.facingY = toSlotY / slotDist;
      }
    } else if (!bestTarget) {
      comp.facingX = fx;
      comp.facingY = fy;
    }
  }

  // 6. Combat Shooting (~1 shot per second)
  let spawnedProjectile: Projectile | null = null;
  let firedShot = false;
  let startedReload = false;

  if (comp.inBoatId) {
    comp.mode = 'boat';
  } else if (comp.recoverTimer > 0) {
    comp.mode = 'follow';
  } else if (bestTarget) {
    comp.mode = 'combat';
    comp.targetId = bestTarget.id;
    comp.targetKind = bestTarget.kind;
    const dx = bestTarget.x - comp.x;
    const dy = bestTarget.y - comp.y;
    const len = Math.hypot(dx, dy) || 1;
    comp.facingX = dx / len;
    comp.facingY = dy / len;

    if (comp.reloadTimer <= 0 && comp.shootTimer <= 0) {
      if (comp.mag <= 0) {
        comp.reloadTimer = 1.2;
        startedReload = true;
      } else {
        const aimAng = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.045;
        const bulletSpd = 820;
        const dmgScale = settings.difficulty === 'easy' ? 28 : settings.difficulty === 'hard' ? 24 : 26;
        spawnedProjectile = {
          id: `cproj_${Date.now()}_${Math.random()}`,
          x: comp.x + Math.cos(aimAng) * 26,
          y: comp.y + Math.sin(aimAng) * 26,
          vx: Math.cos(aimAng) * bulletSpd,
          vy: Math.sin(aimAng) * bulletSpd,
          damage: dmgScale,
          fromPlayer: true,
          color: '#fde047',
          life: 1.25,
          kind: 'bullet',
          z: state.player.elevation || 0,
        };
        comp.mag -= 1;
        comp.shootTimer = 1.0; // ~1 shot per second
        comp.muzzleFlash = 1.0;
        firedShot = true;
        if (comp.mag <= 0) {
          comp.reloadTimer = 1.2;
          startedReload = true;
        }
      }
    }
  } else {
    comp.mode = 'follow';
    comp.targetId = null;
    comp.targetKind = null;
  }

  return { companion: comp, spawnedProjectile, firedShot, startedReload };
}

export function checkPlayerCollision(
  x: number,
  y: number,
  state: GameState,
  radius = 18,
  allowShallowSwim = true,
  floorOverride?: number
): boolean {
  const region = state.activeRegion || 'main';
  const onBridge = isOnBridge(x, y, state);
  const alreadyInDeepSea = region === 'main' && isDeepWaterAt(state.player.x, state.player.y, 'main');
  if (!onBridge) {
    if (alreadyInDeepSea && allowShallowSwim) {
      if (
        x < BOAT_OCEAN_MIN_X + 80 ||
        x > BOAT_OCEAN_MAX_X - 80 ||
        y < BOAT_OCEAN_MIN_Y + 80 ||
        y > BOAT_OCEAN_MAX_Y - 80
      ) {
        return true;
      }
    } else if (allowShallowSwim ? isDeepWaterAt(x, y, region) : isWaterAt(x, y, region)) {
      return true;
    }
  } else if (region === 'main') {
    // Keep foot traffic safely inside over-water highway/bridge guardrails
    if (
      y > INTER_ISLAND_HIGHWAY.northShoreY + 12 &&
      y < INTER_ISLAND_HIGHWAY.starterShoreY - 12 &&
      Math.abs(x - INTER_ISLAND_HIGHWAY.xCenter) > INTER_ISLAND_HIGHWAY.halfWidth - radius - 8
    ) {
      return true;
    }
    if (
      x > MAIN_SEA_BRIDGE.xMin + 18 &&
      x < MAIN_SEA_BRIDGE.xMax - 18 &&
      Math.abs(y - MAIN_SEA_BRIDGE.yCenter) > MAIN_SEA_BRIDGE.halfWidth - radius - 4
    ) {
      return true;
    }
  }

  if (checkDrivingObstacleCollision(x, y, radius, region)) {
    return true;
  }

  const activeFloor = floorOverride ?? (state.player.floor || 0);
  if (checkPalaceCollision(x, y, activeFloor, radius, region)) {
    return true;
  }

  for (const node of state.nodes) {
    if ((node.region || 'main') !== region) continue;
    if (
      node.hp <= 0 ||
      node.type === 'berry_bush' ||
      node.type === 'herb_patch' ||
      node.type === 'ruin_relic' ||
      node.type === 'shore_dock' ||
      node.type === 'tide_pool' ||
      node.type === 'cavern_entrance' ||
      node.type === 'cavern_exit' ||
      node.type === 'swamp_pool' ||
      node.type === 'lava_vent' ||
      node.type === 'fishing_spot' ||
      node.type === 'treasure_buried' ||
      node.type === 'fresh_pond'
    ) {
      continue;
    }
    const dx = x - node.x;
    const dy = y - node.y;
    if (Math.abs(dx) > 140 || Math.abs(dy) > 140) continue;
    const effectiveRadius =
      node.type === 'waterfall' ? node.radius * 0.42 : node.type === 'waystone' ? node.radius * 0.55 : node.radius * 0.72;
    const minDist = radius + effectiveRadius;
    if (dx * dx + dy * dy < minDist * minDist) return true;
  }

  if (region === 'main') {
    for (const st of state.structures) {
      if (st.type === 'farm' || st.type === 'bridge') continue;
      const def = STRUCTURES[st.type];
      const halfW = def.width * 0.42;
      const halfH = def.height * 0.36;
      if (Math.abs(x - st.x) < halfW + radius && Math.abs(y - st.y) < halfH + radius) {
        return true;
      }
    }
    for (const veh of state.vehicles || []) {
      if (veh.hp <= 0 || veh.occupant === 'player') continue;
      if (Math.abs(x - veh.x) > 85 || Math.abs(y - veh.y) > 85) continue;
      if (Math.hypot(x - veh.x, y - veh.y) < radius + 30) return true;
    }
  }

  return false;
}

export function canPlaceStructure(
  type: StructureType,
  x: number,
  y: number,
  state: GameState
): { valid: boolean; reason: string } {
  const region = state.activeRegion || 'main';
  if (region !== 'main') {
    return { valid: false, reason: 'Base building is only on Starter Island' };
  }

  const def = STRUCTURES[type];

  for (const cost of def.costs) {
    if ((state.inventory[cost.itemId] || 0) < cost.qty) {
      return { valid: false, reason: `Need ${cost.qty} ${ITEMS[cost.itemId].name}` };
    }
  }

  if (type === 'bridge') {
    if (isDeepWaterAt(x, y, 'main')) {
      return { valid: false, reason: 'Blocked • Too deep for Timber Deck' };
    }
  } else {
    if (
      isWaterAt(x, y, 'main') ||
      isWaterAt(x - def.width / 2, y, 'main') ||
      isWaterAt(x + def.width / 2, y, 'main') ||
      isWaterAt(x, y - def.height / 2, 'main') ||
      isWaterAt(x, y + def.height / 2, 'main')
    ) {
      return { valid: false, reason: 'Blocked • Cannot build in ocean' };
    }
    if (isNearStream(x, y)) {
      return { valid: false, reason: 'Blocked • Cannot build inside stream' };
    }
  }

  if (getPalaceAt(x, y)) {
    return { valid: false, reason: 'Blocked • Royal Palace Grounds' };
  }

  if (type !== 'farm' && type !== 'bridge') {
    const pdx = Math.abs(x - state.player.x);
    const pdy = Math.abs(y - state.player.y);
    if (pdx < def.width * 0.48 && pdy < def.height * 0.48) {
      return { valid: false, reason: 'Blocked • Move slightly away from spot' };
    }
  }

  for (const node of state.nodes) {
    if ((node.region || 'main') !== 'main' || node.hp <= 0) continue;
    if (type === 'bridge' && (node.type === 'swamp_pool' || node.type === 'fresh_pond' || node.type === 'tide_pool')) {
      continue;
    }
    const dx = Math.abs(x - node.x);
    const dy = Math.abs(y - node.y);
    if (dx < def.width * 0.5 + node.radius && dy < def.height * 0.5 + node.radius) {
      return { valid: false, reason: 'Blocked • Overlaps Tree, Rock, or Water' };
    }
  }

  for (const st of state.structures) {
    const oDef = STRUCTURES[st.type];
    if (
      Math.abs(x - st.x) < (def.width + oDef.width) * 0.48 &&
      Math.abs(y - st.y) < (def.height + oDef.height) * 0.48
    ) {
      return { valid: false, reason: 'Blocked • Overlaps existing structure' };
    }
  }

  return { valid: true, reason: 'Clear Ground • Ready to Build' };
}

export function grantXp(
  state: GameState,
  amount: number
): { state: GameState; leveledUpTo: number | null } {
  let xp = state.player.xp + amount;
  let level = state.player.level;
  let xpToNext = state.player.xpToNext;
  let skillPoints = state.player.skillPoints;
  let leveledUpTo: number | null = null;

  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    xpToNext = Math.round(xpToNext * 1.35);
    skillPoints += 1;
    leveledUpTo = level;
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        xp,
        level,
        xpToNext,
        skillPoints,
      },
    },
    leveledUpTo,
  };
}

export function getAchievementProgress(def: AchievementDef, state: GameState): number {
  switch (def.id) {
    case 'ach_shelter':
      return Math.max(state.stats.structuresBuilt || 0, state.structures.length);
    case 'ach_harvester':
      return state.stats.cropsHarvested || 0;
    case 'ach_angler':
      return state.stats.fishCaught || 0;
    case 'ach_tamer':
      return state.stats.animalsTamed || 0;
    case 'ach_hunter':
      return state.stats.enemiesDefeated || 0;
    case 'ach_explorer':
      return state.discoveredZones.length;
    case 'ach_waystones':
      return (state.discoveredWaystones || []).length;
    case 'ach_memory_keeper':
      return state.clues.filter((c) => c.discovered).length;
    default:
      return 0;
  }
}

export function evaluateAchievements(state: GameState): {
  state: GameState;
  newlyUnlocked: AchievementDef | null;
} {
  const unlocked = state.achievementsUnlocked || [];
  for (const ach of ACHIEVEMENTS) {
    if (unlocked.includes(ach.id)) continue;
    if (getAchievementProgress(ach, state) >= ach.target) {
      const withAch: GameState = {
        ...state,
        achievementsUnlocked: [...unlocked, ach.id],
      };
      const xpRes = grantXp(withAch, ach.xpReward);
      return { state: xpRes.state, newlyUnlocked: ach };
    }
  }
  return { state, newlyUnlocked: null };
}

export function findNearbyInteractions(
  state: GameState,
  lang: LanguageCode = 'en',
  maxCount = 6
): InteractionTarget[] {
  const px = state.player.x;
  const py = state.player.y;
  const region = state.activeRegion || 'main';
  const isFa = lang === 'fa';
  const candidates: { dist: number; dedupeKey: string; target: InteractionTarget }[] = [];

  const consider = (dist: number, target: InteractionTarget, dedupeKey?: string) => {
    candidates.push({
      dist,
      dedupeKey: dedupeKey || `${target.kind}:${target.label}:${target.actionLabel}`,
      target,
    });
  };

  // Interactive luxury palace furniture, banquet feasts, fountains, chests & library desks
  const palaceHits = getPalaceNearbyInteractives(px, py, state.player.floor || 0, region, lang);
  for (const ph of palaceHits) {
    consider(ph.dist - 12, ph.target);
  }

  for (const node of state.nodes) {
    if ((node.region || 'main') !== region) continue;
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - px, node.y - py) - node.radius;
    if (d <= 76) {
      if (node.type === 'oak_tree' || node.type === 'pine_tree') {
        consider(
          d,
          { kind: 'node', id: node.id, label: isFa ? 'درختان جزیره' : 'Island Tree', actionLabel: isFa ? 'قطع کردن' : 'Chop', icon: 'axe', x: node.x, y: node.y },
          'node:tree'
        );
      } else if (node.type === 'palm_tree') {
        consider(
          d,
          { kind: 'node', id: node.id, label: isFa ? 'درخت نخل' : 'Coconut Palm', actionLabel: isFa ? 'قطع کردن' : 'Chop', icon: 'axe', x: node.x, y: node.y },
          'node:palm_tree'
        );
      } else if (node.type === 'stone_rock') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'تخته‌سنگ' : 'Stone Boulder', actionLabel: isFa ? 'استخراج' : 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'metal_vein') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'رگه سنگ فلز' : 'Metal Ore Vein', actionLabel: isFa ? 'استخراج' : 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'obsidian_vein') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'رگه کریستال ابسیدین' : 'Obsidian Crystal Vein', actionLabel: isFa ? 'استخراج' : 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'reef_crystal') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'کریستال صخره‌ای' : 'Reef Crystal', actionLabel: isFa ? 'استخراج' : 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'berry_bush') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'بوته توت' : 'Berry Bush', actionLabel: isFa ? 'چیدن توت' : 'Pick Berries', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'herb_patch') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'گیاهان وحشی' : 'Wild Herbs', actionLabel: isFa ? 'جمع‌آوری' : 'Gather', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'driftwood') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'چوب ساحلی' : 'Washed Driftwood', actionLabel: isFa ? 'جمع‌آوری' : 'Gather', icon: 'axe', x: node.x, y: node.y });
      } else if (node.type === 'supply_crate') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'جعبه تدارکات' : 'Expedition Crate', actionLabel: isFa ? 'باز کردن' : 'Open', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'ancient_chest') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'صندوق مهرشده باستانی' : 'Ancient Sealed Chest', actionLabel: isFa ? 'غارت' : 'Loot', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'treasure_buried') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'گنج مدفون' : 'Buried Treasure Mound', actionLabel: isFa ? 'حفاری' : 'Dig', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'abandoned_camp') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'اردوگاه متروکه' : 'Abandoned Survival Camp', actionLabel: isFa ? 'جستجو' : 'Search', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'lantern_shrine') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'محراب فانوس محافظ' : 'Lantern Ward Shrine', actionLabel: isFa ? 'گرم شدن' : 'Warm Up', icon: 'home', x: node.x, y: node.y });
      } else if (node.type === 'swamp_pool') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'برکه مرداب مه‌آلود' : 'Misty Bog Pool', actionLabel: isFa ? 'کاوش' : 'Forage', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'lava_vent') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'چشمه ماگمای آتشفشانی' : 'Volcanic Magma Vent', actionLabel: isFa ? 'برداشت' : 'Harvest', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'tide_pool') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'آبگیر ساحلی' : 'Coastal Tide Pool', actionLabel: isFa ? 'جستجو' : 'Forage', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'fishing_spot') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'نقطه ماهیگیری ساحل' : 'Coastal Fishing Shoal', actionLabel: isFa ? 'ماهیگیری' : 'Fish', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'waterfall') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'آبشار کوهستانی' : 'Cascade Waterfall', actionLabel: isFa ? 'نوشیدن' : 'Drink', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'fresh_pond') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'برکه آب شیرین' : 'Freshwater Pond', actionLabel: isFa ? 'نوشیدن' : 'Drink', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'waystone') {
        const active = (state.discoveredWaystones || []).includes(node.id);
        consider(d, {
          kind: 'node',
          id: node.id,
          label: trWaystone(lang, node.label || 'Ancient Waystone'),
          actionLabel: active ? (isFa ? 'سفر' : 'Travel') : (isFa ? 'هم‌نوایی' : 'Attune'),
          icon: 'book',
          x: node.x,
          y: node.y,
        });
      } else if (node.type === 'cavern_entrance') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'ورودی غار دخمه غرق‌شده' : 'Sunken Vault Cavern', actionLabel: isFa ? 'پایین رفتن' : 'Descend', icon: 'book', x: node.x, y: node.y });
      } else if (node.type === 'cavern_exit') {
        consider(d, { kind: 'node', id: node.id, label: isFa ? 'نردبان خروج به سطح' : 'Surface Rope Ladder', actionLabel: isFa ? 'بالا رفتن' : 'Ascend', icon: 'boat', x: node.x, y: node.y });
      } else if (node.type === 'ruin_relic') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label: node.bookId ? (isFa ? 'کتاب باستانی' : 'Ancient Book') : (isFa ? 'سرنخ داستان' : 'Story Clue'),
          actionLabel: isFa ? 'بررسی' : 'Inspect',
          icon: 'book',
          x: node.x,
          y: node.y,
        });
      } else if (node.type === 'mist_obelisk') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label: region === 'emerald_jungle'
            ? (isFa ? 'ستون معبد یشم' : 'Jade Temple Obelisk')
            : (isFa ? 'ستون فانوس باستانی' : 'Ancient Beacon Obelisk'),
          actionLabel: isFa ? 'بررسی' : 'Inspect',
          icon: 'book',
          x: node.x,
          y: node.y,
        });
      } else if (node.type === 'shore_dock') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label:
            region === 'main'
              ? state.boatBuilt
                ? (isFa ? 'اسکله مجمع‌الجزایر' : 'Archipelago Dock')
                : (isFa ? 'اسکله قایق جنوبی' : 'Southern Boat Dock')
              : (isFa ? 'لنگرگاه جزیره' : `${REGION_META[region].name} Landing`),
          actionLabel: region === 'main' ? (state.boatBuilt ? (isFa ? 'سفر' : 'Voyage') : (isFa ? 'اسکله' : 'Dock')) : (isFa ? 'سفر' : 'Voyage'),
          icon: 'boat',
          x: node.x,
          y: node.y,
        });
      }
    }
  }

  // Interactive freshwater stream on Starter Island
  if (region === 'main') {
    const stream = distanceToStream(px, py);
    if (stream.dist <= 54) {
      consider(stream.dist + 18, {
        kind: 'node',
        id: 'stream_water',
        label: isFa ? 'جویبار جنگل' : 'Forest Stream',
        actionLabel: isFa ? 'نوشیدن' : 'Drink',
        icon: 'water',
        x: stream.nearestX,
        y: stream.nearestY,
      });
    }
  }

  for (const animal of state.animals) {
    if ((animal.region || 'main') !== region) continue;
    const d = Math.hypot(animal.x - px, animal.y - py);
    if (d <= 72) {
      const aName = trAnimal(lang, animal.name);
      consider(d, {
        kind: 'animal',
        id: animal.id,
        label: animal.tamed ? `${aName} (${isFa ? 'اهلی' : 'Tamed'})` : `${isFa ? 'وحشی: ' : 'Wild '}${aName}`,
        actionLabel: animal.tamed ? (isFa ? 'مراقبت' : 'Care') : (isFa ? 'اهلی کردن' : 'Tame'),
        icon: 'heart',
        x: animal.x,
        y: animal.y,
      });
    }
  }

  if (region === 'main') {
    for (const st of state.structures) {
      const d = Math.hypot(st.x - px, st.y - py) - 24;
      if (d <= 76) {
        const stDef = STRUCTURES[st.type];
        const trSt = trStructure(lang, st.type, stDef.name, stDef.description);
        const labelOverride =
          isFa && st.type === 'campfire'
            ? 'آتش اردوگاه'
            : isFa && st.type === 'house'
            ? 'اردوگاه'
            : trSt.name;
        const actionMap: Record<StructureType, string> = {
          campfire: isFa ? 'گرم شدن' : 'Rest',
          house: isFa ? 'استراحت' : 'Rest',
          workshop: isFa ? 'ساخت‌وساز' : 'Craft',
          storage: isFa ? 'انبار کوله' : 'Storage',
          farm: isFa ? 'مزرعه' : 'Farm',
          wall: st.hp < st.maxHp ? (isFa ? 'تعمیر' : 'Repair') : (isFa ? 'بررسی' : 'Check'),
          watchtower: isFa ? 'دیده‌بانی' : 'Scout',
          well: isFa ? 'نوشیدن' : 'Drink',
          torch_post: isFa ? 'گرم شدن' : 'Warm Up',
          bridge: isFa ? 'عبور' : 'Cross',
          arrow_tower: st.hp < st.maxHp ? (isFa ? 'تعمیر' : 'Repair') : (isFa ? 'نگهبان' : 'Guard'),
        };
        consider(d, {
          kind: 'structure',
          id: st.id,
          label: labelOverride,
          actionLabel: actionMap[st.type],
          icon: st.type === 'well' ? 'water' : 'home',
          x: st.x,
          y: st.y,
        });
      }
    }
  }

  candidates.sort((a, b) => a.dist - b.dist);
  const deduped: InteractionTarget[] = [];
  const seen = new Set<string>();
  for (const item of candidates) {
    if (seen.has(item.dedupeKey)) continue;
    seen.add(item.dedupeKey);
    deduped.push(item.target);
    if (deduped.length >= maxCount) break;
  }
  return deduped;
}

export function findNearestInteraction(state: GameState, lang: LanguageCode = 'en'): InteractionTarget | null {
  return findNearbyInteractions(state, lang, 1)[0] ?? null;
}

export function getDiscoveredZoneAt(x: number, y: number, region: RegionId = 'main'): string | null {
  if (region === 'mist_reef') return 'Mist Reef Outpost';
  if (region === 'shadow_hollow') {
    if (x > 1420) return 'Abandoned Hollow Town';
    if (y > 1060) return 'Sunken Mire Swamps';
    return 'Shadow Hollow Woods';
  }
  if (region === 'ashpeak_isle') {
    if (x > 1360) return 'Ashpeak Caldera';
    if (y < 760) return 'Obsidian Ridge';
    return 'Cinder Landing';
  }
  if (region === 'emerald_jungle') {
    if (x > 1380) return 'Jade Temple Ruins';
    if (y < 720 && x > 840) return 'Twin Falls Lagoon';
    return 'Emerald Canopy';
  }
  if (region === 'sunken_vault') {
    if (x > 1050) return 'Sealed Crypt Chamber';
    return 'Sunken Vault Caverns';
  }
  if (region === 'main') {
    const pal = getPalaceAt(x, y);
    if (pal?.palace.id === 'solarium') return 'Solarium Royal Estate';
    if (pal?.palace.id === 'imperial') return 'Obsidian-Jade Imperial Palace';
    if (isOnMainSeaBridge(x, y)) return 'Great Sea Bridge';
    if (isOnInterIslandHighway(x, y)) return 'North Inter-Island Expressway';
    if (isWaterAt(x, y, 'main') && getIslandNormalizedDistSq(x, y, 'main') > 1.05) {
      return 'Archipelago Open Sea';
    }
    const surfIsland = getSurfaceIslandIdAt(x, y);
    if (surfIsland === 'northern') {
      if (y < -10000) return 'Frostfang Summit';
      if (x < 0 && y > -7200) return 'Frostcoast Lighthouse Cape';
      if (x > 2900 && y < -7800) return 'Glacial Falls Lake';
      if (y > -5000) return 'Frostcoast Harbor';
      return 'Pinecrest Highlands';
    }
    if (surfIsland === 'southern') {
      if (y < 8200) return 'Sunspire North Pier';
      if (x < 2100 && y > 9600 && y < 12200) return 'Canyon Oasis Lagoon';
      if (x > 3300 && y > 10600 && y < 13400) return 'Solar Ziggurat Ruins';
      return 'Red Mesa Badlands';
    }
    if (surfIsland === 'driving') {
      if (x < 10300) return 'Motor Isle West Harbor';
      if (Math.hypot(x - 16500, y - 1800) < 900) return 'Apex Pit Garage';
      if (getRoadSurfaceAt(x, y, 'main') === 'asphalt') return 'Apex Speedway Circuit';
      return 'Off-Road Rally Basin';
    }
    if (x > 4960 && x < 5560 && y > 1060 && y < 1560) return 'Stormfang Warlord Keep';
    if (x >= 4120) return 'Stormfang Citadel Isle';
  }
  if (x > 2580 && y < 1050) return 'Cascade Falls Lagoon';
  if (x > 2680 && y >= 1050) return 'Tropical Palm Cove';
  if (x < 1020 && y < 960) return 'Rocky Highlands';
  if (x < 1080 && y > 1520) return 'Mossy Valley';
  if (y > 1920) return 'Southern Beach';
  if (y < 980 && x > 1600 && x < 2350) return 'Northern Stone Ruins';
  if (x > 2020 && y > 1180 && y < 1560) return 'Freshwater Pond';
  if (x < 1450) return 'Western Pine Woods';
  if (x > 2350 && y < 1150) return 'Highland Ore Ridge';
  return 'Base Clearing';
}

export function buildDiscoveryMilestone(clueTitle: string, lang: LanguageCode = 'en'): MilestoneBanner {
  if (lang === 'fa') {
    return {
      title: 'قطعه خاطره کشف شد!',
      subtitle: `«${clueTitle}» به دفترچه سرنخ‌های داستان اضافه شد.`,
      kind: 'clue',
    };
  }
  return {
    title: 'Memory Fragment Found!',
    subtitle: `Added "${clueTitle}" to your Story Clues journal.`,
    kind: 'clue',
  };
}
