import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowUp,
  Backpack,
  BookOpen,
  Building2,
  Camera,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Gauge,
  Hammer,
  Hand,
  Heart,
  Home,
  Map as MapIcon,
  Minus,
  Moon,
  Pause,
  Pickaxe,
  Plus,
  Radar,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Ship,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Target,
  Trees,
  Utensils,
  Volume2,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  DRIVING_ISLAND_ELLIPSE,
  getRegionBounds,
  ITEMS,
  NORTHERN_ISLAND_ELLIPSE,
  REGION_META,
  SOUTHERN_ISLAND_ELLIPSE,
  STRUCTURES,
  WAYSTONES,
} from '../data/gameData';
import { t, trItem, trRegion, trStructure, WEATHER_FA } from '../i18n/translations';
import { getPalaceAt } from '../three/palaces';
import {
  BoatState,
  GameSettings,
  GameState,
  InteractionTarget,
  IslandEvent,
  ItemId,
  OverlayId,
  StructureType,
  VehicleState,
} from '../types/game';
import {
  BOAT_MAX_SPEED,
  BOAT_SPEED_TO_KNOTS,
  canPlaceStructure,
  CASCADE_STREAM_POINTS,
  getEffectiveDarkness,
  getExpansionCoastlinePoints,
  getIslandCoastlinePoints,
  getSecondaryMainIslandCoastlinePoints,
  INTER_ISLAND_HIGHWAY,
  MAIN_SEA_BRIDGE,
  MAIN_STREAM_POINTS,
  VEHICLE_SPECS,
  VEHICLE_SPEED_TO_KMH,
} from '../utils/gameSimulation';
import { ItemIcon, StructureIcon } from './GameIcons';

interface HUDProps {
  gameState: GameState;
  settings: GameSettings;
  nearestTarget: InteractionTarget | null;
  nearbyTargets?: InteractionTarget[];
  boardableBoat?: { boat: BoatState; dist: number } | null;
  activeBoat?: BoatState | null;
  boardableVehicle?: { vehicle: VehicleState; dist: number } | null;
  activeVehicle?: VehicleState | null;
  autosaveNotice: string | null;
  buildModeStructure: StructureType | null;
  buildPreviewPos: { x: number; y: number };
  isSprinting: boolean;
  comboCount?: number;
  powerCooldown?: number;
  activeEvent?: IslandEvent | null;
  isAiming?: boolean;
  bowCharge?: number;
  hitMarkerAt?: number;
  onToggleSprint: (val?: boolean) => void;
  onJump: () => void;
  onPowerStrike?: () => void;
  onToggleAim?: (val?: boolean) => void;
  onStartFire?: () => void;
  onReleaseFire?: () => void;
  onReload?: () => void;
  onJoystickMove: (vec: { x: number; y: number }) => void;
  onSelectHotbar: (index: number) => void;
  onSelectWeaponItem?: (id: ItemId) => void;
  onOpenOverlay: (overlay: OverlayId) => void;
  onInteract: () => void;
  onInteractTarget?: (target: InteractionTarget) => void;
  onBoardBoat?: (boatId: string) => void;
  onExitBoat?: () => void;
  onBoatSpeedChange?: (deltaSpeed: number) => void;
  onBoardVehicle?: (vehicleId: string) => void;
  onExitVehicle?: () => void;
  onVehicleGearChange?: (gear: 1 | 2 | 3 | 4) => void;
  onVehicleControlChange?: (ctrl: { steer: number; throttle: number; handbrake: boolean }) => void;
  onVehicleHorn?: () => void;
  onAttack: () => void;
  onSelectBuildStructure: (type: StructureType) => void;
  onConfirmBuild: () => void;
  onCancelBuild: () => void;
  onToggleDayNightPreview?: () => void;
  onToggleCameraMode?: () => void;
  onRotateCamera?: (deltaYaw: number) => void;
}

