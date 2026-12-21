import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import logo from "@/assets/logo.png";
import pecinPhotoCutout from "@/assets/redesign/pecin-photo-cutout.webp";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Instagram, Linkedin } from "lucide-react";
import BehanceIcon from "@/components/icons/BehanceIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import InfiniteCarousel from "@/components/InfiniteCarousel";
import FloatingHeroIcons from "@/components/FloatingHeroIcons";
import MatrixSymbolsRain from "@/components/MatrixSymbolsRain";
import { useLanguage } from "@/contexts/LanguageContext";

type HandleId = "nw" | "ne" | "sw" | "se" | "n" | "s" | "w" | "e";

interface SelectionHandle {
  id: HandleId;
  dirX: number;
  dirY: number;
  cursor: string;
  pos: CSSProperties;
}

const SELECTION_HANDLES: readonly SelectionHandle[] = [
  { id: "nw", dirX: -1, dirY: -1, cursor: "cursor-nwse-resize", pos: { top: "-5px", left: "-5px" } },
  { id: "ne", dirX: 1, dirY: -1, cursor: "cursor-nesw-resize", pos: { top: "-5px", right: "-5px" } },
  { id: "sw", dirX: -1, dirY: 1, cursor: "cursor-nesw-resize", pos: { bottom: "-5px", left: "-5px" } },
  { id: "se", dirX: 1, dirY: 1, cursor: "cursor-nwse-resize", pos: { bottom: "-5px", right: "-5px" } },
  { id: "n", dirX: 0, dirY: -1, cursor: "cursor-ns-resize", pos: { top: "-5px", left: "calc(50% - 5px)" } },
  { id: "s", dirX: 0, dirY: 1, cursor: "cursor-ns-resize", pos: { bottom: "-5px", left: "calc(50% - 5px)" } },
  { id: "w", dirX: -1, dirY: 0, cursor: "cursor-ew-resize", pos: { top: "calc(50% - 5px)", left: "-5px" } },
  { id: "e", dirX: 1, dirY: 0, cursor: "cursor-ew-resize", pos: { top: "calc(50% - 5px)", right: "-5px" } },
];

type BoxPhase = "idle" | "exploded" | "respawning";

interface ExplosionParticle {
  id: string;
  kind: "char" | "handle" | "dash";
  char?: string;
  color: string;
  leftPct: number;
  topPct: number;
  tx: number;
  ty: number;
  rot: number;
  endScale: number;
  delayMs: number;
}

let sharedPopCtx: AudioContext | null = null;

const playBoxExplodeSound = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedPopCtx || sharedPopCtx.state === "closed") {
      sharedPopCtx = new AudioCtx();
    }
    const ctx = sharedPopCtx;

    const trigger = () => {
      const now = ctx.currentTime;
      const len = Math.ceil(ctx.sampleRate * 0.24);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.24);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.26, now + 0.008);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.25);

      const thump = ctx.createOscillator();
      thump.type = "triangle";
      thump.frequency.setValueAtTime(175, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.001, now);
      tGain.gain.linearRampToValueAtTime(0.22, now + 0.005);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      thump.connect(tGain);
      tGain.connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.21);
    };

    if (ctx.state === "running") {
      trigger();
    } else {
      void ctx.resume().then(trigger).catch(() => {});
    }
  } catch {
    // Ignore audio errors when restricted by browser policy
  }
};

