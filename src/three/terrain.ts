import * as THREE from 'three';
import { RegionId } from '../types/game';
import {
  distanceToStream,
  getDrivingDistSq,
  getIslandNormalizedDistSq,
  getNorthernDistSq,
  getRegionEllipse,
  getRoadSurfaceAt,
  getSouthernDistSq,
  getStormfangDistSq,
  INTER_ISLAND_HIGHWAY,
  isOnInterIslandHighway,
  isOnMainSeaBridge,
  MAIN_SEA_BRIDGE,
} from '../utils/gameSimulation';
export { getRegionEllipse } from '../utils/gameSimulation';
import { getPalaceTerrainOverride } from './palaces';

export const WORLD_SCALE = 0.05;

export function toThreeX(worldX: number): number {
  return worldX * WORLD_SCALE;
}

export function toThreeZ(worldY: number): number {
  return worldY * WORLD_SCALE;
}

export function fromThreeX(tx: number): number {
  return tx / WORLD_SCALE;
}

export function fromThreeY(tz: number): number {
  return tz / WORLD_SCALE;
}

export function getMainBridgeSurfaceHeight(worldX: number, worldY: number): number {
  if (!isOnMainSeaBridge(worldX, worldY)) return -99;
  const span = MAIN_SEA_BRIDGE.xMax - MAIN_SEA_BRIDGE.xMin;
  const t = Math.max(0, Math.min(1, (worldX - MAIN_SEA_BRIDGE.xMin) / span));
  return 0.85 + Math.sin(t * Math.PI) * 2.05;
}

export function getInterIslandHighwaySurfaceHeight(worldX: number, worldY: number): number {
  if (!isOnInterIslandHighway(worldX, worldY)) return -99;
  const { northShoreY, starterShoreY, yMin, yMax } = INTER_ISLAND_HIGHWAY;
  const deckHeight = 3.15;
  if (worldY <= northShoreY) {
    const t = Math.max(0, Math.min(1, (worldY - yMin) / (northShoreY - yMin)));
    const smooth = t * t * (3 - 2 * t);
    return 1.38 + smooth * (deckHeight - 1.38);
  }
  if (worldY >= starterShoreY) {
    const t = Math.max(0, Math.min(1, (yMax - worldY) / (yMax - starterShoreY)));
    const smooth = t * t * (3 - 2 * t);
    return 1.28 + smooth * (deckHeight - 1.28);
  }
  const seaT = Math.max(0, Math.min(1, (worldY - northShoreY) / (starterShoreY - northShoreY)));
  return deckHeight + Math.sin(seaT * Math.PI) * 1.15;
}

export function getWalkableHeight(
  worldX: number,
  worldY: number,
  region: RegionId = 'main',
  elevationGu = 0
): number {
  const th = getTerrainHeight(worldX, worldY, region);
  let base = th;
  if (region === 'main') {
    if (isOnMainSeaBridge(worldX, worldY)) {
      base = Math.max(base, getMainBridgeSurfaceHeight(worldX, worldY));
    }
    if (isOnInterIslandHighway(worldX, worldY)) {
      base = Math.max(base, getInterIslandHighwaySurfaceHeight(worldX, worldY));
    }
  }
  return base + elevationGu * WORLD_SCALE;
}

/**
 * Computes deterministic 3D terrain elevation (in Three.js meters) for any 2D game coordinate.
 * Water surface sits at y = 0.0.
 */