export const HUD: React.FC<HUDProps> = ({
  gameState,
  settings,
  nearestTarget,
  nearbyTargets,
  boardableBoat = null,
  activeBoat = null,
  boardableVehicle = null,
  activeVehicle = null,
  autosaveNotice,
  buildModeStructure,
  buildPreviewPos,
  isSprinting,
  comboCount = 0,
  powerCooldown = 0,
  activeEvent = null,
  isAiming = false,
  bowCharge = 0,
  hitMarkerAt: _hitMarkerAt = 0,
  onToggleSprint,
  onJump,
  onPowerStrike,
  onToggleAim,
  onStartFire,
  onReleaseFire,
  onReload,
  onJoystickMove,
  onSelectHotbar,
  onSelectWeaponItem,
  onOpenOverlay,
  onInteract,
  onInteractTarget,
  onBoardBoat,
  onExitBoat,
  onBoatSpeedChange,
  onBoardVehicle,
  onExitVehicle,
  onVehicleGearChange,
  onVehicleControlChange,
  onVehicleHorn,
  onAttack,
  onSelectBuildStructure,
  onConfirmBuild,
  onCancelBuild,
  onToggleDayNightPreview,
  onToggleCameraMode,
  onRotateCamera,
}) => {
  const { meters, player, inventory, day, timeOfDay, activeRegion, scoutTimer, clues } = gameState;
  const boatMode = player.boatMode || 'on_foot';
  const isDrivingBoat = boatMode === 'driving' && Boolean(activeBoat);
  const isBoatTransition = boatMode === 'boarding' || boatMode === 'exiting';
  const isDrivingCar = (player.vehicleMode || 'on_foot') === 'driving_car' && Boolean(activeVehicle);
  const lang = settings.language || 'fa';
  const region = activeRegion || 'main';
  const weather = gameState.weather || 'clear';
  const dayInfo = getEffectiveDarkness(timeOfDay, region, weather);
  const foodTotal =
    (inventory.berries || 0) +
    (inventory.carrots || 0) +
    (inventory.stew || 0) +
    (inventory.egg || 0) +
    (inventory.coconut || 0) +
    (inventory.tropical_fish || 0) +
    (inventory.grilled_fish || 0);
  const hasUndiscoveredClues = clues.some((c) => !c.discovered);
  const regionLabel = trRegion(lang, region, REGION_META[region]).name;
  const tensionLevel = gameState.tensionLevel || 0;
  const jumpCooldown = player.jumpCooldown || 0;
  const showMinimap = settings.showMinimap !== false;

  const phaseTranslated =
    dayInfo.phaseName === 'Dawn'
      ? t(lang, 'dawn')
      : dayInfo.phaseName === 'Dusk'
      ? t(lang, 'dusk')
      : dayInfo.phaseName === 'Night'
      ? t(lang, 'night')
      : t(lang, 'daytime');

  const weatherLabel =
    lang === 'fa'
      ? WEATHER_FA[weather]
      : t(
          lang,
          weather === 'clear'
            ? 'weatherClear'
            : weather === 'cloudy'
            ? 'weatherCloudy'
            : weather === 'mist'
            ? 'weatherMist'
            : weather === 'rain'
            ? 'weatherRain'
            : weather === 'storm'
            ? 'weatherStorm'
            : 'weatherAshfall'
        );

  const equippedDef = ITEMS[player.equippedTool];
  const equippedTp = equippedDef?.toolPower;
  const isFirearm = Boolean(equippedTp?.firearm);
  const isBow = Boolean(equippedTp?.ranged);
  const isRangedWeapon = isFirearm || isBow;
  const baseMagSize = equippedTp?.magSize || 0;
  const hasExtMag = Boolean(player.weaponMods?.[player.equippedTool]?.includes('ext_mag'));
  const magSize = hasExtMag ? Math.round(baseMagSize * 1.5) : baseMagSize;
  const magLoaded = isFirearm ? player.magazine?.[player.equippedTool] ?? magSize : 0;
  const reserveAmmo = equippedTp?.ammoId ? inventory[equippedTp.ammoId] || 0 : 0;
  const isReloading = (player.reloadTimer || 0) > 0;

  const [weaponDrawerOpen, setWeaponDrawerOpen] = useState(false);
  const touchCtrlRef = useRef({ steer: 0, throttle: 0, handbrake: false });
  const updateTouchCarCtrl = (patch: Partial<{ steer: number; throttle: number; handbrake: boolean }>) => {
    touchCtrlRef.current = { ...touchCtrlRef.current, ...patch };
    onVehicleControlChange?.(touchCtrlRef.current);
  };

  const ownedWeapons = useMemo(() => {
    return (Object.keys(ITEMS) as ItemId[]).filter((id) => {
      const item = ITEMS[id];
      return (inventory[id] || 0) > 0 && item.equipSlot === 'tool';
    });
  }, [inventory]);

  const currentPalace = useMemo(
    () => (region === 'main' ? getPalaceAt(player.x, player.y) : null),
    [player.x, player.y, region]
  );

  const touchOpacity = Math.max(0.35, Math.min(1, (settings.touchControlOpacity ?? 85) / 100));
  const rightDockTargets = useMemo(() => {
    if (nearbyTargets && nearbyTargets.length > 0) return nearbyTargets;
    return nearestTarget ? [nearestTarget] : [];
  }, [nearbyTargets, nearestTarget]);

  const renderTargetIcon = (target: InteractionTarget) => {
    const idLower = target.id.toLowerCase();
    if (
      target.kind === 'structure' &&
      (idLower.includes('campfire') || target.label.includes('آتش') || target.label.toLowerCase().includes('campfire'))
    ) {
      return <Flame className="w-4 h-4 text-orange-400 shrink-0" />;
    }
    switch (target.icon) {
      case 'axe':
        return <Trees className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'pick':
        return <Pickaxe className="w-4 h-4 text-amber-300 shrink-0" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'book':
        return <BookOpen className="w-4 h-4 text-amber-200 shrink-0" />;
      case 'boat':
        return <Compass className="w-4 h-4 text-cyan-300 shrink-0" />;
      case 'heart':
        return <Heart className="w-4 h-4 text-rose-400 shrink-0" />;
      case 'food':
        return <Utensils className="w-4 h-4 text-amber-300 shrink-0" />;
      case 'chest':
        return <Sparkles className="w-4 h-4 text-gold shrink-0" />;
      case 'home':
      case 'bed':
        return <Home className="w-4 h-4 text-gold shrink-0" />;
      default:
        return <Hand className="w-4 h-4 text-lime-300 shrink-0" />;
    }
  };

  const minimapData = useMemo(() => {
    const bounds = getRegionBounds(region);
    if (region === 'main') {
      const toRawPts = (pts: { x: number; y: number }[]) =>
        pts.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
      return {
        bounds,
        coastPts: toRawPts(getIslandCoastlinePoints('main', 42, 0)),
        grassPts: toRawPts(getIslandCoastlinePoints('main', 42, -62)),
        secondaryCoastPts: toRawPts(getSecondaryMainIslandCoastlinePoints(32, 0)),
        secondaryGrassPts: toRawPts(getSecondaryMainIslandCoastlinePoints(32, -55)),
        northCoastPts: toRawPts(getExpansionCoastlinePoints('northern', 48, 0)),
        northGrassPts: toRawPts(getExpansionCoastlinePoints('northern', 48, -110)),
        southCoastPts: toRawPts(getExpansionCoastlinePoints('southern', 48, 0)),
        southGrassPts: toRawPts(getExpansionCoastlinePoints('southern', 48, -110)),
        driveCoastPts: toRawPts(getExpansionCoastlinePoints('driving', 48, 0)),
        driveGrassPts: toRawPts(getExpansionCoastlinePoints('driving', 48, -110)),
      };
    }
    const steps = 34;
    const spanX = Math.max(1, bounds.maxX - bounds.minX);
    const spanY = Math.max(1, bounds.maxY - bounds.minY);
    const mapPts = (pts: { x: number; y: number }[]) =>
      pts
        .map(
          (p) =>
            `${(((p.x - bounds.minX) / spanX) * 100).toFixed(1)},${(((p.y - bounds.minY) / spanY) * 70).toFixed(1)}`
        )
        .join(' ');
    return {
      bounds,
      coastPts: mapPts(getIslandCoastlinePoints(region, steps, 0)),
      grassPts: mapPts(
        getIslandCoastlinePoints(region, steps, region === 'sunken_vault' ? -15 : -62)
      ),
      secondaryCoastPts: '',
      secondaryGrassPts: '',
      northCoastPts: '',
      northGrassPts: '',
      southCoastPts: '',
      southGrassPts: '',
      driveCoastPts: '',
      driveGrassPts: '',
    };
  }, [region]);

  // Virtual Joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    onJoystickMove({
      x: maxR > 0 ? kx / maxR : 0,
      y: maxR > 0 ? ky / maxR : 0,
    });
  };

  const resetJoystick = () => {
    activePointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove({ x: 0, y: 0 });
  };

  // Hold-to-accelerate / decelerate timer for boat speed buttons
  const boatHoldIntervalRef = useRef<number | null>(null);
  const stopBoatSpeedHold = () => {
    if (boatHoldIntervalRef.current !== null) {
      window.clearInterval(boatHoldIntervalRef.current);
      boatHoldIntervalRef.current = null;
    }
  };
  const startBoatSpeedHold = (deltaStep: number) => {
    stopBoatSpeedHold();
    onBoatSpeedChange?.(deltaStep);
    boatHoldIntervalRef.current = window.setInterval(() => {
      onBoatSpeedChange?.(deltaStep * 0.55);
    }, 110);
  };

  if (buildModeStructure) {
    const check = canPlaceStructure(buildModeStructure, buildPreviewPos.x, buildPreviewPos.y, gameState);
    const structureList: StructureType[] = [
      'house',
      'storage',
      'farm',
      'workshop',
      'wall',
      'watchtower',
      'arrow_tower',
      'campfire',
      'well',
      'torch_post',
      'bridge',
    ];

    return (
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
        <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-hud-scrim/90 border-2 border-wood-border shadow-lg">
            <Hammer className="w-5 h-5 text-gold shrink-0" />
            <div>
              <h2 className="font-headline text-xl leading-tight text-on-hud-scrim">
                {t(lang, 'buildModeTitle')}
              </h2>
              <p className="text-xs text-dark-primary">
                {check.valid ? t(lang, 'selectStructure') : t(lang, 'invalidSpot')} · {check.reason}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancelBuild}
            className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 shadow-lg active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
          >
            <X className="w-4 h-4" />
            <span className="font-label text-sm whitespace-nowrap">{t(lang, 'cancel')}</span>
          </button>
        </header>

        <footer className="pointer-events-auto flex flex-wrap items-end justify-between gap-3">
          <nav
            aria-label={t(lang, 'selectStructure')}
            className="flex items-center gap-1.5 p-2 rounded-2xl bg-light-surface-container text-light-on-surface border-4 border-wood-border shadow-2xl overflow-x-auto max-w-full"
          >
            {structureList.map((stType) => {
              const def = STRUCTURES[stType];
              const trDef = trStructure(lang, stType, def.name, def.description);
              const selected = buildModeStructure === stType;
              const canAfford = def.costs.every((c) => (inventory[c.itemId] || 0) >= c.qty);
              return (
                <button
                  key={stType}
                  type="button"
                  onClick={() => onSelectBuildStructure(stType)}
                  className={`min-w-[82px] px-2 py-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 transition-transform active:translate-y-0.5 ${
                    selected
                      ? 'bg-light-primary-container text-light-on-primary border-gold shadow'
                      : canAfford
                      ? 'bg-light-surface-container-low text-light-on-surface border-wood-border'
                      : 'bg-light-surface-dim text-light-on-surface-variant border-light-outline-variant opacity-75'
                  }`}
                >
                  <StructureIcon type={stType} className="w-7 h-7" />
                  <span className="font-label text-[11px] whitespace-nowrap">{trDef.name}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-90">
                    {def.costs.map((c) => `${c.qty}${c.itemId[0].toUpperCase()}`).join(' ')}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            disabled={!check.valid}
            onClick={onConfirmBuild}
            className={`inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-xl border-2 border-wood-border border-b-4 shadow-xl transition-transform ${
              check.valid
                ? 'bg-light-primary-container text-light-on-primary active:translate-y-0.5 active:border-b-2'
                : 'bg-dark-surface-container-high text-dark-on-surface-variant opacity-60 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-label text-sm whitespace-nowrap">{t(lang, 'placeHere')}</span>
          </button>
        </footer>
      </div>
    );
  }

  const meterTrackClass = settings.highContrastMeters
    ? 'bg-black border-2 border-white'
    : 'bg-dark-surface-container-lowest border border-wood-border';

  const controlSize = settings.controlSize || (settings.largeControls ? 'large' : 'standard');
  const joySize =
    controlSize === 'compact'
      ? 'w-26 h-26 sm:w-32 sm:h-32'
      : controlSize === 'large'
      ? 'w-34 h-34 sm:w-40 sm:h-40'
      : 'w-30 h-30 sm:w-36 sm:h-36';
  const interactSize =
    controlSize === 'compact'
      ? 'w-14 h-14 sm:w-16 sm:h-16'
      : controlSize === 'large'
      ? 'w-18 h-18 sm:w-20 sm:h-20'
      : 'w-16 h-16 sm:w-18 sm:h-18';
  const secondaryActionSize =
    controlSize === 'compact'
      ? 'w-11 h-11 sm:w-12 sm:h-12'
      : controlSize === 'large'
      ? 'w-13 h-13 sm:w-15 sm:h-15'
      : 'w-12 h-12 sm:w-14 sm:h-14';
  const miniActionSize =
    controlSize === 'large' ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-10 h-10 sm:w-11 sm:h-11';

  const eventCompass = useMemo(() => {
    if (!activeEvent) return null;
    const dx = activeEvent.x - player.x;
    const dy = activeEvent.y - player.y;
    const dist = Math.round(Math.hypot(dx, dy) / 10);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const dirs =
      lang === 'fa'
        ? ['شرق', 'جنوب‌شرق', 'جنوب', 'جنوب‌غرب', 'غرب', 'شمال‌غرب', 'شمال', 'شمال‌شرق']
        : ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const idx = Math.round((((angle % 360) + 360) % 360) / 45) % 8;
    return { dist, dir: dirs[idx] };
  }, [activeEvent, player.x, player.y, lang]);

  const renderWeatherIcon = () => {
    if (region === 'sunken_vault') return null;
    if (weather === 'storm') return <CloudLightning className="w-3.5 h-3.5 text-gold shrink-0" />;
    if (weather === 'rain') return <CloudRain className="w-3.5 h-3.5 text-thirst shrink-0" />;
    if (weather === 'mist' || weather === 'cloudy') {
      return <Cloud className="w-3.5 h-3.5 text-dark-on-surface-variant shrink-0" />;
    }
    if (weather === 'ashfall') return <Flame className="w-3.5 h-3.5 text-health shrink-0" />;
    return null;
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
      {/* Subtle top-and-bottom edge scrims for guaranteed HUD legibility */}
      <div
        className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-hud-scrim/55 to-transparent pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* TOP HUD ROW */}
      <header className="flex items-start justify-between gap-2 sm:gap-3">
        {/* TOP-LEFT: Explorer Portrait, Gold Level Pill, 2x2 Survival Meters & Corner Event/Combo Badges */}
        <div className="flex flex-col items-start gap-1.5 shrink-0">
          <section
            aria-label="Explorer status and survival meters"
            className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 sm:p-2 shadow-md shrink-0"
          >
            <button
              type="button"
              onClick={() => onOpenOverlay('skills')}
              aria-label={t(lang, 'skillsTitle')}
              title={t(lang, 'skillsTitle')}
              className="relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-gold active:scale-95 transition-transform"
            >
              <div className="w-12 h-12 sm:w-15 sm:h-15 rounded-full overflow-hidden border-2 border-gold bg-light-secondary">
                <img
                  src="/assets/game/explorer_portrait.png"
                  alt="Explorer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 inline-flex items-center justify-center min-w-6 h-6 px-1 rounded-full bg-gold text-on-gold border-2 border-wood-border font-mono text-xs font-bold tabular-nums shadow-sm">
                {player.level}
              </span>
              {player.skillPoints > 0 && (
                <span
                  aria-label={t(lang, 'skillPointsAvail')}
                  className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-light-primary-container border-2 border-wood-border"
                />
              )}
            </button>

            {/* 2x2 Compact Survival Meters */}
            <div className="grid grid-cols-2 gap-x-2.5 sm:gap-x-3.5 gap-y-1 min-w-[158px] sm:min-w-[216px]">
              {[
                { label: t(lang, 'health'), val: meters.health, color: 'bg-health', icon: <Heart className="w-3.5 h-3.5 text-health fill-health" /> },
                { label: t(lang, 'hunger'), val: meters.hunger, color: 'bg-hunger', icon: <Utensils className="w-3.5 h-3.5 text-hunger" /> },
                { label: t(lang, 'thirst'), val: meters.thirst, color: 'bg-thirst', icon: <Droplets className="w-3.5 h-3.5 text-thirst fill-thirst" /> },
                { label: t(lang, 'energy'), val: meters.energy, color: 'bg-energy', icon: <Zap className="w-3.5 h-3.5 text-energy fill-energy" /> },
              ].map((m) => (
                <div key={m.label} className="flex items-center gap-1" title={m.label}>
                  <span className="shrink-0">{m.icon}</span>
                  <div
                    className={`w-12 sm:w-19 h-2.5 sm:h-3 rounded-full overflow-hidden ${meterTrackClass}`}
                    role="progressbar"
                    aria-label={m.label}
                    aria-valuenow={Math.round(m.val)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className={`h-full ${m.color} rounded-full transition-all duration-200`}
                      style={{ width: `${Math.max(0, Math.min(100, m.val))}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-on-hud-scrim font-bold w-6 text-right tabular-nums">
                    {Math.round(m.val)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Corner-anchored Combo & Event badges (never in center screen) */}
          {(comboCount >= 2 || (activeEvent && eventCompass)) && (
            <div className="flex flex-wrap items-center gap-1.5 max-w-[260px] sm:max-w-xs">
              {comboCount >= 2 && (
                <div className="inline-flex items-center gap-1 bg-gold text-on-gold border-2 border-wood-border rounded-full px-2.5 py-0.5 shadow-md">
                  <Flame className="w-3 h-3 fill-current shrink-0" />
                  <span className="font-mono text-[11px] font-extrabold tabular-nums whitespace-nowrap">
                    {comboCount}
                    {t(lang, 'comboSuffix')}
                  </span>
                </div>
              )}
              {activeEvent && eventCompass && (
                <div
                  className={`inline-flex items-center gap-1 bg-hud-scrim/90 border-2 ${
                    activeEvent.kind === 'raid' ? 'border-health' : 'border-gold'
                  } rounded-full px-2.5 py-0.5 shadow-md`}
                >
                  {activeEvent.kind === 'raid' ? (
                    <Swords className="w-3 h-3 text-health shrink-0" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-gold shrink-0" />
                  )}
                  <span className="font-label text-[11px] text-on-hud-scrim truncate max-w-[190px]">
                    {activeEvent.title} ·{' '}
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        activeEvent.kind === 'raid' ? 'text-health' : 'text-gold'
                      }`}
                    >
                      {activeEvent.kind === 'frenzy'
                        ? lang === 'fa'
                          ? 'اسکله مرجانی'
                          : 'Reef Docks'
                        : `${eventCompass.dist}m ${eventCompass.dir}`}
                    </span>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Carried Resource Counters + Day/Phase/Weather/Region + Palace Floor + Alerts */}
        <section
          aria-label="Carried resources and island time"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
            <div className="flex items-center gap-1" title={trItem(lang, 'wood', ITEMS.wood.name, '', '').name}>
              <ItemIcon id="wood" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.wood || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title={trItem(lang, 'stone', ITEMS.stone.name, '', '').name}>
              <ItemIcon id="stone" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.stone || 0}
              </span>
            </div>
            <span className="w-px h-3.5 bg-wood-highlight/40" />
            <div className="flex items-center gap-1" title={t(lang, 'food')}>
              <ItemIcon id="berries" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {foodTotal}
              </span>
            </div>
            <span className="hidden lg:inline-block w-px h-3.5 bg-wood-highlight/40" />
            <div className="hidden lg:flex items-center gap-1" title={trItem(lang, 'metal', ITEMS.metal.name, '', '').name}>
              <ItemIcon id="metal" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="font-mono text-xs sm:text-sm text-on-hud-scrim font-bold tabular-nums">
                {inventory.metal || 0}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDayNightPreview}
            title={`${phaseTranslated} · ${weatherLabel} · ${regionLabel}`}
            className="inline-flex items-center gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-full px-2.5 sm:px-3 py-1 shadow-md hover:border-gold active:translate-y-0.5 transition-transform duration-75"
          >
            {dayInfo.isNight ? (
              <Moon className="w-4 h-4 text-dark-tertiary shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-gold shrink-0" />
            )}
            {renderWeatherIcon()}
            <span className="font-label text-[11px] sm:text-xs text-on-hud-scrim whitespace-nowrap">
              {t(lang, 'dayLabel')} {day} · {phaseTranslated} · {regionLabel}
            </span>
          </button>

          {currentPalace && (
            <div className="inline-flex items-center gap-1.5 bg-light-secondary/95 text-light-on-secondary border-2 border-gold rounded-full px-2.5 py-1 shadow-md">
              <Building2 className="w-3.5 h-3.5 text-gold shrink-0" />
              <span className="font-label text-[11px] whitespace-nowrap">
                {currentPalace.palace.id === 'solarium' ? t(lang, 'palace1Name') : t(lang, 'palace2Name')} ·{' '}
                {(player.floor || 0) >= 2 || (player.elevation || 0) > 120
                  ? t(lang, 'thirdFloor')
                  : (player.floor || 0) === 1 || (player.elevation || 0) > 36
                  ? t(lang, 'upperFloor')
                  : t(lang, 'groundFloor')}
              </span>
            </div>
          )}

          {player.isSwimming && (
            <div className="inline-flex items-center gap-1 bg-thirst/90 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
              <Waves className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">
                {lang === 'fa' ? 'در حال شنا' : 'Swimming'}
              </span>
            </div>
          )}

          {tensionLevel > 0.35 && (
            <div className="inline-flex items-center gap-1 bg-health/95 border-2 border-wood-border rounded-full px-2.5 py-1 shadow-md">
              <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="font-label text-[11px] text-white whitespace-nowrap">
                {dayInfo.isNight ? t(lang, 'dangerNight') : t(lang, 'dangerRaid')}
              </span>
            </div>
          )}

          {scoutTimer > 0 && (
            <div className="inline-flex items-center gap-1 bg-hud-scrim/90 border-2 border-gold rounded-full px-2.5 py-1 shadow-md">
              <Radar className="w-3.5 h-3.5 text-gold" />
              <span className="font-mono text-[11px] font-bold text-gold tabular-nums">
                {t(lang, 'scoutActive')} {Math.ceil(scoutTimer)}s
              </span>
            </div>
          )}
        </section>

        {/* TOP-RIGHT: Quick Navigation + Optional Live Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <nav aria-label="Game menus" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenOverlay('farming')}
              aria-label={t(lang, 'farm')}
              title={t(lang, 'farmingTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Sprout className="w-5 h-5 text-dark-primary" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('building')}
              aria-label={t(lang, 'build')}
              title={t(lang, 'buildModeTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Hammer className="w-5 h-5 text-gold" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label={t(lang, 'map')}
              title={t(lang, 'mapTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <MapIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('missions')}
              aria-label={t(lang, 'journal')}
              title={t(lang, 'missionsTitle')}
              className="relative w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <BookOpen className="w-5 h-5" />
              {hasUndiscoveredClues && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 inline-block w-3.5 h-3.5 rounded-full bg-gold border-2 border-wood-border"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenOverlay('pause_settings')}
              aria-label={t(lang, 'settings')}
              title={t(lang, 'pausedSettingsTitle')}
              className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75 shadow-md"
            >
              <Pause className="w-5 h-5" />
            </button>
          </nav>

          {showMinimap && (
            <button
              type="button"
              onClick={() => onOpenOverlay('map')}
              aria-label={t(lang, 'mapTitle')}
              title={t(lang, 'mapTitle')}
              className="hidden [@media(min-width:640px)_and_(min-height:540px)]:block w-28 h-20 rounded-lg bg-[#084C7F]/90 border-2 border-wood-border shadow-lg overflow-hidden hover:border-gold active:scale-95 transition-transform"
            >
              {region === 'main' ? (
                <svg
                  viewBox={`${Math.round(player.x - 2400)} ${Math.round(player.y - 1680)} 4800 3360`}
                  className="w-full h-full"
                >
                  <rect
                    x={Math.round(player.x - 2500)}
                    y={Math.round(player.y - 1800)}
                    width="5000"
                    height="3600"
                    fill="#0B5E9C"
                  />
                  {/* Starter + Stormfang + Northern + Southern + Driving Islands */}
                  <polygon points={minimapData.coastPts} fill="#EED08B" />
                  <polygon points={minimapData.grassPts} fill="#589D32" />
                  <polygon points={minimapData.secondaryCoastPts} fill="#D8BD7F" />
                  <polygon points={minimapData.secondaryGrassPts} fill="#366E3E" />
                  <polygon points={minimapData.northCoastPts} fill="#CBD5E1" />
                  <polygon points={minimapData.northGrassPts} fill="#3D6B52" />
                  <polygon points={minimapData.southCoastPts} fill="#E5B97C" />
                  <polygon points={minimapData.southGrassPts} fill="#B87143" />
                  <polygon points={minimapData.driveCoastPts} fill="#E5CF92" />
                  <polygon points={minimapData.driveGrassPts} fill="#4E7840" />

                  {/* Northern Cobble Loop */}
                  <ellipse
                    cx={NORTHERN_ISLAND_ELLIPSE.cx}
                    cy={NORTHERN_ISLAND_ELLIPSE.cy}
                    rx={3350}
                    ry={2450}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="120"
                  />
                  {/* Southern Canyon Road Loop */}
                  <ellipse
                    cx={SOUTHERN_ISLAND_ELLIPSE.cx}
                    cy={SOUTHERN_ISLAND_ELLIPSE.cy}
                    rx={3300}
                    ry={2400}
                    fill="none"
                    stroke="#9A6238"
                    strokeWidth="120"
                  />
                  {/* 5x Driving Island Speedway Oval & Cross Highways */}
                  <ellipse
                    cx={DRIVING_ISLAND_ELLIPSE.cx}
                    cy={DRIVING_ISLAND_ELLIPSE.cy}
                    rx={5300}
                    ry={4250}
                    fill="none"
                    stroke="#2B303A"
                    strokeWidth="220"
                  />
                  <line
                    x1={9350}
                    y1={DRIVING_ISLAND_ELLIPSE.cy}
                    x2={23650}
                    y2={DRIVING_ISLAND_ELLIPSE.cy}
                    stroke="#2B303A"
                    strokeWidth="170"
                  />
                  <line
                    x1={DRIVING_ISLAND_ELLIPSE.cx}
                    y1={-4050}
                    x2={DRIVING_ISLAND_ELLIPSE.cx}
                    y2={7650}
                    stroke="#2B303A"
                    strokeWidth="170"
                  />
                  {/* Inter-Island Expressway connecting Starter Main Island & Giant Northern Island */}
                  <line
                    x1={INTER_ISLAND_HIGHWAY.xCenter}
                    y1={INTER_ISLAND_HIGHWAY.yMin}
                    x2={INTER_ISLAND_HIGHWAY.xCenter}
                    y2={INTER_ISLAND_HIGHWAY.yMax}
                    stroke="#2B303A"
                    strokeWidth="220"
                  />
                  <line
                    x1={INTER_ISLAND_HIGHWAY.xCenter}
                    y1={INTER_ISLAND_HIGHWAY.yMin}
                    x2={INTER_ISLAND_HIGHWAY.xCenter}
                    y2={INTER_ISLAND_HIGHWAY.yMax}
                    stroke="#FACC15"
                    strokeWidth="28"
                    strokeDasharray="110 90"
                  />
                  <line
                    x1={MAIN_SEA_BRIDGE.xMin}
                    y1={MAIN_SEA_BRIDGE.yCenter}
                    x2={MAIN_SEA_BRIDGE.xMax}
                    y2={MAIN_SEA_BRIDGE.yCenter}
                    stroke="#E3AA6B"
                    strokeWidth="110"
                    strokeLinecap="round"
                  />
                  <polyline
                    fill="none"
                    stroke="#29B6F6"
                    strokeWidth="75"
                    points={MAIN_STREAM_POINTS.map(([wx, wy]) => `${wx},${wy}`).join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#29B6F6"
                    strokeWidth="65"
                    points={CASCADE_STREAM_POINTS.map(([wx, wy]) => `${wx},${wy}`).join(' ')}
                  />
                  <rect x={2510} y={2050} width="220" height="160" fill="#F5B82E" stroke="#4C2700" strokeWidth="28" />
                  <rect x={6530} y={1340} width="580" height="480" fill="#10B981" stroke="#064E3B" strokeWidth="32" />
                  {(gameState.boats || []).map((b) => (
                    <circle
                      key={b.id}
                      cx={b.x}
                      cy={b.y}
                      r="90"
                      fill={b.occupant === 'player' ? '#38BDF8' : '#E0F7FA'}
                      stroke="#0C4A6E"
                      strokeWidth="28"
                    />
                  ))}
                  {(gameState.vehicles || [])
                    .filter((v) => v.hp > 0)
                    .map((v) => (
                      <rect
                        key={v.id}
                        x={v.x - 75}
                        y={v.y - 55}
                        width="150"
                        height="110"
                        rx="22"
                        fill={
                          v.occupant === 'enemy'
                            ? '#EF4444'
                            : v.occupant === 'player'
                            ? '#38BDF8'
                            : '#F5B82E'
                        }
                        stroke="#111827"
                        strokeWidth="26"
                      />
                    ))}
                  {gameState.structures.map((st) => (
                    <rect
                      key={st.id}
                      x={st.x - 45}
                      y={st.y - 45}
                      width="90"
                      height="90"
                      fill={st.type === 'campfire' ? '#FF7043' : '#FFD54F'}
                    />
                  ))}
                  {WAYSTONES.filter((w) => w.region === 'main').map((ws) => {
                    const active = (gameState.discoveredWaystones || []).includes(ws.id);
                    return (
                      <circle
                        key={ws.id}
                        cx={ws.x}
                        cy={ws.y}
                        r="85"
                        fill={active ? '#4DD0E1' : '#90A4AE'}
                        stroke="#0F172A"
                        strokeWidth="26"
                      />
                    );
                  })}
                  {gameState.companion && (
                    <circle
                      cx={gameState.companion.x}
                      cy={gameState.companion.y}
                      r="110"
                      fill="#10B981"
                      stroke="#090B0E"
                      strokeWidth="36"
                    />
                  )}
                  <circle cx={player.x} cy={player.y} r="145" fill="#F5B82E" stroke="#1B1108" strokeWidth="45" />
                </svg>
              ) : (
                <svg viewBox="0 0 100 70" className="w-full h-full">
                  <rect
                    width="100"
                    height="70"
                    fill={
                      region === 'sunken_vault'
                        ? '#101422'
                        : region === 'ashpeak_isle'
                        ? '#242930'
                        : region === 'shadow_hollow'
                        ? '#133131'
                        : '#0B5E9C'
                    }
                  />
                  <polygon
                    points={minimapData.coastPts}
                    fill={
                      region === 'sunken_vault'
                        ? '#2A3042'
                        : region === 'ashpeak_isle'
                        ? '#5D5650'
                        : region === 'shadow_hollow'
                        ? '#8E7D60'
                        : '#EED08B'
                    }
                  />
                  <polygon
                    points={minimapData.grassPts}
                    fill={
                      region === 'sunken_vault'
                        ? '#3A4159'
                        : region === 'ashpeak_isle'
                        ? '#383330'
                        : region === 'shadow_hollow'
                        ? '#3D5C3A'
                        : region === 'emerald_jungle'
                        ? '#2E7D32'
                        : '#589D32'
                    }
                  />
                  {(gameState.boats || [])
                    .filter((b) => (b.region || 'main') === region)
                    .map((b) => (
                      <circle
                        key={b.id}
                        cx={((b.x - minimapData.bounds.minX) / Math.max(1, minimapData.bounds.maxX - minimapData.bounds.minX)) * 100}
                        cy={((b.y - minimapData.bounds.minY) / Math.max(1, minimapData.bounds.maxY - minimapData.bounds.minY)) * 70}
                        r="2.1"
                        fill={b.occupant === 'player' ? '#38BDF8' : '#E0F7FA'}
                        stroke="#0C4A6E"
                        strokeWidth="0.6"
                      />
                    ))}
                  {WAYSTONES.filter((w) => w.region === region).map((ws) => {
                    const active = (gameState.discoveredWaystones || []).includes(ws.id);
                    return (
                      <circle
                        key={ws.id}
                        cx={((ws.x - minimapData.bounds.minX) / Math.max(1, minimapData.bounds.maxX - minimapData.bounds.minX)) * 100}
                        cy={((ws.y - minimapData.bounds.minY) / Math.max(1, minimapData.bounds.maxY - minimapData.bounds.minY)) * 70}
                        r="1.9"
                        fill={active ? '#4DD0E1' : '#90A4AE'}
                        stroke="#0F172A"
                        strokeWidth="0.6"
                      />
                    );
                  })}
                  {gameState.companion && (
                    <circle
                      cx={((gameState.companion.x - minimapData.bounds.minX) / Math.max(1, minimapData.bounds.maxX - minimapData.bounds.minX)) * 100}
                      cy={((gameState.companion.y - minimapData.bounds.minY) / Math.max(1, minimapData.bounds.maxY - minimapData.bounds.minY)) * 70}
                      r="2.2"
                      fill="#10B981"
                      stroke="#090B0E"
                      strokeWidth="0.7"
                    />
                  )}
                  <circle
                    cx={((player.x - minimapData.bounds.minX) / Math.max(1, minimapData.bounds.maxX - minimapData.bounds.minX)) * 100}
                    cy={((player.y - minimapData.bounds.minY) / Math.max(1, minimapData.bounds.maxY - minimapData.bounds.minY)) * 70}
                    r="3"
                    fill="#F5B82E"
                    stroke="#1B1108"
                    strokeWidth="1"
                  />
                </svg>
              )}
            </button>
          )}

          {/* Compact 3D Camera Perspective & Orbit Controls */}
          <div className="flex items-center gap-1 ltr-controls">
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(Math.PI / 4)}
                aria-label="Orbit 3D camera left"
                title="Rotate Camera Left ([)"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleCameraMode && (
              <button
                type="button"
                onClick={onToggleCameraMode}
                aria-label={t(lang, 'camera')}
                title={`${t(lang, 'camera')} (V)`}
                className="px-2 h-8 rounded bg-hud-scrim/85 text-gold border border-wood-border inline-flex items-center gap-1 font-label text-[10px] hover:border-gold active:scale-95 shadow"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {settings.cameraMode === 'first_person'
                    ? t(lang, 'camFirst')
                    : settings.cameraMode === 'isometric'
                    ? t(lang, 'camIso')
                    : t(lang, 'camThird')}
                </span>
              </button>
            )}
            {onRotateCamera && (
              <button
                type="button"
                onClick={() => onRotateCamera(-Math.PI / 4)}
                aria-label="Orbit 3D camera right"
                title="Rotate Camera Right (])"
                className="w-8 h-8 rounded bg-hud-scrim/85 text-on-hud-scrim border border-wood-border flex items-center justify-center hover:border-gold active:scale-95 shadow"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {autosaveNotice && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-hud-scrim/90 text-dark-primary border border-wood-border shadow">
              <Save className="w-3 h-3 shrink-0" />
              <span className="font-label text-[11px] whitespace-nowrap">{autosaveNotice}</span>
            </div>
          )}
        </div>
      </header>

      {/* EMPTY CENTER SPACER — 100% CLEAN & UNOBSTRUCTED CENTER SCREEN */}
      <div className="pointer-events-none flex-1" aria-hidden="true" />

      {/* RIGHT-EDGE ENVIRONMENTAL INTERACTION DOCK + CONTEXTUAL BOAT / VEHICLE BOARD BUTTON */}
      {!isDrivingBoat && !isBoatTransition && !isDrivingCar && (rightDockTargets.length > 0 || boardableBoat || boardableVehicle) && (
        <aside
          aria-label={lang === 'fa' ? 'تعامل‌های محیطی' : 'Environmental Interactions'}
          dir="ltr"
          className="pointer-events-none fixed right-2 sm:right-4 top-[96px] bottom-[152px] sm:bottom-[174px] [@media(min-width:640px)_and_(min-height:540px)]:top-[204px] z-20 flex flex-col justify-center items-end"
        >
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2 max-h-full overflow-y-auto py-0.5 pr-0.5">
            {boardableVehicle && onBoardVehicle && (
              <button
                type="button"
                data-testid="board-car-btn"
                onClick={() => onBoardVehicle(boardableVehicle.vehicle.id)}
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
                className="group flex items-center justify-between gap-2.5 min-w-[180px] max-w-[280px] sm:min-w-[210px] sm:max-w-[310px] px-3 py-2 rounded-xl border-2 border-amber-300 bg-[#1F150B]/95 text-white shadow-xl ring-2 ring-amber-400/40 active:scale-95 transition-transform duration-75"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-amber-500/20 border border-amber-300/60">
                    <Car className="w-4 h-4 text-amber-300 shrink-0" />
                  </span>
                  <span className="font-label text-xs font-bold leading-tight whitespace-nowrap">
                    {lang === 'fa' ? boardableVehicle.vehicle.nameFa : boardableVehicle.vehicle.nameEn}
                  </span>
                </span>
                <span className="shrink-0 px-2.5 py-1 rounded-md font-label text-[11px] font-extrabold whitespace-nowrap bg-gold text-on-gold border border-amber-200 inline-flex items-center gap-1">
                  <span>{t(lang, 'boardCarBtn')}</span>
                  <span className="hidden sm:inline font-mono text-[9px] opacity-80">[E]</span>
                </span>
              </button>
            )}

            {boardableBoat && onBoardBoat && (
              <button
                type="button"
                data-testid="board-boat-btn"
                onClick={() => onBoardBoat(boardableBoat.boat.id)}
                dir={lang === 'fa' ? 'rtl' : 'ltr'}
                className="group flex items-center justify-between gap-2.5 min-w-[180px] max-w-[280px] sm:min-w-[210px] sm:max-w-[310px] px-3 py-2 rounded-xl border-2 border-cyan-300 bg-[#0D2235]/95 text-white shadow-xl ring-2 ring-cyan-400/40 active:scale-95 transition-transform duration-75"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-cyan-500/20 border border-cyan-300/60">
                    <Ship className="w-4 h-4 text-cyan-300 shrink-0" />
                  </span>
                  <span className="font-label text-xs font-bold leading-tight whitespace-nowrap">
                    {lang === 'fa' ? boardableBoat.boat.nameFa : boardableBoat.boat.nameEn}
                  </span>
                </span>
                <span className="shrink-0 px-2.5 py-1 rounded-md font-label text-[11px] font-extrabold whitespace-nowrap bg-cyan-400 text-[#091824] border border-cyan-200 inline-flex items-center gap-1">
                  <span>{t(lang, 'boardBoatBtn')}</span>
                  <span className="hidden sm:inline font-mono text-[9px] opacity-80">[E]</span>
                </span>
              </button>
            )}

            {rightDockTargets.map((target, idx) => {
              const isPrimary = idx === 0 && !boardableBoat;
              return (
                <button
                  key={`${target.kind}:${target.id}`}
                  type="button"
                  onClick={() => (onInteractTarget ? onInteractTarget(target) : onInteract())}
                  dir={lang === 'fa' ? 'rtl' : 'ltr'}
                  className={`group flex items-center justify-between gap-2 min-w-[144px] max-w-[215px] sm:min-w-[172px] sm:max-w-[248px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border-2 text-start transition-transform duration-75 active:scale-95 shadow-lg ${
                    isPrimary
                      ? 'bg-[#1B1108]/92 border-gold ring-1 ring-gold/45 text-on-hud-scrim'
                      : 'bg-[#1B1108]/85 border-wood-border hover:border-gold/80 text-on-hud-scrim'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isPrimary
                          ? 'bg-gold/18 border-gold/60'
                          : 'bg-dark-surface-container-high border-wood-border'
                      }`}
                    >
                      {renderTargetIcon(target)}
                    </span>
                    <span className="font-label text-[11px] sm:text-xs font-bold leading-tight truncate">
                      {target.label}
                    </span>
                  </span>

                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md font-label text-[10px] font-bold whitespace-nowrap border ${
                      isPrimary
                        ? 'bg-gold text-on-gold border-wood-border'
                        : 'bg-light-secondary text-light-on-secondary border-wood-border/80 group-hover:bg-gold group-hover:text-on-gold'
                    }`}
                  >
                    {isPrimary ? (
                      <span className="inline-flex items-center gap-1">
                        <span>{target.actionLabel}</span>
                        <span className="hidden sm:inline font-mono text-[9px] opacity-80">[E]</span>
                      </span>
                    ) : (
                      target.actionLabel
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* BOTTOM CONTROLS ROW (Locked LTR for reliable ergonomic mobile thumb layout) */}
      <footer className="ltr-controls flex items-end justify-between gap-2 sm:gap-4" dir="ltr">
        {/* BOTTOM-LEFT: Car Steering Pad OR Virtual Joystick */}
        {isDrivingCar ? (
          <div
            aria-label="Vehicle steering controls"
            data-testid="car-steer-controls"
            style={{ opacity: touchOpacity }}
            className="pointer-events-auto flex items-end gap-2 shrink-0 touch-none select-none"
          >
            <button
              type="button"
              aria-label="Steer Left"
              onPointerDown={(e) => {
                e.preventDefault();
                updateTouchCarCtrl({ steer: -1 });
              }}
              onPointerUp={() => updateTouchCarCtrl({ steer: 0 })}
              onPointerLeave={() => updateTouchCarCtrl({ steer: 0 })}
              onPointerCancel={() => updateTouchCarCtrl({ steer: 0 })}
              className="w-15 h-15 sm:w-18 sm:h-18 rounded-2xl bg-hud-scrim/90 border-2 border-wood-highlight border-b-4 text-on-hud-scrim flex items-center justify-center active:translate-y-0.5 active:border-gold shadow-lg"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              aria-label="Steer Right"
              onPointerDown={(e) => {
                e.preventDefault();
                updateTouchCarCtrl({ steer: 1 });
              }}
              onPointerUp={() => updateTouchCarCtrl({ steer: 0 })}
              onPointerLeave={() => updateTouchCarCtrl({ steer: 0 })}
              onPointerCancel={() => updateTouchCarCtrl({ steer: 0 })}
              className="w-15 h-15 sm:w-18 sm:h-18 rounded-2xl bg-hud-scrim/90 border-2 border-wood-highlight border-b-4 text-on-hud-scrim flex items-center justify-center active:translate-y-0.5 active:border-gold shadow-lg"
            >
              <ChevronRight className="w-7 h-7" />
            </button>
            <button
              type="button"
              aria-label={t(lang, 'carDriftBtn')}
              onPointerDown={(e) => {
                e.preventDefault();
                updateTouchCarCtrl({ handbrake: true });
              }}
              onPointerUp={() => updateTouchCarCtrl({ handbrake: false })}
              onPointerLeave={() => updateTouchCarCtrl({ handbrake: false })}
              onPointerCancel={() => updateTouchCarCtrl({ handbrake: false })}
              className="h-15 sm:h-18 px-3 rounded-2xl bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 font-label text-xs font-extrabold active:translate-y-0.5 shadow-lg"
            >
              {t(lang, 'carDriftBtn')}
            </button>
          </div>
        ) : (
          <div
            ref={joyBaseRef}
            aria-label="Virtual movement joystick"
            role="application"
            style={{ opacity: touchOpacity }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              activePointerRef.current = e.pointerId;
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerRef.current === e.pointerId) {
                updateJoystick(e.clientX, e.clientY);
              }
            }}
            onPointerUp={(e) => {
              if (activePointerRef.current === e.pointerId) {
                resetJoystick();
              }
            }}
            onPointerCancel={resetJoystick}
            className={`pointer-events-auto relative ${joySize} rounded-full bg-hud-scrim/55 border-2 border-wood-highlight/75 flex items-center justify-center shadow-lg touch-none select-none shrink-0`}
          >
            <ChevronUp className="w-4 h-4 absolute top-1.5 text-on-hud-scrim/70 pointer-events-none" />
            <ChevronDown className="w-4 h-4 absolute bottom-1.5 text-on-hud-scrim/70 pointer-events-none" />
            <ChevronLeft className="w-4 h-4 absolute left-1.5 text-on-hud-scrim/70 pointer-events-none" />
            <ChevronRight className="w-4 h-4 absolute right-1.5 text-on-hud-scrim/70 pointer-events-none" />
            <div
              style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
              className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-light-surface-container/95 border-4 border-wood-border shadow-md flex items-center justify-center pointer-events-none"
            >
              <div className="w-5 h-5 rounded-full bg-wood-highlight/40" />
            </div>
          </div>
        )}

        {/* BOTTOM-CENTER: Hotbar (On-Foot) OR Boat/Car Gear Strip */}
        {isDrivingCar && activeVehicle ? (
          <div className="pointer-events-auto hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C140D]/92 border-2 border-gold/75 shadow-lg">
            <span className="font-label text-[11px] text-amber-200 px-1">{t(lang, 'carGearLabel')}</span>
            {([1, 2, 3, 4] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onVehicleGearChange?.(g)}
                className={`w-7 h-7 rounded-full font-mono text-xs font-extrabold border transition-transform active:scale-95 ${
                  (activeVehicle.maxSpeedGear || 3) === g
                    ? 'bg-gold text-on-gold border-amber-100'
                    : 'bg-dark-surface text-on-hud-scrim border-wood-border'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        ) : isDrivingBoat ? (
          <div className="pointer-events-none hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0D2235]/88 border border-cyan-400/50 shadow-lg">
            <Compass className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="font-label text-xs text-cyan-100 whitespace-nowrap">
              {t(lang, 'boatSteerHint')}
            </span>
          </div>
        ) : isBoatTransition ? (
          <div className="pointer-events-none flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0D2235]/92 border-2 border-cyan-300 shadow-lg">
            <Ship className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="font-label text-xs font-bold text-white whitespace-nowrap">
              {t(lang, 'boardingProgress')}
            </span>
          </div>
        ) : (
          <nav
            aria-label="Quick access hotbar"
            className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-hud-scrim/85 border-2 border-wood-border rounded-lg p-1.5 shadow-md overflow-x-auto max-w-[44vw] sm:max-w-none"
          >
            {player.hotbar.slice(0, 6).map((itemId, idx) => {
              const active = player.activeHotbarIndex === idx;
              const count = itemId ? inventory[itemId] || 0 : 0;
              const itemDef = itemId ? ITEMS[itemId] : null;
              const trName = itemDef
                ? trItem(lang, itemDef.id, itemDef.name, itemDef.description, itemDef.usageNote).name
                : '';
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectHotbar(idx)}
                  aria-label={itemDef ? trName : `Slot ${idx + 1}`}
                  aria-pressed={active}
                  title={trName || undefined}
                  className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded border-2 flex items-center justify-center shrink-0 active:translate-y-0.5 transition-transform duration-75 ${
                    active
                      ? 'bg-light-secondary-container border-gold ring-2 ring-gold'
                      : 'bg-dark-surface-container-high border-wood-border hover:border-wood-highlight'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-1 font-mono text-[10px] font-bold leading-none ${
                      active ? 'text-wood-border' : 'text-on-hud-scrim/70'
                    }`}
                  >
                    {idx + 1}
                  </span>

                  {itemId && count > 0 ? (
                    <>
                      <ItemIcon id={itemId} className="w-7 h-7 sm:w-8 sm:h-8" />
                      {itemDef && itemDef.toolPower?.firearm ? (
                        <span className="absolute bottom-0.5 right-1 font-mono text-[10px] font-bold text-gold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                          {player.magazine?.[itemId] ?? itemDef.toolPower.magSize ?? 0}
                        </span>
                      ) : (
                        itemDef &&
                        !itemDef.equipSlot && (
                          <span className="absolute bottom-0.5 right-1 font-mono text-[11px] font-bold text-gold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                            {count}
                          </span>
                        )
                      )}
                    </>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-wood-highlight/25" />
                  )}
                </button>
              );
            })}

            <div className="w-px h-8 bg-wood-highlight/40 mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={() => onOpenOverlay('inventory')}
              aria-label={t(lang, 'bag')}
              title={t(lang, 'inventoryTitle')}
              className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
            >
              <Backpack className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <button
              type="button"
              onClick={() => onOpenOverlay('crafting')}
              aria-label={t(lang, 'craft')}
              title={t(lang, 'craftingTitle')}
              className="w-11 h-11 sm:w-13 sm:h-13 rounded bg-light-primary-container text-light-on-primary border-2 border-wood-border border-b-4 flex items-center justify-center shrink-0 hover:bg-light-primary active:translate-y-0.5 active:border-b-2 transition-transform duration-75"
            >
              <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-gold" />
            </button>
          </nav>
        )}

        {/* BOTTOM-RIGHT: Car Driving HUD OR Boat Helm HUD OR On-Foot Action Buttons */}
        {isDrivingCar && activeVehicle ? (
          <section
            aria-label="Vehicle driving controls"
            data-testid="car-controls-hud"
            style={{ opacity: touchOpacity }}
            className="pointer-events-auto flex flex-col items-end gap-2 shrink min-w-0 max-w-[calc(100vw-130px)] sm:max-w-none"
          >
            <div className="flex flex-col gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-2xl bg-[#1C140D]/94 border-2 border-gold shadow-2xl w-[228px] sm:w-auto sm:min-w-[290px]">
              {/* Vehicle title, armor bar & live km/h speedometer */}
              <div className="flex items-center justify-between gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Car className="w-4 h-4 text-gold shrink-0" />
                  <span className="font-label text-[11px] sm:text-xs font-bold text-amber-100 truncate">
                    {lang === 'fa' ? activeVehicle.nameFa : activeVehicle.nameEn}
                  </span>
                </span>
                <span
                  data-testid="car-speed-readout"
                  className="inline-flex items-center gap-1 font-mono text-sm sm:text-lg font-extrabold text-gold tabular-nums whitespace-nowrap shrink-0"
                >
                  <Gauge className="w-3.5 h-3.5 text-amber-300" />
                  {Math.round(Math.abs(activeVehicle.speed) * VEHICLE_SPEED_TO_KMH)} {t(lang, 'carKmhUnit')}
                </span>
              </div>

              {/* Speed & Vehicle Armor Bars */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="w-full h-2 rounded-full bg-dark-surface border border-gold/40 overflow-hidden" title="Speed">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-health transition-all duration-75"
                    style={{
                      width: `${Math.min(100, Math.round((Math.abs(activeVehicle.speed) / (VEHICLE_SPECS[activeVehicle.kind]?.topSpeed || 500)) * 100))}%`,
                    }}
                  />
                </div>
                <div className="w-full h-2 rounded-full bg-dark-surface border border-emerald-400/40 overflow-hidden" title="Armor">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-100"
                    style={{
                      width: `${Math.max(0, Math.min(100, Math.round((activeVehicle.hp / activeVehicle.maxHp) * 100)))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Gear Selector (visible on compact mobile too) + Horn + Gas/Brake + Exit */}
              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <div className="flex sm:hidden items-center gap-0.5">
                  {([1, 2, 3, 4] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onVehicleGearChange?.(g)}
                      className={`w-6 h-8 rounded font-mono text-[11px] font-bold border ${
                        (activeVehicle.maxSpeedGear || 3) === g
                          ? 'bg-gold text-on-gold border-amber-100'
                          : 'bg-dark-surface text-on-hud-scrim border-wood-border'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    updateTouchCarCtrl({ throttle: -1 });
                  }}
                  onPointerUp={() => updateTouchCarCtrl({ throttle: 0 })}
                  onPointerLeave={() => updateTouchCarCtrl({ throttle: 0 })}
                  onPointerCancel={() => updateTouchCarCtrl({ throttle: 0 })}
                  className="flex-1 min-h-11 px-2 rounded-xl bg-[#2A1D12] hover:bg-[#3A291B] text-amber-100 border-2 border-wood-border border-b-4 active:translate-y-0.5 font-label text-xs font-bold shadow touch-none select-none"
                >
                  {t(lang, 'carBrakeBtn')}
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    updateTouchCarCtrl({ throttle: 1 });
                  }}
                  onPointerUp={() => updateTouchCarCtrl({ throttle: 0 })}
                  onPointerLeave={() => updateTouchCarCtrl({ throttle: 0 })}
                  onPointerCancel={() => updateTouchCarCtrl({ throttle: 0 })}
                  className="flex-1 min-h-11 px-2.5 rounded-xl bg-gold hover:bg-amber-300 text-on-gold border-2 border-amber-100 border-b-4 active:translate-y-0.5 font-label text-xs font-extrabold shadow touch-none select-none"
                >
                  {t(lang, 'carGasBtn')}
                </button>

                {onVehicleHorn && (
                  <button
                    type="button"
                    onClick={onVehicleHorn}
                    aria-label={t(lang, 'carHornBtn')}
                    title={`${t(lang, 'carHornBtn')} (H)`}
                    className="min-h-11 px-2 rounded-xl bg-hud-scrim text-gold border-2 border-wood-border border-b-4 active:translate-y-0.5 flex items-center justify-center shadow"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}

                {isRangedWeapon && onStartFire && onReleaseFire && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onStartFire();
                    }}
                    onPointerUp={(e) => {
                      e.preventDefault();
                      onReleaseFire();
                    }}
                    onPointerCancel={onReleaseFire}
                    aria-label={t(lang, 'fire')}
                    className="min-h-11 px-2.5 rounded-xl bg-health text-white border-2 border-gold border-b-4 active:translate-y-0.5 flex items-center justify-center shadow touch-none select-none"
                  >
                    <Crosshair className="w-4 h-4" />
                  </button>
                )}

                {onExitVehicle && (
                  <button
                    type="button"
                    data-testid="exit-car-btn"
                    onClick={onExitVehicle}
                    aria-label={t(lang, 'exitCarBtn')}
                    title={`${t(lang, 'exitCarBtn')} (E)`}
                    className="min-h-11 px-2.5 sm:px-3 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 active:translate-y-0.5 flex items-center justify-center gap-1 shadow shrink-0"
                  >
                    <span className="font-label text-xs font-extrabold whitespace-nowrap">
                      {t(lang, 'exitCarBtn')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : isDrivingBoat && activeBoat ? (
          <section
            aria-label="Boat navigation controls"
            data-testid="boat-controls-hud"
            style={{ opacity: touchOpacity }}
            className="pointer-events-auto flex flex-col items-end gap-2 shrink min-w-0 max-w-[calc(100vw-130px)] sm:max-w-none"
          >
            <div className="flex flex-col gap-1.5 sm:gap-2 p-2 sm:p-3 rounded-2xl bg-[#0B1E30]/92 border-2 border-cyan-300/80 shadow-2xl w-[216px] sm:w-auto sm:min-w-[264px]">
              {/* Boat title & Live knot gauge */}
              <div className="flex items-center justify-between gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Ship className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
                  <span className="font-label text-[11px] sm:text-xs font-bold text-cyan-100 truncate">
                    {lang === 'fa' ? activeBoat.nameFa : activeBoat.nameEn}
                  </span>
                </span>
                <span
                  data-testid="boat-speed-readout"
                  className="font-mono text-sm sm:text-lg font-extrabold text-gold tabular-nums whitespace-nowrap shrink-0"
                >
                  {(activeBoat.speed * BOAT_SPEED_TO_KNOTS).toFixed(1)} {t(lang, 'boatKnotsUnit')}
                </span>
              </div>

              {/* Throttle bar */}
              <div className="w-full h-2 rounded-full bg-[#06111B] border border-cyan-500/40 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-gold transition-all duration-75"
                  style={{
                    width: `${Math.min(100, Math.round((activeBoat.speed / BOAT_MAX_SPEED) * 100))}%`,
                  }}
                />
              </div>

              {/* Progressive - / + speed controls & contextual EXIT button */}
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-0.5">
                <button
                  type="button"
                  data-testid="boat-speed-down"
                  aria-label={t(lang, 'boatSpeedDown')}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    startBoatSpeedHold(-75);
                  }}
                  onPointerUp={stopBoatSpeedHold}
                  onPointerLeave={stopBoatSpeedHold}
                  onPointerCancel={stopBoatSpeedHold}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onBoatSpeedChange?.(-75);
                    }
                  }}
                  className="flex-1 min-h-11 px-2 sm:px-2.5 rounded-xl bg-[#15324B] hover:bg-[#1C4263] text-cyan-100 border-2 border-cyan-400/50 border-b-4 active:translate-y-0.5 active:border-b-2 flex items-center justify-center gap-1 shadow touch-none select-none"
                >
                  <Minus className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span className="hidden sm:inline font-label text-xs font-bold whitespace-nowrap">
                    {t(lang, 'boatSpeedDown')}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="boat-speed-up"
                  aria-label={t(lang, 'boatSpeedUp')}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    startBoatSpeedHold(75);
                  }}
                  onPointerUp={stopBoatSpeedHold}
                  onPointerLeave={stopBoatSpeedHold}
                  onPointerCancel={stopBoatSpeedHold}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onBoatSpeedChange?.(75);
                    }
                  }}
                  className="flex-1 min-h-11 px-2 sm:px-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#091824] border-2 border-cyan-100 border-b-4 active:translate-y-0.5 active:border-b-2 flex items-center justify-center gap-1 shadow touch-none select-none"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline font-label text-xs font-extrabold whitespace-nowrap">
                    {t(lang, 'boatSpeedUp')}
                  </span>
                </button>

                {onExitBoat && (
                  <button
                    type="button"
                    data-testid="exit-boat-btn"
                    onClick={onExitBoat}
                    aria-label={t(lang, 'exitBoatBtn')}
                    title={`${t(lang, 'exitBoatBtn')} (E)`}
                    className="min-h-11 px-2.5 sm:px-3 rounded-xl bg-light-error text-light-on-error border-2 border-wood-border border-b-4 active:translate-y-0.5 active:border-b-2 flex items-center justify-center gap-1 shadow shrink-0"
                  >
                    <Anchor className="w-4 h-4 shrink-0" />
                    <span className="font-label text-xs font-extrabold whitespace-nowrap">
                      {t(lang, 'exitBoatBtn')}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : isBoatTransition ? (
          <div className="pointer-events-none w-24 h-12" />
        ) : (
          <section
            aria-label="Action buttons"
            style={{ opacity: touchOpacity }}
            className="pointer-events-auto relative flex flex-col items-end gap-1.5 shrink-0"
          >
            {/* Corner-anchored Weapon Arsenal Quick Drawer */}
            {weaponDrawerOpen && ownedWeapons.length > 0 && (
              <div className="absolute bottom-full right-0 mb-2 w-60 sm:w-72 p-2 rounded-xl bg-hud-scrim/96 border-2 border-gold shadow-2xl flex flex-col gap-1.5 z-30">
                <div className="flex items-center justify-between border-b border-wood-border pb-1">
                  <span className="font-label text-xs text-gold">{t(lang, 'weaponDrawerLabel')}</span>
                  <button
                    type="button"
                    onClick={() => setWeaponDrawerOpen(false)}
                    className="text-on-hud-scrim/80 hover:text-gold"
                    aria-label={t(lang, 'close')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 max-h-44 overflow-y-auto game-scroll">
                  {ownedWeapons.map((wId) => {
                    const def = ITEMS[wId];
                    const trW = trItem(lang, wId, def.name, def.description, def.usageNote);
                    const activeW = player.equippedTool === wId;
                    const mods = player.weaponMods?.[wId] || [];
                    return (
                      <button
                        key={wId}
                        type="button"
                        onClick={() => {
                          onSelectWeaponItem?.(wId);
                          setWeaponDrawerOpen(false);
                        }}
                        className={`relative p-1.5 rounded-lg border flex flex-col items-center gap-0.5 text-center transition-colors ${
                          activeW
                            ? 'bg-light-secondary-container text-wood-border border-gold'
                            : 'bg-dark-surface-container-high text-on-hud-scrim border-wood-border hover:border-gold'
                        }`}
                      >
                        <ItemIcon id={wId} className="w-6 h-6" />
                        <span className="font-label text-[10px] leading-tight line-clamp-1">
                          {trW.name}
                        </span>
                        {mods.length > 0 && (
                          <span className="font-mono text-[9px] text-cyan-300 font-bold">
                            +{mods.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Corner-anchored Weapon/Ammo Pill & Bow Draw Bar (Bottom-Right, never center screen) */}
            {(isRangedWeapon || (isBow && bowCharge > 0.03)) && (
              <div className="flex flex-col items-end gap-1">
                {isRangedWeapon && (
                  <button
                    type="button"
                    onClick={() => setWeaponDrawerOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 bg-hud-scrim/92 border border-gold rounded-full px-2.5 py-0.5 shadow-md hover:border-white"
                  >
                    <ItemIcon id={player.equippedTool} className="w-3.5 h-3.5 shrink-0" />
                    {isFirearm ? (
                      <span className="font-mono text-[11px] font-bold text-on-hud-scrim tabular-nums whitespace-nowrap">
                        {isReloading
                          ? t(lang, 'reloading')
                          : `${magLoaded}/${magSize} · ${reserveAmmo}`}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] font-bold text-on-hud-scrim tabular-nums whitespace-nowrap">
                        {reserveAmmo}
                        {bowCharge > 0.05 ? ` · ${Math.round(bowCharge * 100)}%` : ''}
                      </span>
                    )}
                    {isAiming && (
                      <span className="font-label text-[9px] px-1 rounded bg-gold text-on-gold">
                        {t(lang, 'aiming')}
                      </span>
                    )}
                  </button>
                )}
                {isBow && bowCharge > 0.03 && (
                  <div className="w-24 h-1.5 rounded-full bg-dark-surface/90 border border-gold overflow-hidden shadow">
                    <div
                      className="h-full bg-gold transition-all duration-75"
                      style={{ width: `${Math.min(100, Math.round(bowCharge * 100))}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {onSelectWeaponItem && (
                <button
                  type="button"
                  onClick={() => setWeaponDrawerOpen((v) => !v)}
                  aria-label={t(lang, 'weaponDrawerLabel')}
                  title={t(lang, 'weaponDrawerLabel')}
                  className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                    weaponDrawerOpen
                      ? 'bg-gold text-on-gold border-wood-border'
                      : 'bg-hud-scrim/85 text-gold border-wood-border'
                  }`}
                >
                  <Swords className="w-4 h-4" />
                  <span className="font-label text-[9px] leading-none">{t(lang, 'weaponDrawerLabel')}</span>
                </button>
              )}
              {isFirearm && onReload && (
                <button
                  type="button"
                  onClick={onReload}
                  disabled={isReloading}
                  aria-label={t(lang, 'reload')}
                  title={`${t(lang, 'reload')} (R)`}
                  className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                    isReloading
                      ? 'bg-dark-surface-container-high text-gold border-gold opacity-80'
                      : 'bg-light-secondary text-light-on-secondary border-wood-border'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${isReloading ? 'animate-spin' : ''}`} />
                  <span className="font-label text-[9px] leading-none">{t(lang, 'reload')}</span>
                </button>
              )}

              {isRangedWeapon && onToggleAim && (
                <button
                  type="button"
                  onClick={() => onToggleAim()}
                  aria-label={t(lang, 'aim')}
                  aria-pressed={isAiming}
                  title={`${t(lang, 'aim')} (Z)`}
                  className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                    isAiming
                      ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white'
                      : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border'
                  }`}
                >
                  <Target className="w-4 h-4" />
                  <span className="font-label text-[9px] leading-none">{t(lang, 'aim')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleSprint()}
                aria-label={t(lang, 'sprint')}
                aria-pressed={isSprinting}
                title={`${t(lang, 'sprint')} (Shift)`}
                className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  isSprinting
                    ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/70'
                    : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border'
                }`}
              >
                <Wind className="w-4 h-4" />
                <span className="font-label text-[9px] leading-none">{t(lang, 'sprint')}</span>
              </button>

              <button
                type="button"
                onClick={onJump}
                disabled={jumpCooldown > 0}
                aria-label={t(lang, 'jump')}
                title={`${t(lang, 'jump')} (Q)`}
                className={`${miniActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  jumpCooldown > 0
                    ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                    : 'bg-light-tertiary text-light-on-tertiary border-wood-border'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
                <span className="font-label text-[9px] leading-none">
                  {jumpCooldown > 0 ? `${jumpCooldown.toFixed(1)}s` : t(lang, 'jump')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenOverlay('building')}
                aria-label={t(lang, 'build')}
                title={t(lang, 'buildModeTitle')}
                className={`hidden sm:flex ${miniActionSize} rounded-full bg-light-secondary text-light-on-secondary border-2 border-wood-border border-b-4 shadow-md flex-col items-center justify-center hover:bg-wood-highlight active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
              >
                <Hammer className="w-4 h-4" />
                <span className="font-label text-[9px] leading-none">{t(lang, 'build')}</span>
              </button>
            </div>

            <div className="flex items-end gap-1.5 sm:gap-2.5">
              {onPowerStrike && (
                <button
                  type="button"
                  onClick={onPowerStrike}
                  disabled={powerCooldown > 0}
                  aria-label={t(lang, 'spin')}
                  title={`${t(lang, 'spin')} (X)`}
                  className={`${secondaryActionSize} rounded-full border-2 border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                    powerCooldown > 0
                      ? 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-70'
                      : meters.energy >= 18
                      ? 'bg-gold text-on-gold border-wood-border ring-2 ring-white/60'
                      : 'bg-hud-scrim/85 text-on-hud-scrim border-wood-border opacity-80'
                  }`}
                >
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="font-label text-[10px] leading-none tabular-nums">
                    {powerCooldown > 0 ? `${powerCooldown.toFixed(1)}s` : t(lang, 'spin')}
                  </span>
                </button>
              )}

              {isRangedWeapon && onStartFire && onReleaseFire ? (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onStartFire();
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    onReleaseFire();
                  }}
                  onPointerCancel={onReleaseFire}
                  aria-label={t(lang, 'fire')}
                  className={`${secondaryActionSize} rounded-full bg-health text-white border-2 border-gold border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 touch-none select-none`}
                >
                  <Crosshair className="w-5 h-5 sm:w-6 sm:h-6" />
                  <span className="font-label text-[10px] sm:text-[11px] leading-none">
                    {t(lang, 'fire')}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAttack}
                  aria-label={t(lang, 'attack')}
                  className={`${secondaryActionSize} rounded-full bg-health text-white border-2 border-wood-border border-b-4 shadow-md flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75`}
                >
                  <Swords className="w-5 h-5 sm:w-6 sm:h-6" />
                  <span className="font-label text-[10px] sm:text-[11px] leading-none">
                    {t(lang, 'attack')}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onInteract}
                aria-label={nearestTarget ? `${nearestTarget.label} ${nearestTarget.actionLabel}` : t(lang, 'interact')}
                className={`${interactSize} rounded-full border-2 border-b-4 shadow-lg flex flex-col items-center justify-center gap-0.5 active:translate-y-0.5 active:border-b-2 transition-transform duration-75 ${
                  nearestTarget
                    ? 'bg-light-primary hover:bg-light-primary-container text-light-on-primary border-wood-border ring-2 ring-gold/60'
                    : 'bg-dark-surface-container-high text-dark-on-surface-variant border-wood-border opacity-85'
                }`}
              >
                <Hand className="w-6 h-6 sm:w-7 sm:h-7" />
                <span className="font-label text-[10px] sm:text-xs leading-none px-1 text-center truncate max-w-full">
                  {nearestTarget ? nearestTarget.actionLabel : t(lang, 'interact')}
                </span>
              </button>
            </div>
          </section>
        )}
      </footer>
    </div>
  );
};