const buildExplosionParticles = (line1: string, line2: string): ExplosionParticle[] => {
  const particles: ExplosionParticle[] = [];

  const pushLineChars = (text: string, topPct: number, color: string, prefix: string) => {
    const chars = Array.from(text);
    const total = Math.max(chars.length, 1);
    chars.forEach((ch, idx) => {
      if (ch.trim() === "") return;
      const normX = (idx + 0.5) / total;
      const leftPct = 10 + normX * 80;
      const dirX = (normX - 0.5) * 2;
      const dirY = topPct < 50 ? -0.75 : 0.75;
      const speed = 110 + Math.random() * 145;
      particles.push({
        id: `${prefix}-${idx}`,
        kind: "char",
        char: ch,
        color,
        leftPct,
        topPct,
        tx: dirX * speed + (Math.random() - 0.5) * 85,
        ty: dirY * (65 + Math.random() * 110) + (Math.random() - 0.5) * 70,
        rot: (Math.random() - 0.5) * 320,
        endScale: 0.35 + Math.random() * 0.35,
        delayMs: Math.floor(Math.random() * 45),
      });
    });
  };

  pushLineChars(line1, 34, "#ffffff", "l1");
  pushLineChars(line2, 68, "#00ff88", "l2");

  // 8 handle shards flying outward from border handles
  const handleCoords = [
    { leftPct: 0, topPct: 0, dx: -1, dy: -1 },
    { leftPct: 100, topPct: 0, dx: 1, dy: -1 },
    { leftPct: 0, topPct: 100, dx: -1, dy: 1 },
    { leftPct: 100, topPct: 100, dx: 1, dy: 1 },
    { leftPct: 50, topPct: 0, dx: 0, dy: -1 },
    { leftPct: 50, topPct: 100, dx: 0, dy: 1 },
    { leftPct: 0, topPct: 50, dx: -1, dy: 0 },
    { leftPct: 100, topPct: 50, dx: 1, dy: 0 },
  ];
  handleCoords.forEach((h, i) => {
    const dist = 120 + Math.random() * 120;
    particles.push({
      id: `handle-${i}`,
      kind: "handle",
      color: i % 2 === 0 ? "#ffffff" : "#ccff00",
      leftPct: h.leftPct,
      topPct: h.topPct,
      tx: h.dx * dist + (Math.random() - 0.5) * 60,
      ty: h.dy * dist + (Math.random() - 0.5) * 60,
      rot: (Math.random() - 0.5) * 420,
      endScale: 0.25,
      delayMs: 0,
    });
  });

  // 10 dashed border line shards
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const dist = 100 + Math.random() * 125;
    particles.push({
      id: `dash-${i}`,
      kind: "dash",
      color: i % 3 === 0 ? "#ff3b4c" : "#ffffff",
      leftPct: 50 + Math.cos(angle) * 45,
      topPct: 50 + Math.sin(angle) * 42,
      tx: Math.cos(angle) * dist,
      ty: Math.sin(angle) * dist,
      rot: (angle * 180) / Math.PI + (Math.random() - 0.5) * 180,
      endScale: 0.2,
      delayMs: Math.floor(Math.random() * 35),
    });
  }

  return particles;
};

interface ActiveStretchDrag {
  pointerId: number;
  startX: number;
  startY: number;
  centerX: number;
  centerY: number;
  baseRadius: number;
  dirX: number;
  dirY: number;
  isEdgeDrag: boolean;
  pull: number;
  strain: number;
  overstretchStart: number | null;
}

