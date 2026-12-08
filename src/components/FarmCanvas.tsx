import { useEffect, useRef } from 'react';
import type { PastureTrashRecord } from '../game/ranchEcology';

export type RanchZone = 'barn' | 'field' | 'pond' | 'pasture';

export interface RanchAnimalEntity {
  instanceId: string;
  creatureId: string;
  name: string;
  sprite: string;
  zone: 'pasture' | 'pond';
  summonedBy: string;
  /** 偷吃垃圾食物後變成負片殭屍 */
  isZombie?: boolean;
  zombieReason?: string;
  zombifiedOnDay?: number;
}

export interface PlantedCropEntity {
  id: string;
  cropId: string;
  name: string;
  sprite: string;
}

export interface FarmCanvasProps {
  animals: RanchAnimalEntity[];
  crops: PlantedCropEntity[];
  trashItems?: PastureTrashRecord[];
  /** 0 = 荒地牧場, 1 = 萌芽綠地, 2 = 繁榮翠綠大牧場 */
  mapStage?: 0 | 1 | 2;
  celebrationTick?: number;
  onZoneTap?: (zone: RanchZone) => void;
  onAnimalTap?: (animal: RanchAnimalEntity) => void;
  onTrashTap?: (trash: PastureTrashRecord) => void;
}

interface PixelButterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
}

interface BreezeSpeck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

interface TapRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'sparkle';
}

interface LiveAnimalSim {
  instanceId: string;
  creatureId: string;
  zone: 'pasture' | 'pond';
  nx: number;
  ny: number;
  targetNx: number;
  targetNy: number;
  state: 'walk' | 'rest';
  timer: number;
  facingLeft: boolean;
  stepPhase: number;
  happyTimer: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * 一次性生成「負片反色＋微殭屍紫綠調」離屏快取畫布（風格 B）
 * 100% 相容 iPhone Safari（不依賴不穩定的 CanvasRenderingContext2D.filter），且每種動物只算一次零效能負擔！
 */
function createZombieNegativeCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width || 64;
  c.height = img.naturalHeight || img.height || 64;
  const cctx = c.getContext('2d');
  if (!cctx) return c;
  cctx.imageSmoothingEnabled = false;
  cctx.drawImage(img, 0, 0, c.width, c.height);
  try {
    const imgData = cctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      // Classic negative inversion
      const ir = 255 - d[i];
      const ig = 255 - d[i + 1];
      const ib = 255 - d[i + 2];
      // Subtle eerie zombie toxic-green / violet shift (Style B)
      d[i] = Math.min(255, Math.max(0, Math.round(ir * 0.82)));
      d[i + 1] = Math.min(255, Math.max(0, Math.round(ig * 1.12 + 12)));
      d[i + 2] = Math.min(255, Math.max(0, Math.round(ib * 0.96 + 10)));
    }
    cctx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback if canvas ever tainted (same-origin assets won't trigger this)
  }
  return c;
}

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandomPoint(zone: 'pasture' | 'pond'): { nx: number; ny: number } {
  if (zone === 'pond') {
    return {
      nx: randomInRange(0.74, 0.91),
      ny: randomInRange(0.46, 0.56),
    };
  }
  // Pasture: open middle and lower meadow, avoiding tilled soil (left mid) & pond (right mid)
  for (let tries = 0; tries < 8; tries++) {
    const nx = randomInRange(0.14, 0.84);
    const ny = randomInRange(0.35, 0.8);
    const inField = nx < 0.34 && ny > 0.41 && ny < 0.59;
    const inPond = nx > 0.65 && ny > 0.41 && ny < 0.6;
    if (!inField && !inPond) {
      return { nx, ny };
    }
  }
  return { nx: randomInRange(0.36, 0.62), ny: randomInRange(0.62, 0.78) };
}

function classifyZone(normX: number, normY: number): RanchZone {
  if (normX <= 0.46 && normY >= 0.08 && normY <= 0.32) return 'barn';
  if (normX >= 0.04 && normX <= 0.34 && normY >= 0.41 && normY <= 0.6) return 'field';
  if (normX >= 0.66 && normY >= 0.4 && normY <= 0.61) return 'pond';
  return 'pasture';
}

function drawPixelSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, alpha: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ix, iy - 2, 1, 5);
  ctx.fillRect(ix - 2, iy, 5, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ix, iy, 1, 1);
  ctx.restore();
}