export function getTerrainHeight(worldX: number, worldY: number, region: RegionId = 'main'): number {
  const distSq = getIslandNormalizedDistSq(worldX, worldY, region);

  if (region === 'sunken_vault') {
    if (distSq > 1.0) {
      const wall = Math.min(8.5, (distSq - 1.0) * 16.0);
      return 0.7 + wall + Math.sin(worldX * 0.02) * 0.35;
    }
    return 0.45 + Math.sin(worldX * 0.008) * 0.14 + Math.cos(worldY * 0.009) * 0.12;
  }

  if (distSq > 1.0) {
    const depth = Math.min(3.8, (distSq - 1.0) * 11.5);
    return -0.22 - depth;
  }

  const inlandFactor = Math.max(0, 1 - distSq);
  let h = 0.08 + Math.pow(inlandFactor, 0.72) * 1.45;

  h +=
    (Math.sin(worldX * 0.0045 + 0.4) * Math.cos(worldY * 0.0048 - 0.2) * 0.52 +
      Math.sin(worldX * 0.011 - worldY * 0.009) * 0.22) *
    Math.min(1, inlandFactor * 2.2);

  if (region === 'main') {
    if (worldY < -2800 && getNorthernDistSq(worldX, worldY) < 1.0) {
      // MASSIVE NORTHERN ISLAND: Alpine ridges, Frostfang snow peak, glacial lake & lighthouse cape
      const dPeak = Math.hypot((worldX - 2200) / 1450, (worldY + 11100) / 1150);
      if (dPeak < 1.15) {
        const m = Math.max(0, 1 - dPeak / 1.15);
        h += m * m * 8.4;
      }
      const dWestRidge = Math.hypot((worldX + 1450) / 1150, (worldY + 8900) / 950);
      if (dWestRidge < 1.0) {
        const m = Math.max(0, 1 - dWestRidge);
        h += m * m * 5.2;
      }
      const dEastRidge = Math.hypot((worldX - 5400) / 1100, (worldY + 8400) / 950);
      if (dEastRidge < 1.0) {
        const m = Math.max(0, 1 - dEastRidge);
        h += m * m * 4.6;
      }
      // Glacial lake basin (3560, -8860) & Waterfall cliff just north
      const dGlacialLake = Math.hypot(worldX - 3560, worldY + 8860);
      if (dGlacialLake < 220) {
        const carve = Math.max(0, 1 - dGlacialLake / 220);
        h -= carve * carve * 1.95;
      }
      const dNorthFalls = Math.hypot((worldX - 3680) / 480, (worldY + 9540) / 380);
      if (dNorthFalls < 1.0) {
        h += (1 - dNorthFalls) * 3.8;
      }
      // Lighthouse Cape bluff (-860, -5680)
      const dCape = Math.hypot((worldX + 860) / 420, (worldY + 5680) / 380);
      if (dCape < 1.0) {
        h += (1 - dCape) * 2.1;
      }
      // Level scenic cobble road bed
      const road = getRoadSurfaceAt(worldX, worldY, 'main');
      if (road === 'cobble' || road === 'dirt') {
        h = h * 0.45 + 1.45 * 0.55;
      }
    } else if (worldY > 5600 && getSouthernDistSq(worldX, worldY) < 1.0) {
      // MASSIVE SOUTHERN ISLAND: Red-sand canyon mesas, Oasis lagoon, Solar Ziggurat terrace
      const dWestMesa = Math.hypot((worldX + 1650) / 1200, (worldY - 11800) / 950);
      if (dWestMesa < 1.05) {
        const flatTop = Math.min(1, (1 - dWestMesa / 1.05) * 1.9);
        h += flatTop * 4.8;
      }
      const dSouthMesa = Math.hypot((worldX - 5100) / 1250, (worldY - 13700) / 1000);
      if (dSouthMesa < 1.05) {
        const flatTop = Math.min(1, (1 - dSouthMesa / 1.05) * 1.9);
        h += flatTop * 4.5;
      }
      const dZiggurat = Math.hypot((worldX - 4040) / 620, (worldY - 11920) / 560);
      if (dZiggurat < 1.0) {
        const terrace = Math.min(1, (1 - dZiggurat) * 1.6);
        h = h * (1 - terrace * 0.65) + 2.35 * terrace;
      }
      // Canyon Oasis Lagoon depression (1240, 10840) + Oasis Waterfall mesa
      const dOasis = Math.hypot(worldX - 1240, worldY - 10840);
      if (dOasis < 240) {
        const carve = Math.max(0, 1 - dOasis / 240);
        h -= carve * carve * 1.85;
      }
      const dOasisCliff = Math.hypot((worldX - 880) / 420, (worldY - 10280) / 360);
      if (dOasisCliff < 1.0) {
        h += (1 - dOasisCliff) * 3.4;
      }
      const road = getRoadSurfaceAt(worldX, worldY, 'main');
      if (road === 'dirt') {
        h = h * 0.4 + 1.35 * 0.6;
      }
    } else if (worldX > 8400 && getDrivingDistSq(worldX, worldY) < 1.0) {
      // EXPANDED 5x DRIVING ISLAND ("Motor Isle"): Smooth banked highway, leveled Pit Complex & rolling infield dunes
      const road = getRoadSurfaceAt(worldX, worldY, 'main');
      if (road === 'asphalt') {
        h = 1.48;
      } else if (road === 'dirt') {
        h = 1.44 + Math.sin(worldX * 0.004) * 0.24;
      } else {
        const dCenter = Math.hypot(worldX - 16500, worldY - 1800);
        if (dCenter < 950) {
          h = 1.48; // Flat Apex Pit Garage & Tactical Compound pad
        } else {
          const dHillNW = Math.hypot((worldX - 13200) / 1100, (worldY + 400) / 860);
          const dHillSE = Math.hypot((worldX - 19800) / 1150, (worldY - 4100) / 880);
          const dHillSW = Math.hypot((worldX - 13600) / 1050, (worldY - 4000) / 820);
          const dHillNE = Math.hypot((worldX - 19400) / 1050, (worldY + 500) / 820);
          if (dHillNW < 1.0) h += (1 - dHillNW) * 2.15;
          if (dHillSE < 1.0) h += (1 - dHillSE) * 2.2;
          if (dHillSW < 1.0) h += (1 - dHillSW) * 1.95;
          if (dHillNE < 1.0) h += (1 - dHillNE) * 2.05;
        }
      }
    } else {
      const stormDistSq = getStormfangDistSq(worldX, worldY);
      if (stormDistSq < 1.0) {
        const dKeep = Math.hypot((worldX - 5260) / 390, (worldY - 1310) / 330);
        if (dKeep < 1.0) {
          const keepPlateau = Math.min(1, (1 - dKeep) * 1.6);
          h += keepPlateau * 2.35;
        }
        const dObsRidge = Math.hypot((worldX - 5420) / 360, (worldY - 940) / 280);
        if (dObsRidge < 1.1) {
          const m = Math.max(0, 1 - dObsRidge / 1.1);
          h += m * m * 4.2;
        }
        const dSouthCliff = Math.hypot((worldX - 5380) / 340, (worldY - 1780) / 270);
        if (dSouthCliff < 1.0) {
          const m = Math.max(0, 1 - dSouthCliff);
          h += m * m * 3.1;
        }
        const dStormPond = Math.hypot(worldX - 4860, worldY - 1680);
        if (dStormPond < 120) {
          const carve = Math.max(0, 1 - dStormPond / 120);
          h -= carve * carve * 1.35;
        }
        const dBridgeWest = Math.hypot(worldX - 4340, worldY - 1350);
        if (dBridgeWest < 150) {
          const blend = (1 - dBridgeWest / 150) * 0.65;
          h = h * (1 - blend) + 0.85 * blend;
        }
      } else {
        const dHigh = Math.hypot((worldX - 660) / 480, (worldY - 620) / 420);
        if (dHigh < 1.2) {
          const m = Math.max(0, 1 - dHigh / 1.2);
          h += m * m * 4.4;
        }
        const dFalls = Math.hypot((worldX - 2850) / 420, (worldY - 640) / 360);
        if (dFalls < 1.15) {
          const m = Math.max(0, 1 - dFalls / 1.15);
          h += m * m * 4.8;
        }
        const dRuins = Math.hypot((worldX - 1880) / 420, (worldY - 760) / 280);
        if (dRuins < 1.0) {
          h += (1 - dRuins) * 1.4;
        }
        const stream = distanceToStream(worldX, worldY);
        if (stream.dist < 62) {
          const carve = Math.max(0, 1 - stream.dist / 62);
          h -= carve * carve * 1.35;
        }
        const dPond = Math.hypot(worldX - 2160, worldY - 1360);
        if (dPond < 135) {
          const carve = Math.max(0, 1 - dPond / 135);
          h -= carve * carve * 1.45;
        }
        const dCamp = Math.hypot(worldX - 1890, worldY - 1410);
        if (dCamp < 280) {
          const flatBlend = (1 - dCamp / 280) * 0.55;
          h = h * (1 - flatBlend) + 1.35 * flatBlend;
        }
        const dBridgeEast = Math.hypot(worldX - 3500, worldY - 1350);
        if (dBridgeEast < 150) {
          const blend = (1 - dBridgeEast / 150) * 0.65;
          h = h * (1 - blend) + 0.85 * blend;
        }
      }
    }
  } else if (region === 'ashpeak_isle') {
    const dVolc = Math.hypot(worldX - 1560, worldY - 810);
    if (dVolc < 620) {
      const rim = Math.exp(-Math.pow((dVolc - 210) / 140, 2));
      h += rim * 5.2;
      if (dVolc < 145) {
        h -= (1 - dVolc / 145) * 1.8;
      }
    }
  } else if (region === 'emerald_jungle') {
    const dTemple = Math.hypot(worldX - 1650, worldY - 820);
    if (dTemple < 420) {
      h += (1 - dTemple / 420) * 2.4;
    }
    const dTwin = Math.hypot(worldX - 960, worldY - 460);
    if (dTwin < 360) {
      h += (1 - dTwin / 360) * 3.1;
    }
  } else if (region === 'shadow_hollow') {
    if (worldY > 1050 && inlandFactor > 0.2) {
      h -= 0.45 * Math.min(1, (worldY - 1050) / 400);
    }
  } else if (region === 'mist_reef') {
    h += Math.max(0, 1 - distSq * 1.4) * 1.1;
  }

  if (region === 'main') {
    if (
      Math.abs(worldX - INTER_ISLAND_HIGHWAY.xCenter) <= INTER_ISLAND_HIGHWAY.halfWidth + 45 &&
      worldY >= INTER_ISLAND_HIGHWAY.yMin &&
      worldY <= INTER_ISLAND_HIGHWAY.yMax
    ) {
      if (worldY <= INTER_ISLAND_HIGHWAY.northShoreY || worldY >= INTER_ISLAND_HIGHWAY.starterShoreY) {
        const rampH = getInterIslandHighwaySurfaceHeight(
          Math.max(INTER_ISLAND_HIGHWAY.xCenter - INTER_ISLAND_HIGHWAY.halfWidth + 4, Math.min(INTER_ISLAND_HIGHWAY.xCenter + INTER_ISLAND_HIGHWAY.halfWidth - 4, worldX)),
          worldY
        );
        if (rampH > -10) {
          const edgeDist = Math.max(0, Math.abs(worldX - INTER_ISLAND_HIGHWAY.xCenter) - INTER_ISLAND_HIGHWAY.halfWidth);
          const blend = Math.max(0, 1 - edgeDist / 45);
          h = h * (1 - blend) + rampH * blend;
        }
      }
    }
    const palaceFlat = getPalaceTerrainOverride(worldX, worldY);
    if (palaceFlat) {
      h = h * (1 - palaceFlat.weight) + palaceFlat.targetY * palaceFlat.weight;
    }
  }

  return h;
}