const Hero = () => {
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const whatsappLink = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(settings.whatsapp_message)}`;
  const heroRef = useRef<HTMLElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const [boxPhase, setBoxPhase] = useState<BoxPhase>("idle");
  const [strainLevel, setStrainLevel] = useState(0);
  const [particles, setParticles] = useState<ExplosionParticle[]>([]);

  const phaseRef = useRef<BoxPhase>("idle");
  const dragRef = useRef<ActiveStretchDrag | null>(null);
  const respawnTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const line1Ref = useRef("");
  const line2Ref = useRef("");

  phaseRef.current = boxPhase;
  line1Ref.current = t("hero.box_line1");
  line2Ref.current = t("hero.box_line2");

  const triggerExplosion = useCallback(() => {
    if (phaseRef.current === "exploded") return;
    dragRef.current = null;
    setStrainLevel(0);
    setParticles(buildExplosionParticles(line1Ref.current, line2Ref.current));
    setBoxPhase("exploded");
    playBoxExplodeSound();

    if (respawnTimerRef.current) window.clearTimeout(respawnTimerRef.current);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);

    respawnTimerRef.current = window.setTimeout(() => {
      setParticles([]);
      setBoxPhase("respawning");
      if (boxRef.current) {
        boxRef.current.style.transform = "rotate(-0.5deg) scale(1)";
      }
      idleTimerRef.current = window.setTimeout(() => {
        setBoxPhase("idle");
      }, 500);
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (respawnTimerRef.current) window.clearTimeout(respawnTimerRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  // Mouse-follow subtle parallax + active stretch/shake RAF loop
  useEffect(() => {
    const heroEl = heroRef.current;
    const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    let targetX = 0;
    let targetY = 0;
    let targetRot = -0.5;
    let curX = 0;
    let curY = 0;
    let curRot = -0.5;
    let curScale = 1;
    let rafId = 0;
    let listening = false;
    let lastReportedStrain = 0;

    const animate = () => {
      const drag = dragRef.current;

      if (drag && phaseRef.current === "idle") {
        // Compute elastic box stretch from outward pull distance
        const clampedPull = Math.max(0, drag.pull);
        const targetScale =
          clampedPull <= 75
            ? 1 + 0.18 * (1 - Math.exp(-clampedPull / 42))
            : 1.18 + Math.min(0.055, ((clampedPull - 75) / 80) * 0.055);

        const strain =
          clampedPull <= 75 ? 0 : Math.min(1, (clampedPull - 75) / 80);
        drag.strain = strain;

        // Trigger explosion if pulled past hard limit or overstretched for >= 650ms
        if (clampedPull >= 115) {
          if (drag.overstretchStart === null) {
            drag.overstretchStart = performance.now();
          }
          if (clampedPull >= 155 || performance.now() - drag.overstretchStart >= 650) {
            rafId = 0;
            triggerExplosion();
            return;
          }
        } else {
          drag.overstretchStart = null;
        }

        curScale += (targetScale - curScale) * 0.25;

        const shakeX = strain > 0 ? (Math.random() - 0.5) * 2 * strain * 9.5 : 0;
        const shakeY = strain > 0 ? (Math.random() - 0.5) * 2 * strain * 9.5 : 0;
        const shakeRot = strain > 0 ? (Math.random() - 0.5) * 2 * strain * 3.5 : 0;

        if (Math.abs(strain - lastReportedStrain) > 0.05 || (strain === 0 && lastReportedStrain !== 0)) {
          lastReportedStrain = strain;
          setStrainLevel(strain);
        }

        if (boxRef.current) {
          boxRef.current.style.transform = `translate3d(${(curX + shakeX).toFixed(2)}px, ${(curY + shakeY).toFixed(2)}px, 0) rotate(${(-0.5 + shakeRot).toFixed(2)}deg) scale(${curScale.toFixed(4)})`;
        }

        rafId = window.requestAnimationFrame(animate);
        return;
      }

      // Spring smoothly back to normal mouse-follow state
      if (lastReportedStrain !== 0) {
        lastReportedStrain = 0;
        setStrainLevel(0);
      }

      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      curRot += (targetRot - curRot) * 0.12;
      curScale += (1 - curScale) * 0.16;

      if (boxRef.current && phaseRef.current === "idle") {
        boxRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${curRot.toFixed(2)}deg) scale(${curScale.toFixed(4)})`;
      }

      if (
        Math.abs(targetX - curX) > 0.02 ||
        Math.abs(targetY - curY) > 0.02 ||
        Math.abs(targetRot - curRot) > 0.02 ||
        Math.abs(1 - curScale) > 0.002
      ) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const startAnim = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (dragRef.current || phaseRef.current !== "idle") return;
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const radius = 420;

      if (dist < radius) {
        const strength = 1 - dist / radius;
        targetX = Math.max(-12, Math.min(12, (dx / radius) * 28 * strength));
        targetY = Math.max(-8, Math.min(8, (dy / radius) * 20 * strength));
        targetRot = -0.5 + (targetX / 12) * 1.1;
      } else {
        targetX = 0;
        targetY = 0;
        targetRot = -0.5;
      }
      startAnim();
    };

    const handleMouseLeave = () => {
      if (dragRef.current) return;
      targetX = 0;
      targetY = 0;
      targetRot = -0.5;
      startAnim();
    };

    const handleWindowPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;

      if (drag.isEdgeDrag) {
        const currentRadius = Math.hypot(e.clientX - drag.centerX, e.clientY - drag.centerY);
        drag.pull = currentRadius - drag.baseRadius;
      } else {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const len = Math.hypot(drag.dirX, drag.dirY) || 1;
        drag.pull = (dx * drag.dirX + dy * drag.dirY) / len;
      }
      startAnim();
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      dragRef.current = null;
      startAnim();
    };

    const syncListeners = () => {
      const active = hoverMq.matches && !reducedMq.matches;
      if (active && heroEl && !listening) {
        heroEl.addEventListener("mousemove", handleMouseMove, { passive: true });
        heroEl.addEventListener("mouseleave", handleMouseLeave);
        listening = true;
      } else if ((!active || !heroEl) && listening && heroEl) {
        heroEl.removeEventListener("mousemove", handleMouseMove);
        heroEl.removeEventListener("mouseleave", handleMouseLeave);
        listening = false;
        if (boxRef.current && !dragRef.current) {
          boxRef.current.style.transform = "rotate(-0.5deg) scale(1)";
        }
      }
    };

    window.addEventListener("pointermove", handleWindowPointerMove);
    window.addEventListener("pointerup", handleWindowPointerUp);
    window.addEventListener("pointercancel", handleWindowPointerUp);

    syncListeners();
    hoverMq.addEventListener("change", syncListeners);
    reducedMq.addEventListener("change", syncListeners);

    return () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
      hoverMq.removeEventListener("change", syncListeners);
      reducedMq.removeEventListener("change", syncListeners);
      if (listening && heroEl) {
        heroEl.removeEventListener("mousemove", handleMouseMove);
        heroEl.removeEventListener("mouseleave", handleMouseLeave);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [triggerExplosion]);

  const startHandleDrag = (e: React.PointerEvent<HTMLElement>, handle: SelectionHandle) => {
    if (phaseRef.current !== "idle") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();

    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      centerX: cx,
      centerY: cy,
      baseRadius: Math.hypot(e.clientX - cx, e.clientY - cy),
      dirX: handle.dirX,
      dirY: handle.dirY,
      isEdgeDrag: false,
      pull: 0,
      strain: 0,
      overstretchStart: null,
    };
  };

  const startBoxEdgeDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "idle") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const nearLeft = e.clientX - rect.left < 18;
    const nearRight = rect.right - e.clientX < 18;
    const nearTop = e.clientY - rect.top < 18;
    const nearBottom = rect.bottom - e.clientY < 18;
    if (!nearLeft && !nearRight && !nearTop && !nearBottom) return;

    e.preventDefault();
    e.stopPropagation();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      centerX: cx,
      centerY: cy,
      baseRadius: Math.hypot(e.clientX - cx, e.clientY - cy),
      dirX: 0,
      dirY: 0,
      isEdgeDrag: true,
      pull: 0,
      strain: 0,
      overstretchStart: null,
    };
  };

  const borderColorClass =
    strainLevel > 0.55
      ? "border-[#ff3b4c] shadow-[0_0_24px_rgba(255,59,76,0.55)]"
      : strainLevel > 0.08
      ? "border-[#ccff00] shadow-[0_0_18px_rgba(204,255,0,0.42)]"
      : "border-white/80";

  const handleBorderColor =
    strainLevel > 0.55 ? "#ff3b4c" : strainLevel > 0.08 ? "#ccff00" : "#ffffff";

  const socialItems = [
    { href: settings.instagram_url, label: "Instagram", Icon: Instagram },
    { href: settings.linkedin_url, label: "LinkedIn", Icon: Linkedin },
    { href: settings.behance_url, label: "Behance", Icon: BehanceIcon },
  ];

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative overflow-hidden min-h-[100svh] sm:min-h-0 flex flex-col justify-between pt-20 sm:pt-24 md:pt-28 pb-0 bg-[#0a0c0e]"
    >
      {/* Infinite-resolution dark emerald vignette background + subtle grain */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        aria-hidden="true"
        style={{
          backgroundColor: "#020403",
          backgroundImage: [
            "radial-gradient(ellipse 58% 48% at 0% 0%, rgba(1, 56, 41, 0.72) 0%, transparent 65%)",
            "radial-gradient(ellipse 52% 45% at 100% 0%, rgba(1, 44, 32, 0.58) 0%, transparent 65%)",
            "radial-gradient(ellipse 55% 45% at 0% 100%, rgba(0, 42, 31, 0.55) 0%, transparent 65%)",
            "radial-gradient(ellipse 55% 45% at 100% 100%, rgba(0, 40, 29, 0.52) 0%, transparent 65%)",
          ].join(", "),
        }}
      >
        <div
          className="absolute inset-0 opacity-[0.045] mix-blend-screen"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* Matrix Falling Symbols Rain (stars, moons, bolts, sparkles...) */}
      <MatrixSymbolsRain />

      {/* Floating Draggable SVG Icons */}
      <FloatingHeroIcons containerRef={heroRef} />

      {/* Centered Hero Identity & CTA Block */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-20 flex-1 sm:flex-none flex flex-col items-center justify-center text-center pointer-events-none">
        {/* Pecin Design Logo */}
        <div className="animate-hero-title mb-6 sm:mb-7">
          <img
            src={logo}
            alt="Pecin Design"
            width={1429}
            height={657}
            loading="eager"
            decoding="async"
            className="h-[76px] sm:h-20 md:h-24 w-auto animate-logo-pulse"
          />
        </div>

        {/* Dashed Selection Box: 2 lines (resizable, shakes & explodes on overstretch, respawns) */}
        <div className="animate-hero-box relative mb-7 sm:mb-7 pointer-events-auto">
          <div
            ref={boxRef}
            data-testid="hero-selection-box"
            onPointerDown={startBoxEdgeDrag}
            className={`relative bg-black/60 border-[1.5px] sm:border-2 border-dashed px-7 sm:px-10 py-4 sm:py-5 will-change-transform transition-[border-color,box-shadow] duration-100 touch-none select-none ${borderColorClass} ${
              boxPhase === "exploded"
                ? "invisible pointer-events-none"
                : boxPhase === "respawning"
                ? "animate-box-respawn"
                : ""
            }`}
            style={{ transform: "rotate(-0.5deg)" }}
          >
            {SELECTION_HANDLES.map((handle) => (
              <button
                key={handle.id}
                type="button"
                data-handle={handle.id}
                aria-label="Redimensionar caixa de seleção"
                onPointerDown={(e) => startHandleDrag(e, handle)}
                className={`group absolute w-6 h-6 -m-[7px] flex items-center justify-center bg-transparent border-0 p-0 touch-none ${handle.cursor} z-20`}
                style={handle.pos}
              >
                <span
                  className="w-2 h-2 sm:w-2.5 sm:h-2.5 block transition-transform duration-150 group-hover:scale-125"
                  style={{
                    background: "#020403",
                    border: `1.5px solid ${handleBorderColor}`,
                  }}
                />
              </button>
            ))}
            <h1 className="text-center pointer-events-none">
              <span className="block font-bold text-white text-[26px] sm:text-3xl md:text-4xl leading-[1.2] tracking-tight whitespace-nowrap">
                {t("hero.box_line1")}
              </span>
              <span className="block font-bold text-[#00ff88] text-[26px] sm:text-3xl md:text-4xl leading-[1.2] tracking-tight whitespace-nowrap">
                {t("hero.box_line2")}
              </span>
            </h1>
          </div>

          {/* Explosion particles overlay (keeps layout box intact while exploding) */}
          {boxPhase === "exploded" && (
            <div
              data-testid="hero-box-explosion"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-visible"
            >
              {/* Radial shockwave flash ring */}
              <span className="absolute w-36 h-24 rounded-full border-2 border-[#ccff00] shadow-[0_0_28px_rgba(255,59,76,0.75)] animate-box-shockwave" />

              {particles.map((p) => {
                const vars = {
                  left: `${p.leftPct}%`,
                  top: `${p.topPct}%`,
                  "--tx": `${p.tx.toFixed(1)}px`,
                  "--ty": `${p.ty.toFixed(1)}px`,
                  "--rot": `${p.rot.toFixed(1)}deg`,
                  "--end-scale": String(p.endScale),
                  animationDelay: `${p.delayMs}ms`,
                } as CSSProperties;

                if (p.kind === "char") {
                  return (
                    <span
                      key={p.id}
                      style={{ ...vars, color: p.color }}
                      className="absolute font-bold text-xl sm:text-3xl md:text-4xl leading-none -translate-x-1/2 -translate-y-1/2 animate-box-shard"
                    >
                      {p.char}
                    </span>
                  );
                }

                if (p.kind === "handle") {
                  return (
                    <span
                      key={p.id}
                      style={{
                        ...vars,
                        borderColor: p.color,
                        backgroundColor: "#020403",
                      }}
                      className="absolute w-2.5 h-2.5 border-2 -translate-x-1/2 -translate-y-1/2 animate-box-shard"
                    />
                  );
                }

                return (
                  <span
                    key={p.id}
                    style={{ ...vars, backgroundColor: p.color }}
                    className="absolute w-4 h-[2px] -translate-x-1/2 -translate-y-1/2 animate-box-shard"
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Centered WhatsApp CTA */}
        <div className="animate-hero-btn mb-5 sm:mb-5 pointer-events-auto">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="font-boldonse whitespace-nowrap relative overflow-hidden inline-flex items-center justify-center gap-2.5 sm:gap-3 px-8 sm:px-10 py-4 sm:py-4 bg-[#00a166] hover:bg-[#00c17a] text-white rounded-none text-lg sm:text-xl md:text-2xl shadow-[0_8px_25px_rgba(0,161,102,0.45)] hover:shadow-[0_12px_35px_rgba(0,161,102,0.65)] transition-all duration-300 hover:scale-[1.03] active:scale-95"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[45%] animate-btn-shiny"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />
            <WhatsAppIcon className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 text-white shrink-0" />
            <span className="relative z-10">{t("hero.cta_whatsapp")}</span>
          </a>
        </div>

        {/* Centered Social Icons */}
        <div className="flex items-center justify-center gap-3.5 sm:gap-4 pointer-events-auto">
          {socialItems.map(({ href, label, Icon }, idx) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              className="animate-hero-social-item w-11 h-11 rounded-full bg-[#141517]/85 border border-white/20 flex items-center justify-center text-white/80 hover:text-white hover:border-[#00ff88] transition-all hover:scale-110 shadow-sm"
              style={{ animationDelay: `${260 + idx * 45}ms` }}
            >
              <Icon className="w-5 h-5" />
            </a>
          ))}
        </div>

        {/* Short Intro Text */}
        <p className="mt-6 sm:mt-8 max-w-[330px] sm:max-w-2xl mx-auto text-[13px] sm:text-sm md:text-[15px] text-white/85 leading-relaxed animate-hero-socials [text-wrap:balance]">
          {t("hero.intro_p1")}
          <span className="text-[#00ff88] font-bold">{t("hero.intro_highlight1")}</span>
          {t("hero.intro_p2")}
          <span className="sm:hidden"> </span>
          <br className="hidden sm:inline" />
          {t("hero.intro_p2_b")}
          <span className="text-[#00ff88] font-bold">{t("hero.intro_highlight2")}</span>
          {t("hero.intro_p3")}
        </p>
      </div>

      {/* Bottom Carousel + Right-Anchored Cutout Photo (flush at bottom edge) */}
      <div className="relative w-full mt-8 sm:mt-9 md:mt-12">
        <div className="relative z-10 w-full">
          <InfiniteCarousel />
        </div>

        <div className="absolute bottom-0 right-0 sm:right-2 md:right-6 lg:right-12 z-20 pointer-events-none animate-hero-photo">
          <img
            src={pecinPhotoCutout}
            alt="Leonardo Pecin - Brand Designer e Diretor de Arte"
            width={906}
            height={1024}
            loading="eager"
            decoding="async"
            className="h-[275px] sm:h-[325px] md:h-[415px] lg:h-[445px] w-auto max-w-[68vw] sm:max-w-none block drop-shadow-[-12px_0_28px_rgba(0,0,0,0.65)] select-none"
            draggable={false}
          />
        </div>
      </div>
    </section>
  );
};

export default memo(Hero);