// 12 neat crop slots (3 cols x 4 rows) aligned inside the left tilled soil patch
const CROP_SLOTS: Array<{ nx: number; ny: number }> = [
  { nx: 0.11, ny: 0.455 },
  { nx: 0.18, ny: 0.455 },
  { nx: 0.25, ny: 0.455 },
  { nx: 0.11, ny: 0.488 },
  { nx: 0.18, ny: 0.488 },
  { nx: 0.25, ny: 0.488 },
  { nx: 0.11, ny: 0.521 },
  { nx: 0.18, ny: 0.521 },
  { nx: 0.25, ny: 0.521 },
  { nx: 0.11, ny: 0.554 },
  { nx: 0.18, ny: 0.554 },
  { nx: 0.25, ny: 0.554 },
];

export function FarmCanvas({
  animals,
  crops,
  trashItems = [],
  mapStage = 0,
  celebrationTick = 0,
  onZoneTap,
  onAnimalTap,
  onTrashTap,
}: FarmCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<TapRipple[]>([]);
  const particlesRef = useRef<FloatingParticle[]>([]);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const zombieCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const simsRef = useRef<Map<string, LiveAnimalSim>>(new Map());
  const animalsRef = useRef<RanchAnimalEntity[]>(animals);
  const cropsRef = useRef<PlantedCropEntity[]>(crops);
  const trashRef = useRef<PastureTrashRecord[]>(trashItems);
  const mapStageRef = useRef<0 | 1 | 2>(mapStage);
  const drawRectRef = useRef<{ offsetX: number; offsetY: number; drawW: number; drawH: number }>({
    offsetX: 0,
    offsetY: 0,
    drawW: 240,
    drawH: 430,
  });

  useEffect(() => {
    mapStageRef.current = mapStage;
  }, [mapStage]);

  // Keep refs updated and spawn simulation state for newly added animals
  useEffect(() => {
    animalsRef.current = animals;
    const sims = simsRef.current;
    const activeIds = new Set(animals.map((a) => a.instanceId));

    for (const key of Array.from(sims.keys())) {
      if (!activeIds.has(key)) sims.delete(key);
    }

    const { offsetX, offsetY, drawW, drawH } = drawRectRef.current;

    for (const animal of animals) {
      if (!imageCacheRef.current.has(animal.sprite)) {
        loadImage(animal.sprite)
          .then((img) => imageCacheRef.current.set(animal.sprite, img))
          .catch(() => {});
      }
      if (!sims.has(animal.instanceId)) {
        const start = pickRandomPoint(animal.zone);
        const next = pickRandomPoint(animal.zone);
        sims.set(animal.instanceId, {
          instanceId: animal.instanceId,
          creatureId: animal.creatureId,
          zone: animal.zone,
          nx: start.nx,
          ny: start.ny,
          targetNx: next.nx,
          targetNy: next.ny,
          state: 'rest',
          timer: randomInRange(0.8, 2.2),
          facingLeft: Math.random() > 0.5,
          stepPhase: Math.random() * Math.PI * 2,
          happyTimer: 1.5, // Joyful arrival bounce!
        });

        // Arrival sparkle burst
        const px = offsetX + drawW * start.nx;
        const py = offsetY + drawH * start.ny - 8;
        particlesRef.current.push(
          { x: px, y: py, vy: -18, life: 0, maxLife: 1.1, kind: 'heart' },
          { x: px - 10, y: py + 4, vy: -14, life: 0, maxLife: 0.9, kind: 'sparkle' },
          { x: px + 10, y: py + 2, vy: -16, life: 0, maxLife: 0.95, kind: 'sparkle' },
        );
      }
    }
  }, [animals]);

  // Preload crop sprites
  useEffect(() => {
    cropsRef.current = crops;
    for (const crop of crops) {
      if (!imageCacheRef.current.has(crop.sprite)) {
        loadImage(crop.sprite)
          .then((img) => imageCacheRef.current.set(crop.sprite, img))
          .catch(() => {});
      }
    }
  }, [crops]);

  // Preload pasture trash sprites
  useEffect(() => {
    trashRef.current = trashItems;
    for (const t of trashItems) {
      if (!imageCacheRef.current.has(t.sprite)) {
        loadImage(t.sprite)
          .then((img) => imageCacheRef.current.set(t.sprite, img))
          .catch(() => {});
      }
    }
  }, [trashItems]);

  // Celebration sparkle wave across ranch (e.g. workout / level-up / harvest)
  useEffect(() => {
    if (celebrationTick <= 0) return;
    const { offsetX, offsetY, drawW, drawH } = drawRectRef.current;
    for (const sim of simsRef.current.values()) {
      sim.happyTimer = Math.max(sim.happyTimer, 1.1);
    }
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        x: offsetX + drawW * randomInRange(0.18, 0.82),
        y: offsetY + drawH * randomInRange(0.38, 0.75),
        vy: -randomInRange(14, 24),
        life: 0,
        maxLife: randomInRange(0.8, 1.25),
        kind: i % 3 === 0 ? 'heart' : 'sparkle',
      });
    }
  }, [celebrationTick]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    const mapImages: Array<HTMLImageElement | null> = [null, null, null];
    let heartImg: HTMLImageElement | null = null;

    const LOGICAL_W = 240;
    let logicalH = 426;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        logicalH = Math.max(300, Math.round((LOGICAL_W * rect.height) / rect.width));
      }
      if (canvas.width !== LOGICAL_W || canvas.height !== logicalH) {
        canvas.width = LOGICAL_W;
        canvas.height = logicalH;
      }
      ctx.imageSmoothingEnabled = false;
    };

    syncCanvasSize();
    const ro = new ResizeObserver(syncCanvasSize);
    ro.observe(container);

    const mapPaths = [
      '/assets/farm-map-barren.png',
      '/assets/farm-map-sprouting.png',
      '/assets/farm-map-lush.png',
    ];
    mapPaths.forEach((path, idx) => {
      loadImage(path)
        .then((img) => {
          if (!cancelled) mapImages[idx] = img;
        })
        .catch(() => {});
    });

    loadImage('/assets/icons/heart.png')
      .then((img) => {
        if (!cancelled) heartImg = img;
      })
      .catch(() => {});

    const butterflies: PixelButterfly[] = [
      { x: 58, y: 210, vx: 7, vy: 2, phase: 0, color: '#fef08a' },
      { x: 168, y: 270, vx: -6, vy: -2.2, phase: 2.1, color: '#fbcfe8' },
      { x: 112, y: 315, vx: 5.5, vy: -1.8, phase: 4.3, color: '#bae6fd' },
    ];

    const specks: BreezeSpeck[] = Array.from({ length: 14 }, (_, i) => ({
      x: (i * 37) % LOGICAL_W,
      y: 40 + ((i * 53) % 340),
      vx: 4 + (i % 3) * 2.2,
      vy: 1.2 + (i % 2) * 1.1,
      phase: i * 1.1,
      size: i % 3 === 0 ? 2 : 1,
    }));

    let cloudShadowX = -90;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // 1. Base 3/4 top-down ranch map (evolves barren -> sprouting -> lush)
      const activeMapImg = mapImages[mapStageRef.current] ?? mapImages[0];
      if (activeMapImg) {
        const scale = Math.max(w / activeMapImg.width, h / activeMapImg.height);
        const drawW = Math.ceil(activeMapImg.width * scale);
        const drawH = Math.ceil(activeMapImg.height * scale);
        const offsetX = Math.floor((w - drawW) / 2);
        const offsetY = Math.floor((h - drawH) / 2);
        drawRectRef.current = { offsetX, offsetY, drawW, drawH };
        ctx.drawImage(activeMapImg, offsetX, offsetY, drawW, drawH);
      } else {
        ctx.fillStyle = '#c2c88e';
        ctx.fillRect(0, 0, w, h);
      }

      const { offsetX, offsetY, drawW, drawH } = drawRectRef.current;

      // 2. Pond water shimmer
      const shimmerSpots = [
        { nx: 0.81, ny: 0.48, phase: 0 },
        { nx: 0.89, ny: 0.51, phase: 1.8 },
        { nx: 0.84, ny: 0.54, phase: 3.4 },
      ];
      for (const spot of shimmerSpots) {
        const pulse = Math.sin(elapsed * 2.6 + spot.phase);
        if (pulse > 0.25) {
          const sx = Math.floor(offsetX + drawW * spot.nx);
          const sy = Math.floor(offsetY + drawH * spot.ny);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.fillRect(sx, sy, pulse > 0.7 ? 5 : 3, 1);
        }
      }

      // 3. Planted veggies & fruits in left tilled soil patch
      const visibleCrops = cropsRef.current.slice(-CROP_SLOTS.length);
      for (let i = 0; i < visibleCrops.length; i++) {
        const crop = visibleCrops[i];
        const slot = CROP_SLOTS[i];
        const img = imageCacheRef.current.get(crop.sprite);
        if (!img) continue;
        const cx = Math.floor(offsetX + drawW * slot.nx);
        const cy = Math.floor(offsetY + drawH * slot.ny);
        const sway = Math.sin(elapsed * 2.4 + i * 0.9) > 0.45 ? -1 : 0;
        const cropSize = 15;
        // Tiny soil shadow
        ctx.fillStyle = 'rgba(65, 42, 24, 0.35)';
        ctx.fillRect(cx - 5, cy + 3, 10, 3);
        ctx.drawImage(
          img,
          Math.floor(cx - cropSize / 2),
          Math.floor(cy - cropSize + 5 + sway),
          cropSize,
          cropSize,
        );
      }

      // 3b. Dropped junk-food snack packages / cans on pasture grass
      const currentTrash = trashRef.current;
      const isTrashMessy = currentTrash.length >= 3;
      for (let ti = 0; ti < currentTrash.length; ti++) {
        const trash = currentTrash[ti];
        const img = imageCacheRef.current.get(trash.sprite);
        if (!img) continue;
        const tx = Math.floor(offsetX + drawW * trash.nx);
        const ty = Math.floor(offsetY + drawH * trash.ny);
        const trashSize = 18;
        // Soft ground shadow
        ctx.fillStyle = 'rgba(42, 34, 24, 0.34)';
        ctx.fillRect(tx - 6, ty + 2, 12, 3);
        ctx.save();
        ctx.translate(tx, ty - 6);
        const tilt = ((ti % 3) - 1) * 0.14;
        ctx.rotate(tilt);
        ctx.drawImage(
          img,
          Math.floor(-trashSize / 2),
          Math.floor(-trashSize / 2),
          trashSize,
          trashSize,
        );
        ctx.restore();

        // Gentle stink/alert pixel puff if >= 3 trash items piled up
        if (isTrashMessy) {
          const puff = (elapsed * 1.8 + ti * 0.7) % 1;
          const py = Math.floor(ty - 14 - puff * 7);
          const px = Math.floor(tx + Math.sin(elapsed * 4 + ti) * 2);
          ctx.fillStyle = `rgba(253, 224, 71, ${(1 - puff).toFixed(2)})`;
          ctx.fillRect(px, py, 2, 2);
        }
      }

      // 4. Update & Y-sort all roaming animals
      const currentAnimals = animalsRef.current;
      const animalMap = new Map(currentAnimals.map((a) => [a.instanceId, a]));

      const sortedSims = Array.from(simsRef.current.values()).sort((a, b) => a.ny - b.ny);

      for (const sim of sortedSims) {
        const entity = animalMap.get(sim.instanceId);
        if (!entity) continue;

        // Update AI roaming state
        sim.timer -= dt;
        if (sim.happyTimer > 0) {
          sim.happyTimer = Math.max(0, sim.happyTimer - dt);
        }

        if (sim.state === 'walk') {
          const dx = sim.targetNx - sim.nx;
          const dy = sim.targetNy - sim.ny;
          const dist = Math.hypot(dx, dy);
          const baseSpeed = sim.zone === 'pond' ? 0.035 : 0.055;
          const speed = entity.isZombie ? baseSpeed * 0.52 : baseSpeed;
          if (dist < 0.012 || sim.timer <= 0) {
            sim.state = 'rest';
            sim.timer = randomInRange(1.6, 3.8);
          } else {
            const step = Math.min(dist, speed * dt);
            sim.nx += (dx / dist) * step;
            sim.ny += (dy / dist) * step;
            sim.facingLeft = dx < 0;
            sim.stepPhase += dt * (entity.isZombie ? 6 : 11);
          }
        } else if (sim.timer <= 0) {
          const target = pickRandomPoint(sim.zone);
          sim.targetNx = target.nx;
          sim.targetNy = target.ny;
          sim.state = 'walk';
          sim.timer = randomInRange(2.2, 4.8);
        }

        const spriteImg = imageCacheRef.current.get(entity.sprite);
        if (!spriteImg) continue;

        let renderSource: HTMLImageElement | HTMLCanvasElement = spriteImg;
        if (entity.isZombie) {
          let zCanvas = zombieCacheRef.current.get(entity.sprite);
          if (!zCanvas) {
            zCanvas = createZombieNegativeCanvas(spriteImg);
            zombieCacheRef.current.set(entity.sprite, zCanvas);
          }
          renderSource = zCanvas;
        }

        const px = Math.floor(offsetX + drawW * sim.nx);
        const py = Math.floor(offsetY + drawH * sim.ny);

        let hopY = 0;
        if (sim.happyTimer > 0) {
          hopY = Math.round(Math.abs(Math.sin(sim.happyTimer * Math.PI * 3.5)) * 7);
        } else if (sim.state === 'walk') {
          hopY = Math.round(Math.abs(Math.sin(sim.stepPhase)) * (entity.isZombie ? 1.5 : 2.5));
        } else {
          hopY = Math.sin(elapsed * 2.8 + sim.stepPhase) > 0.55 ? 1 : 0;
        }

        const spriteSize = sim.zone === 'pond' ? 24 : 27;

        // Shadow or pond water ring
        if (sim.zone === 'pond') {
          ctx.fillStyle = entity.isZombie ? 'rgba(163, 230, 53, 0.45)' : 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(px - 8, py + 1, 16, 2);
        } else {
          const shadowW = Math.max(10, 16 - Math.floor(hopY * 0.7));
          ctx.fillStyle = entity.isZombie ? 'rgba(88, 28, 135, 0.36)' : 'rgba(42, 58, 28, 0.32)';
          ctx.fillRect(Math.floor(px - shadowW / 2), py, shadowW, 4);
        }

        ctx.save();
        const drawY = Math.floor(py - spriteSize + 3 - hopY);
        if (entity.isZombie) {
          // Goofy zombie wobble tilt around sprite center
          const cxMid = px;
          const cyMid = drawY + spriteSize / 2;
          ctx.translate(cxMid, cyMid);
          ctx.rotate(Math.sin(elapsed * 4.8 + sim.stepPhase) * 0.13);
          if (sim.facingLeft) ctx.scale(-1, 1);
          ctx.drawImage(
            renderSource,
            Math.floor(-spriteSize / 2),
            Math.floor(-spriteSize / 2),
            spriteSize,
            spriteSize,
          );
        } else if (sim.facingLeft) {
          ctx.translate(px, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(renderSource, Math.floor(-spriteSize / 2), drawY, spriteSize, spriteSize);
        } else {
          ctx.drawImage(
            renderSource,
            Math.floor(px - spriteSize / 2),
            drawY,
            spriteSize,
            spriteSize,
          );
        }
        ctx.restore();

        // Style B overhead eerie pixel bubbles for zombie animals
        if (entity.isZombie) {
          const b1 = (elapsed * 1.4 + sim.stepPhase) % 1;
          const b2 = (elapsed * 1.4 + sim.stepPhase + 0.5) % 1;
          const bx1 = Math.floor(px - 4 + Math.sin(elapsed * 3.5 + sim.stepPhase) * 2);
          const by1 = Math.floor(drawY - 1 - b1 * 9);
          const bx2 = Math.floor(px + 4 + Math.cos(elapsed * 3.2 + sim.stepPhase) * 2);
          const by2 = Math.floor(drawY + 1 - b2 * 8);
          ctx.fillStyle = `rgba(163, 230, 53, ${(1 - b1).toFixed(2)})`;
          ctx.fillRect(bx1, by1, 2, 2);
          ctx.fillStyle = `rgba(192, 132, 252, ${(1 - b2).toFixed(2)})`;
          ctx.fillRect(bx2, by2, 2, 2);
        }
      }

      // 5. Soft cloud shadow & sunlit breeze specks
      cloudShadowX += 6.5 * dt;
      if (cloudShadowX > w + 90) cloudShadowX = -110;
      ctx.fillStyle = 'rgba(72, 62, 42, 0.05)';
      const cx = Math.floor(cloudShadowX);
      const cy = Math.floor(h * 0.36);
      ctx.fillRect(cx + 12, cy, 56, 16);
      ctx.fillRect(cx, cy + 12, 82, 18);
      ctx.fillRect(cx + 18, cy + 28, 48, 10);

      for (const s of specks) {
        s.x += s.vx * dt;
        s.y += (s.vy + Math.sin(elapsed * 2 + s.phase) * 2.5) * dt;
        if (s.x > w + 6) s.x = -6;
        if (s.y > h - 30) s.y = 32;
        if (s.y < 24) s.y = h - 40;
        const alpha = 0.32 + 0.3 * Math.sin(elapsed * 2.4 + s.phase);
        ctx.fillStyle = `rgba(255, 250, 224, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
      }

      // 5b. Fluttering pixel butterflies on evolved green ranches (Stage 1: 1, Stage 2: 3)
      const butterflyCount = mapStageRef.current === 2 ? 3 : mapStageRef.current === 1 ? 1 : 0;
      for (let bi = 0; bi < butterflyCount; bi++) {
        const b = butterflies[bi];
        b.x += b.vx * dt;
        b.y += (b.vy + Math.sin(elapsed * 4.5 + b.phase) * 7) * dt;
        if (b.x > w - 12 || b.x < 12) b.vx = -b.vx;
        if (b.y > h * 0.8 || b.y < h * 0.34) b.vy = -b.vy;
        const bx = Math.floor(b.x);
        const by = Math.floor(b.y);
        const wingOpen = Math.sin(elapsed * 16 + b.phase) > 0;
        ctx.fillStyle = b.color;
        if (wingOpen) {
          ctx.fillRect(bx - 2, by - 1, 2, 2);
          ctx.fillRect(bx + 1, by - 1, 2, 2);
        } else {
          ctx.fillRect(bx - 1, by - 2, 1, 2);
          ctx.fillRect(bx + 1, by - 2, 1, 2);
        }
        ctx.fillStyle = '#3f2616';
        ctx.fillRect(bx, by, 1, 2);
      }

      // 6. Tap ripples & celebration particles
      const nextRipples: TapRipple[] = [];
      for (const r of ripplesRef.current) {
        r.life += dt;
        if (r.life < r.maxLife) {
          const progress = r.life / r.maxLife;
          const radius = Math.floor(3 + progress * 10);
          const alpha = (1 - progress) * 0.8;
          ctx.strokeStyle = `rgba(255, 248, 200, ${alpha.toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(
            Math.floor(r.x - radius),
            Math.floor(r.y - radius * 0.65),
            radius * 2,
            Math.max(2, Math.floor(radius * 1.3)),
          );
          nextRipples.push(r);
        }
      }
      ripplesRef.current = nextRipples;

      const nextParticles: FloatingParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life < p.maxLife) {
          p.y += p.vy * dt;
          const alpha = 1 - p.life / p.maxLife;
          if (p.kind === 'heart' && heartImg) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.drawImage(heartImg, Math.floor(p.x) - 5, Math.floor(p.y) - 5, 10, 10);
            ctx.restore();
          } else {
            drawPixelSparkle(ctx, p.x, p.y, alpha);
          }
          nextParticles.push(p);
        }
      }
      particlesRef.current = nextParticles;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const lx = (clickX / rect.width) * canvas.width;
    const ly = (clickY / rect.height) * canvas.height;
    ripplesRef.current.push({ x: lx, y: ly, life: 0, maxLife: 0.45 });

    const { offsetX, offsetY, drawW, drawH } = drawRectRef.current;

    // Hit-test roaming animals first (top-most Y first)
    const sorted = Array.from(simsRef.current.values()).sort((a, b) => b.ny - a.ny);
    for (const sim of sorted) {
      const px = offsetX + drawW * sim.nx;
      const py = offsetY + drawH * sim.ny - 10;
      if (Math.hypot(lx - px, ly - py) <= 17) {
        sim.happyTimer = 1.0;
        particlesRef.current.push(
          { x: px, y: py - 8, vy: -18, life: 0, maxLife: 0.9, kind: 'heart' },
          { x: px + 8, y: py - 4, vy: -14, life: 0, maxLife: 0.8, kind: 'sparkle' },
        );
        const found = animalsRef.current.find((a) => a.instanceId === sim.instanceId);
        if (found) {
          onAnimalTap?.(found);
          return;
        }
      }
    }

    // Hit-test dropped trash items next
    for (let ti = trashRef.current.length - 1; ti >= 0; ti--) {
      const trash = trashRef.current[ti];
      const tx = offsetX + drawW * trash.nx;
      const ty = offsetY + drawH * trash.ny - 6;
      if (Math.hypot(lx - tx, ly - ty) <= 13) {
        onTrashTap?.(trash);
        return;
      }
    }

    const normX = (lx - offsetX) / drawW;
    const normY = (ly - offsetY) / drawH;
    onZoneTap?.(classifyZone(normX, normY));
  };

  return (
    <div
      ref={containerRef}
      onClick={handleTap}
      role="button"
      tabIndex={0}
      aria-label="互動式 2D 像素牧場地圖"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onZoneTap?.('pasture');
        }
      }}
      className="absolute inset-0 w-full h-full overflow-hidden select-none cursor-pointer"
    >
      <canvas ref={canvasRef} className="pixel-art block w-full h-full" />
    </div>
  );
}