export function getRegionColorPalette(region: RegionId) {
  switch (region) {
    case 'mist_reef':
      return {
        sand: new THREE.Color('#efd395'),
        grassLow: new THREE.Color('#3b945e'),
        grassHigh: new THREE.Color('#27724d'),
        rock: new THREE.Color('#64748b'),
        waterShallow: '#2bc7e8',
        waterDeep: '#095a8f',
        fog: '#b2dce8',
        skyTop: '#3c8ec4',
        skyHorizon: '#b9e3ee',
      };
    case 'shadow_hollow':
      return {
        sand: new THREE.Color('#8c7c61'),
        grassLow: new THREE.Color('#3d5a3b'),
        grassHigh: new THREE.Color('#273b29'),
        rock: new THREE.Color('#475569'),
        waterShallow: '#285e5a',
        waterDeep: '#10292b',
        fog: '#1c3335',
        skyTop: '#16282e',
        skyHorizon: '#2a4649',
      };
    case 'ashpeak_isle':
      return {
        sand: new THREE.Color('#5a514c'),
        grassLow: new THREE.Color('#3b3330'),
        grassHigh: new THREE.Color('#282220'),
        rock: new THREE.Color('#443c3a'),
        waterShallow: '#455a64',
        waterDeep: '#1c262b',
        fog: '#3a2b28',
        skyTop: '#241b1b',
        skyHorizon: '#5e3b31',
      };
    case 'emerald_jungle':
      return {
        sand: new THREE.Color('#e9cb87'),
        grassLow: new THREE.Color('#2f8f46'),
        grassHigh: new THREE.Color('#1d6131'),
        rock: new THREE.Color('#5c6f68'),
        waterShallow: '#1bb3cc',
        waterDeep: '#095175',
        fog: '#8fd1ba',
        skyTop: '#2886a3',
        skyHorizon: '#9be0ca',
      };
    case 'sunken_vault':
      return {
        sand: new THREE.Color('#2d3345'),
        grassLow: new THREE.Color('#343c52'),
        grassHigh: new THREE.Color('#222736'),
        rock: new THREE.Color('#1a1e2b'),
        waterShallow: '#144d63',
        waterDeep: '#091f2e',
        fog: '#0d111c',
        skyTop: '#080b14',
        skyHorizon: '#141a2b',
      };
    default:
      return {
        sand: new THREE.Color('#efd392'),
        grassLow: new THREE.Color('#4f9e34'),
        grassHigh: new THREE.Color('#307625'),
        rock: new THREE.Color('#707a84'),
        waterShallow: '#22bae8',
        waterDeep: '#095996',
        fog: '#9cd8f0',
        skyTop: '#1f70c8',
        skyHorizon: '#9fdcf4',
      };
  }
}

