import * as THREE from 'three';
import { VehicleKind, VehicleState } from '../types/game';
import { getWalkableHeight, toThreeX, toThreeZ } from './terrain';

export interface VehicleVisualHandle {
  id: string;
  kind: VehicleKind;
  root: THREE.Group;
  chassisGroup: THREE.Group;
  wheelPivots: THREE.Group[]; // [FL, FR, RL, RR]
  wheelMeshes: THREE.Object3D[];
  headlightMats: THREE.MeshStandardMaterial[];
  taillightMat: THREE.MeshStandardMaterial;
  driverGroup?: THREE.Group;
  turretGroup?: THREE.Group;
  dustPoints: THREE.Points;
  dustPosAttr: THREE.BufferAttribute;
  dustVel: Float32Array;
  dustLife: Float32Array;
  wheelSpinAngle: number;
  dispose: () => void;
}

function buildWheelMesh(radius: number, width: number, rimColor: string): THREE.Group {
  const wg = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.85, metalness: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.28, metalness: 0.82 });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12), rimMat);
  rim.rotation.z = Math.PI / 2;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.05, 8), rimMat);
  hub.rotation.z = Math.PI / 2;

  wg.add(tire, rim, hub);
  return wg;
}

export function createVehicleMesh(vehicle: VehicleState): VehicleVisualHandle {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const kind = vehicle.kind;
  const paintColor =
    vehicle.colorHex ||
    (kind === 'buggy'
      ? '#f59e0b'
      : kind === 'suv'
      ? '#334155'
      : kind === 'rally_car'
      ? '#dc2626'
      : '#2563eb');

  const bodyMat = new THREE.MeshStandardMaterial({
    color: paintColor,
    roughness: 0.34,
    metalness: 0.42,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.55,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.52,
    roughness: 0.12,
    metalness: 0.3,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.85,
    roughness: 0.22,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.7,
    roughness: 0.18,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const wheelRadius = kind === 'suv' || kind === 'pickup' ? 0.46 : kind === 'buggy' ? 0.44 : 0.38;
  const wheelWidth = kind === 'buggy' ? 0.28 : 0.26;
  const wheelbaseHalfZ = kind === 'suv' || kind === 'pickup' ? 1.24 : 1.14;
  const trackHalfX = kind === 'buggy' ? 1.02 : 0.96;

  // Underbody skid plate
  const underbody = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.16, wheelbaseHalfZ * 2.15),
    trimMat
  );
  underbody.position.set(0, wheelRadius * 0.95, 0);
  chassisGroup.add(underbody);

  if (kind === 'buggy') {
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.38, 2.75), bodyMat);
    tub.position.set(0, 0.62, 0);
    tub.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.88), bodyMat);
    nose.position.set(0, 0.58, 1.48);
    nose.rotation.x = 0.18;
    const cageTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.35), trimMat);
    cageTop.position.set(0, 1.56, -0.1);
    cageTop.castShadow = true;

    [[-0.55, 0.55], [0.55, 0.55], [-0.55, -0.75], [0.55, -0.75]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 7), trimMat);
      post.position.set(px, 1.15, pz);
      chassisGroup.add(post);
    });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.34), trimMat);
    wing.position.set(0, 1.26, -1.48);
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), trimMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.85, -1.46);
    chassisGroup.add(tub, nose, cageTop, wing, spare);
  } else if (kind === 'suv') {
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.62, 3.45), bodyMat);
    lowerBody.position.set(0, 0.78, 0);
    lowerBody.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.66, 1.98), bodyMat);
    cabin.position.set(0, 1.38, -0.22);
    cabin.castShadow = true;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.44, 1.76), glassMat);
    windows.position.set(0, 1.38, -0.22);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.32, 0.14), trimMat);
    grille.position.set(0, 0.78, 1.72);
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 0.16), chromeMat);
    bullBar.position.set(0, 0.62, 1.82);
    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.56), trimMat);
    roofRack.position.set(0, 1.74, -0.24);
    chassisGroup.add(lowerBody, cabin, windows, grille, bullBar, roofRack);
  } else if (kind === 'rally_car') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.48, 3.25), bodyMat);
    body.position.set(0, 0.64, 0);
    body.castShadow = true;
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 3.26), chromeMat);
    hoodStripe.position.set(0, 0.89, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 1.55), bodyMat);
    cabin.position.set(0, 1.1, -0.15);
    cabin.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 1.4), glassMat);
    windshield.position.set(0, 1.1, -0.12);
    const spoilerDeck = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.36), trimMat);
    spoilerDeck.position.set(0, 1.18, -1.52);
    const spoilerStrutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.22), trimMat);
    spoilerStrutL.position.set(-0.56, 1.0, -1.52);
    const spoilerStrutR = spoilerStrutL.clone();
    spoilerStrutR.position.x = 0.56;
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.44), trimMat);
    scoop.position.set(0, 1.38, 0.15);
    chassisGroup.add(body, hoodStripe, cabin, windshield, spoilerDeck, spoilerStrutL, spoilerStrutR, scoop);
  } else {
    // Pickup Truck
    const frontBody = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.6, 3.55), bodyMat);
    frontBody.position.set(0, 0.76, 0);
    frontBody.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.64, 1.18), bodyMat);
    cab.position.set(0, 1.34, 0.22);
    cab.castShadow = true;
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 0.98), glassMat);
    cabGlass.position.set(0, 1.34, 0.24);
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 1.32), trimMat);
    bedFloor.position.set(0, 1.04, -1.02);
    const rollBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.48, 0.1), chromeMat);
    rollBar.position.set(0, 1.28, -0.45);
    chassisGroup.add(frontBody, cab, cabGlass, bedFloor, rollBar);
  }

  // Headlights & Taillights
  const hlZ = kind === 'buggy' ? 1.88 : kind === 'rally_car' ? 1.62 : 1.76;
  const tlZ = kind === 'buggy' ? -1.4 : kind === 'rally_car' ? -1.62 : -1.76;
  [-0.58, 0.58].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), headlightMat);
    hl.position.set(lx, 0.68, hlZ);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), taillightMat);
    tl.position.set(lx, 0.72, tlZ);
    chassisGroup.add(hl, tl);
  });

  // Visible Driver & Mounted Gunner Turret when Enemy-Controlled
  let driverGroup: THREE.Group | undefined;
  let turretGroup: THREE.Group | undefined;
  if (vehicle.occupant === 'enemy') {
    driverGroup = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.5 });
    const visorMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.9 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.32), armorMat);
    torso.position.set(-0.32, 1.15, 0.15);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), armorMat);
    head.position.set(-0.32, 1.5, 0.15);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.16), visorMat);
    visor.position.set(-0.32, 1.5, 0.28);
    driverGroup.add(torso, head, visor);
    chassisGroup.add(driverGroup);

    turretGroup = new THREE.Group();
    turretGroup.position.set(0, kind === 'suv' || kind === 'pickup' ? 1.78 : 1.62, -0.35);
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 10), trimMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.95, 8), chromeMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.12, 0.42);
    turretGroup.add(mount, barrel);
    chassisGroup.add(turretGroup);
  }

  // Four Wheels (Front Left, Front Right, Rear Left, Rear Right)
  const wheelOffsets: [number, number][] = [
    [-trackHalfX, wheelbaseHalfZ],
    [trackHalfX, wheelbaseHalfZ],
    [-trackHalfX, -wheelbaseHalfZ],
    [trackHalfX, -wheelbaseHalfZ],
  ];
  const wheelPivots: THREE.Group[] = [];
  const wheelMeshes: THREE.Object3D[] = [];
  const rimCol = kind === 'rally_car' ? '#facc15' : '#cbd5e1';

  wheelOffsets.forEach(([wx, wz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRadius, wz);
    const wheel = buildWheelMesh(wheelRadius, wheelWidth, rimCol);
    pivot.add(wheel);
    root.add(pivot);
    wheelPivots.push(pivot);
    wheelMeshes.push(wheel);
  });

  // Zero-GC Dust / Tire Smoke Particle Pool
  const dustCount = 36;
  const dustPos = new Float32Array(dustCount * 3);
  const dustVel = new Float32Array(dustCount * 3);
  const dustLife = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3 + 1] = -99;
    dustLife[i] = 0;
  }
  const dustGeo = new THREE.BufferGeometry();
  const dustPosAttr = new THREE.BufferAttribute(dustPos, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustMat = new THREE.PointsMaterial({
    color: '#d6c3a5',
    size: 0.46,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  return {
    id: vehicle.id,
    kind,
    root,
    chassisGroup,
    wheelPivots,
    wheelMeshes,
    headlightMats: [headlightMat],
    taillightMat,
    driverGroup,
    turretGroup,
    dustPoints,
    dustPosAttr,
    dustVel,
    dustLife,
    wheelSpinAngle: 0,
    dispose: () => {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    },
  };
}

export function updateVehicleVisual(
  handle: VehicleVisualHandle,
  vehicle: VehicleState,
  playerWorldX: number,
  playerWorldY: number,
  elapsed: number,
  dt: number,
  nightFactor: number
): void {
  if (vehicle.hp <= 0) {
    handle.root.visible = false;
    return;
  }
  handle.root.visible = true;

  const tx = toThreeX(vehicle.x);
  const tz = toThreeZ(vehicle.y);
  const groundY = getWalkableHeight(vehicle.x, vehicle.y, vehicle.region || 'main', 0);

  handle.root.position.set(tx, groundY, tz);
  handle.root.rotation.y = Math.PI / 2 - vehicle.heading;

  // Front wheel steering & 4-wheel spin
  const speedMeters = vehicle.speed * 0.05;
  handle.wheelSpinAngle += (speedMeters / 0.42) * dt;
  handle.wheelPivots[0].rotation.y = -vehicle.steerAngle;
  handle.wheelPivots[1].rotation.y = -vehicle.steerAngle;
  for (let i = 0; i < handle.wheelMeshes.length; i++) {
    handle.wheelMeshes[i].rotation.x = handle.wheelSpinAngle;
  }

  // Realistic suspension pitch/roll tilt
  const speedNorm = Math.min(1, Math.abs(vehicle.speed) / 520);
  const bodyRoll = THREE.MathUtils.clamp(vehicle.steerAngle * speedNorm * 0.24, -0.14, 0.14);
  const idleVib = vehicle.occupant !== 'none' ? Math.sin(elapsed * 26) * 0.008 : 0;
  handle.chassisGroup.rotation.z = bodyRoll;
  handle.chassisGroup.rotation.x = idleVib;

  // Aim mounted enemy roof turret toward player
  if (handle.turretGroup) {
    const worldAngleToPlayer = Math.atan2(playerWorldY - vehicle.y, playerWorldX - vehicle.x);
    handle.turretGroup.rotation.y = vehicle.heading - worldAngleToPlayer;
  }

  // Headlights & Taillights
  const activeFactor = vehicle.occupant !== 'none' ? 1.0 : 0.15;
  const hlGlow = (0.35 + nightFactor * 2.2) * activeFactor;
  handle.headlightMats.forEach((m) => (m.emissiveIntensity = hlGlow));
  handle.taillightMat.emissiveIntensity = vehicle.speed < -5 ? 2.1 : 0.7 * activeFactor;

  // Hit flash feedback
  if ((vehicle.hitFlash || 0) > 0) {
    handle.taillightMat.emissive.set('#ffffff');
  } else {
    handle.taillightMat.emissive.set('#dc2626');
  }

  // Zero-GC tire dust particles
  const arr = handle.dustPosAttr.array as Float32Array;
  const vel = handle.dustVel;
  const life = handle.dustLife;
  for (let i = 0; i < life.length; i++) {
    if (life[i] > 0) {
      life[i] -= dt * 1.9;
      arr[i * 3] += vel[i * 3] * dt;
      arr[i * 3 + 1] += vel[i * 3 + 1] * dt;
      arr[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (life[i] <= 0) {
        arr[i * 3 + 1] = -99;
        life[i] = 0;
      }
    } else if (Math.abs(vehicle.speed) > 65 && Math.random() < speedNorm * 0.45) {
      const side = i % 2 === 0 ? -0.9 : 0.9;
      arr[i * 3] = side + (Math.random() - 0.5) * 0.25;
      arr[i * 3 + 1] = 0.24;
      arr[i * 3 + 2] = -1.35;
      vel[i * 3] = (Math.random() - 0.5) * 0.7;
      vel[i * 3 + 1] = 0.75 + Math.random() * 0.65;
      vel[i * 3 + 2] = -1.5 - speedNorm * 1.4;
      life[i] = 0.42 + Math.random() * 0.35;
    }
  }
  handle.dustPosAttr.needsUpdate = true;
}
