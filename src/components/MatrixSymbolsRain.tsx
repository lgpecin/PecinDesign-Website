import { memo, useEffect, useRef } from "react";

type GlyphName =
  | "sparkle4"
  | "star8"
  | "star5"
  | "moon"
  | "bolt"
  | "saturn"
  | "diamond"
  | "triangle"
  | "plus";

const GLYPH_NAMES: readonly GlyphName[] = [
  "sparkle4",
  "star8",
  "star5",
  "moon",
  "bolt",
  "saturn",
  "diamond",
  "triangle",
  "plus",
];

function drawGlyph(ctx: CanvasRenderingContext2D, name: GlyphName, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.22);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (name) {
    case "sparkle4": {
      const inner = r * 0.24;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(inner * 0.5, -inner * 0.5, r, 0);
      ctx.quadraticCurveTo(inner * 0.5, inner * 0.5, 0, r);
      ctx.quadraticCurveTo(-inner * 0.5, inner * 0.5, -r, 0);
      ctx.quadraticCurveTo(-inner * 0.5, -inner * 0.5, 0, -r);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "star8": {
      const outer = r * 0.92;
      const diag = r * 0.64;
      ctx.beginPath();
      ctx.moveTo(0, -outer);
      ctx.lineTo(0, outer);
      ctx.moveTo(-outer, 0);
      ctx.lineTo(outer, 0);
      ctx.moveTo(-diag, -diag);
      ctx.lineTo(diag, diag);
      ctx.moveTo(diag, -diag);
      ctx.lineTo(-diag, diag);
      ctx.stroke();
      break;
    }
    case "star5": {
      const spikes = 5;
      const outer = r * 0.92;
      const inner = r * 0.4;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "moon": {
      // Crisp filled crescent moon via path cutout using evenodd rule
      const cr = r * 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.arc(cr * 0.45, -cr * 0.25, cr * 0.72, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
      break;
    }
    case "bolt": {
      ctx.beginPath();
      ctx.moveTo(r * 0.16, -r * 0.95);
      ctx.lineTo(-r * 0.56, r * 0.08);
      ctx.lineTo(r * 0.04, r * 0.08);
      ctx.lineTo(-r * 0.2, r * 0.95);
      ctx.lineTo(r * 0.56, -r * 0.12);
      ctx.lineTo(-r * 0.02, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "saturn": {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.rotate(-0.26);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "diamond": {
      const dr = r * 0.82;
      ctx.beginPath();
      ctx.moveTo(0, -dr);
      ctx.lineTo(dr * 0.76, 0);
      ctx.lineTo(0, dr);
      ctx.lineTo(-dr * 0.76, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "triangle": {
      const tr = r * 0.86;
      ctx.beginPath();
      ctx.moveTo(0, -tr);
      ctx.lineTo(tr * 0.88, tr * 0.68);
      ctx.lineTo(-tr * 0.88, tr * 0.68);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "plus": {
      const pr = r * 0.68;
      ctx.beginPath();
      ctx.moveTo(0, -pr);
      ctx.lineTo(0, pr);
      ctx.moveTo(-pr, 0);
      ctx.lineTo(pr, 0);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function createGlyphAtlas(spriteSize: number, dpr: number, color: string, glow: boolean) {
  const sprites: HTMLCanvasElement[] = [];
  const pxSize = Math.ceil(spriteSize * dpr);
  const center = pxSize / 2;
  const radius = spriteSize * 0.34 * dpr;

  for (const name of GLYPH_NAMES) {
    const off = document.createElement("canvas");
    off.width = pxSize;
    off.height = pxSize;
    const octx = off.getContext("2d");
    if (octx) {
      octx.translate(center, center);
      if (glow) {
        octx.shadowColor = color;
        octx.shadowBlur = 5 * dpr;
      }
      drawGlyph(octx, name, radius, color);
    }
    sprites.push(off);
  }
  return sprites;
}

interface ColumnStream {
  headRow: number;
  speed: number; // rows per second
  trailLength: number;
  symbols: number[];
  gapRows: number;
  swapTimer: number;
  opacityBoost: number;
}

const randomGlyphIndex = () => Math.floor(Math.random() * GLYPH_NAMES.length);

const MatrixSymbolsRain = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cellSize = 26;
    let cols = 0;
    let rows = 0;
    let columns: ColumnStream[] = [];
    let headSprites: HTMLCanvasElement[] = [];
    let trailSprites: HTMLCanvasElement[] = [];

    let isVisible = true;
    let rafId = 0;
    let lastTime = 0;

    const initColumn = (seedOnScreen: boolean): ColumnStream => {
      const trailLength = 6 + Math.floor(Math.random() * 10); // 6..15 symbols
      const maxRows = Math.max(rows, 18);
      const symbols = Array.from({ length: maxRows + trailLength + 6 }, () => randomGlyphIndex());
      return {
        headRow: seedOnScreen
          ? Math.random() * (maxRows + trailLength) - trailLength * 0.4
          : -Math.random() * 18 - 2,
        speed: 3.5 + Math.random() * 5, // 3.5..8.5 cells/sec
        trailLength,
        symbols,
        gapRows: 3 + Math.random() * 14,
        swapTimer: 0.1 + Math.random() * 0.35,
        opacityBoost: 0.72 + Math.random() * 0.38,
      };
    };

    const setup = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cellSize = width < 640 ? 22 : 26;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      headSprites = createGlyphAtlas(cellSize, dpr, "#b8ff8a", true);
      trailSprites = createGlyphAtlas(cellSize, dpr, "#00ff88", false);

      cols = Math.max(1, Math.ceil(width / cellSize));
      rows = Math.max(1, Math.ceil(height / cellSize));
      columns = Array.from({ length: cols }, () => initColumn(true));
    };

    const renderFrame = (dt: number, advance: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const drawSize = cellSize * dpr;
      const topFadeEnd = height * 0.1;
      const bottomFadeStart = height * 0.56;
      const bottomFadeEnd = height * 0.86;

      for (let c = 0; c < cols; c++) {
        const col = columns[c];
        if (advance) {
          col.headRow += col.speed * dt;
          col.swapTimer -= dt;
          if (col.swapTimer <= 0) {
            col.swapTimer = 0.08 + Math.random() * 0.25;
            const headIdx = Math.floor(col.headRow);
            if (headIdx >= 0 && headIdx < col.symbols.length) {
              col.symbols[headIdx] = randomGlyphIndex();
            }
            const randIdx = Math.floor(Math.random() * col.symbols.length);
            col.symbols[randIdx] = randomGlyphIndex();
          }

          if (col.headRow - col.trailLength > rows + col.gapRows) {
            columns[c] = initColumn(false);
            continue;
          }
        }

        const x = Math.floor(c * cellSize * dpr);
        const headIdx = Math.floor(col.headRow);

        for (let t = 0; t <= col.trailLength; t++) {
          const rIdx = headIdx - t;
          if (rIdx < 0 || rIdx >= rows) continue;

          const yPx = rIdx * cellSize;
          if (yPx > bottomFadeEnd) continue;

          let verticalFade = 1;
          if (yPx < topFadeEnd) {
            verticalFade = Math.max(0, yPx / topFadeEnd);
          } else if (yPx > bottomFadeStart) {
            verticalFade = Math.max(
              0,
              1 - (yPx - bottomFadeStart) / (bottomFadeEnd - bottomFadeStart)
            );
          }
          if (verticalFade <= 0.01) continue;

          const symIdx = col.symbols[((rIdx % col.symbols.length) + col.symbols.length) % col.symbols.length];
          const y = Math.floor(yPx * dpr);

          if (t === 0) {
            ctx.globalAlpha = Math.min(1, 0.92 * verticalFade * col.opacityBoost);
            ctx.drawImage(headSprites[symIdx], x, y, drawSize, drawSize);
          } else {
            const norm = 1 - t / (col.trailLength + 1);
            const alpha = Math.pow(norm, 1.55) * 0.52 * verticalFade * col.opacityBoost;
            if (alpha <= 0.015) continue;
            ctx.globalAlpha = alpha;
            ctx.drawImage(trailSprites[symIdx], x, y, drawSize, drawSize);
          }
        }
      }

      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (!isVisible || document.hidden || reducedMq.matches) {
        rafId = 0;
        return;
      }
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;
      renderFrame(dt, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMq.matches) {
        renderFrame(0, false);
        return;
      }
      if (!rafId && isVisible && !document.hidden) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    setup();
    renderFrame(0, false);
    startLoop();

    const resizeObserver = new ResizeObserver(() => {
      setup();
      renderFrame(0, false);
    });
    resizeObserver.observe(parent);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(parent);

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onMotionChange = () => {
      if (reducedMq.matches) {
        stopLoop();
        renderFrame(0, false);
      } else {
        startLoop();
      }
    };
    reducedMq.addEventListener("change", onMotionChange);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMq.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none z-[1] opacity-[0.35]"
      style={{
        maskImage:
          "radial-gradient(ellipse 38% 36% at 50% 29%, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.68) 58%, rgba(0,0,0,1) 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 38% 36% at 50% 29%, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.68) 58%, rgba(0,0,0,1) 100%)",
      }}
    />
  );
};

export default memo(MatrixSymbolsRain);