export function createProceduralTexture(
  kind: 'ground' | 'bark' | 'stone' | 'wood' | 'asphalt' | 'sand_red' | 'snow' | 'cobble',
  maxAnisotropy = 8,
  size = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 256;

  if (kind === 'ground') {
    ctx.fillStyle = '#dcdad4';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 110; i++) {
      const rx = Math.abs((Math.sin(i * 19.31) * 32411.7) % 1) * size;
      const ry = Math.abs((Math.sin(i * 47.17) * 21319.9) % 1) * size;
      const rad = (10 + (i % 18)) * scale;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 190, 174, 0.16)' : 'rgba(244, 242, 234, 0.16)';
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 9200; i++) {
      const x = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
      const y = Math.abs((Math.sin(i * 78.233) * 19341.123) % 1);
      const px = x * size;
      const py = y * size;
      const shade = i % 5 === 0 ? 242 : i % 5 === 1 ? 186 : i % 5 === 2 ? 214 : i % 5 === 3 ? 202 : 226;
      ctx.fillStyle = `rgb(${shade},${shade + 1},${shade - 2})`;
      ctx.fillRect(px, py, (1.6 + (i % 2)) * scale, (1.8 + ((i + 1) % 2)) * scale);
    }
    for (let i = 0; i < 900; i++) {
      const px = (i * 197) % size;
      const py = (i * 313) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(72, 78, 70, 0.17)' : 'rgba(255, 252, 242, 0.18)';
      ctx.beginPath();
      ctx.arc(px, py, (0.9 + (i % 3) * 0.55) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'asphalt') {
    ctx.fillStyle = '#22272f';
    ctx.fillRect(0, 0, size, size);
    // Crisp dark aggregate grain + subtle specular wheel-track wear for realistic night reflections
    for (let i = 0; i < 8200; i++) {
      const px = (i * 137) % size;
      const py = (i * 293) % size;
      const v = 26 + (i % 34);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      ctx.fillRect(px, py, (1.5 + (i % 2) * 0.5) * scale, (1.5 + ((i + 1) % 2) * 0.5) * scale);
    }
    ctx.fillStyle = 'rgba(130, 148, 174, 0.08)';
    ctx.fillRect(size * 0.16, 0, size * 0.14, size);
    ctx.fillRect(size * 0.70, 0, size * 0.14, size);
  } else if (kind === 'sand_red') {
    ctx.fillStyle = '#d4845a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4800; i++) {
      const px = (i * 173) % size;
      const py = (i * 311) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(235, 165, 118, 0.22)' : 'rgba(155, 76, 44, 0.2)';
      ctx.fillRect(px, py, 2.2 * scale, 1.4 * scale);
    }
  } else if (kind === 'snow') {
    ctx.fillStyle = '#e8f1fa';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3600; i++) {
      const px = (i * 151) % size;
      const py = (i * 277) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.65)' : 'rgba(186, 210, 236, 0.28)';
      ctx.fillRect(px, py, 2.5 * scale, 2.2 * scale);
    }
  } else if (kind === 'cobble') {
    ctx.fillStyle = '#6c727a';
    ctx.fillRect(0, 0, size, size);
    const cols = 10;
    const cw = size / cols;
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const ox = (r % 2) * (cw * 0.5);
        const shade = 112 + ((r * 17 + c * 31) % 34);
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
        ctx.fillRect((c * cw + ox) % size + 2, r * cw + 2, cw - 5, cw - 5);
      }
    }
  } else if (kind === 'bark') {
    ctx.fillStyle = '#5c3318';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 72; i++) {
      const x = (i / 72) * size;
      ctx.fillStyle = i % 3 === 0 ? '#3c200d' : i % 3 === 1 ? '#784623' : '#65381b';
      ctx.fillRect(x, 0, (3.2 + (i % 2) * 1.4) * scale, size);
    }
    for (let i = 0; i < 560; i++) {
      const px = (i * 73) % size;
      const py = (i * 137) % size;
      ctx.fillStyle =
        i % 5 === 0
          ? 'rgba(18, 8, 2, 0.45)'
          : i % 5 === 1
          ? 'rgba(176, 120, 70, 0.24)'
          : 'rgba(74, 102, 54, 0.16)';
      ctx.fillRect(px, py, 2.2 * scale, (12 + (i % 16)) * scale);
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#86909a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2000; i++) {
      const px = (i * 97) % size;
      const py = (i * 53) % size;
      const w = (4 + (i % 10)) * scale;
      const h = (3.5 + ((i * 3) % 8)) * scale;
      const v = 98 + (i % 68);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
      ctx.fillRect(px, py, w, h);
    }
    ctx.strokeStyle = 'rgba(28, 35, 45, 0.28)';
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    for (let k = 0; k < 22; k++) {
      const y = (k / 22) * size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.35, y + ((k % 3) - 1) * 7 * scale, size * 0.7, y - ((k % 2) - 0.5) * 6 * scale, size, y + ((k % 3) - 1) * 5 * scale);
      ctx.stroke();
    }
    for (let i = 0; i < 240; i++) {
      const px = (i * 149) % size;
      const py = (i * 223) % size;
      ctx.fillStyle = 'rgba(74, 112, 68, 0.14)';
      ctx.fillRect(px, py, 3 * scale, 2.5 * scale);
    }
  } else {
    ctx.fillStyle = '#a36230';
    ctx.fillRect(0, 0, size, size);
    for (let p = 0; p < 8; p++) {
      const y = (p / 8) * size;
      ctx.fillStyle = p % 2 === 0 ? '#975829' : '#b5713a';
      ctx.fillRect(0, y, size, size / 8 - 2 * scale);
      ctx.fillStyle = 'rgba(64, 30, 7, 0.25)';
      for (let g = 0; g < 4; g++) {
        ctx.fillRect(0, y + (3 + g * 6.5) * scale, size, 1.2 * scale);
      }
      ctx.fillStyle = 'rgba(60, 28, 8, 0.35)';
      ctx.beginPath();
      ctx.ellipse(((p * 89 + 44) % (size - 24)) + 12, y + size / 16, 4.5 * scale, 2.5 * scale, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#47240b';
      ctx.fillRect(0, y + size / 8 - 2 * scale, size, 2 * scale);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  if (kind === 'ground') {
    tex.repeat.set(48, 34);
  } else if (kind === 'asphalt' || kind === 'sand_red' || kind === 'snow' || kind === 'cobble') {
    tex.repeat.set(24, 24);
  } else if (kind === 'wood') {
    tex.repeat.set(2, 2);
  }
  return tex;
}

export function getRegionCenterThree(region: RegionId): THREE.Vector3 {
  const e = getRegionEllipse(region);
  return new THREE.Vector3(toThreeX(e.cx), 0, toThreeZ(e.cy));
}

/**
 * Synchronized 4-harmonic ocean wave height & surface slope (exact match to Ocean Shader vertex displacement)
 */
export function getOceanWaveState(
  tx: number,
  tz: number,
  elapsed: number,
  waveAmp = 0.21
): { height: number; slopeX: number; slopeZ: number } {
  const a1 = tx * 0.34 + elapsed * 1.55;
  const b1 = tz * 0.30 - elapsed * 1.15;
  const a2 = tx * 0.58 - tz * 0.44 + elapsed * 2.15;
  const a3 = tx * 0.22 + tz * 0.62 - elapsed * 1.40;
  const a4 = tx * 0.14 + tz * 0.18 + elapsed * 0.85;

  const w1 = Math.sin(a1) * Math.cos(b1);
  const w2 = Math.sin(a2) * 0.48;
  const w3 = Math.cos(a3) * 0.34;
  const w4 = Math.sin(a4) * 0.42;

  const height = (w1 + w2 + w3 + w4) * waveAmp;
  const slopeX =
    (Math.cos(a1) * Math.cos(b1) * 0.34 +
      Math.cos(a2) * 0.58 * 0.48 -
      Math.sin(a3) * 0.22 * 0.34 +
      Math.cos(a4) * 0.14 * 0.42) *
    waveAmp;
  const slopeZ =
    (-Math.sin(a1) * Math.sin(b1) * 0.30 -
      Math.cos(a2) * 0.44 * 0.48 -
      Math.sin(a3) * 0.62 * 0.34 +
      Math.cos(a4) * 0.18 * 0.42) *
    waveAmp;

  return { height, slopeX, slopeZ };
}
