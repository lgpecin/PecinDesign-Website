import { memo, useCallback, useEffect, useRef, useState } from "react";
import retroPcImg from "@/assets/redesign/retro-pc-realistic.webp";
import { useLanguage } from "@/contexts/LanguageContext";

type PeekPhase = "waiting" | "entering" | "visible" | "exiting" | "gone";

interface PecePeekBuddyProps {
  hasAdminButton?: boolean;
}

const ENTER_DELAY_MS = 3950;
const ENTER_ANIM_MS = 680;
const VISIBLE_HOLD_MS = 5600;
const EXIT_ANIM_MS = 560;
const TYPE_INTERVAL_MS = 34;

let peekAudioCtx: AudioContext | null = null;

const playPeekBlip = (freq = 165, duration = 0.045) => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!peekAudioCtx || peekAudioCtx.state === "closed") {
      peekAudioCtx = new AudioCtx();
    }
    const ctx = peekAudioCtx;
    if (ctx.state === "suspended") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + duration);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(980, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Ignore autoplay / audio errors
  }
};

const playJumpClickSound = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!peekAudioCtx || peekAudioCtx.state === "closed") {
      peekAudioCtx = new AudioCtx();
    }
    const ctx = peekAudioCtx;

    const fire = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    };

    if (ctx.state === "running") {
      fire();
    } else {
      void ctx.resume().then(fire).catch(() => {});
    }
  } catch {
    // Ignore audio errors
  }
};

const PecePeekBuddy = ({ hasAdminButton = false }: PecePeekBuddyProps) => {
  const { t, language } = useLanguage();
  const message = t("floating.peek_cta");

  const [phase, setPhase] = useState<PeekPhase>("waiting");
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);

  const phaseRef = useRef<PeekPhase>("waiting");
  const exitTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  phaseRef.current = phase;

  const triggerExit = useCallback(() => {
    if (phaseRef.current === "exiting" || phaseRef.current === "gone" || phaseRef.current === "waiting") {
      return;
    }
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setPhase("exiting");
    exitTimerRef.current = window.setTimeout(() => {
      setPhase("gone");
    }, EXIT_ANIM_MS);
  }, []);

  // Main lifecycle: wait briefly -> hop in -> hold -> duck back down
  useEffect(() => {
    let enterDoneTimer: number | null = null;
    const enterDelayTimer = window.setTimeout(() => {
      // Skip peeking if user already scrolled down to #contact
      const contactEl = document.getElementById("contact");
      if (contactEl) {
        const rect = contactEl.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.85) {
          setPhase("gone");
          return;
        }
      }

      setPhase("entering");

      enterDoneTimer = window.setTimeout(() => {
        setPhase("visible");
      }, ENTER_ANIM_MS);

      holdTimerRef.current = window.setTimeout(() => {
        triggerExit();
      }, ENTER_ANIM_MS + VISIBLE_HOLD_MS);
    }, ENTER_DELAY_MS);

    return () => {
      window.clearTimeout(enterDelayTimer);
      if (enterDoneTimer) window.clearTimeout(enterDoneTimer);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, [triggerExit]);

  // If user manually scrolls down to #contact while Pecê is peeking, duck away immediately
  useEffect(() => {
    if (phase !== "entering" && phase !== "visible") return;
    const contactEl = document.getElementById("contact");
    if (!contactEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          triggerExit();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(contactEl);
    return () => observer.disconnect();
  }, [phase, triggerExit]);

  // Typewriter speech animation when Pecê hops in
  const isPeekActive = phase === "entering" || phase === "visible";
  useEffect(() => {
    if (!isPeekActive) return;

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMq.matches) {
      setDisplayedText(message);
      setIsTyping(false);
      return;
    }

    let charIdx = 0;
    let nonSpaceCount = 0;
    let typeTimer: number | null = null;
    setDisplayedText("");
    setIsTyping(true);

    const startDelay = window.setTimeout(() => {
      typeTimer = window.setInterval(() => {
        charIdx += 1;
        setDisplayedText(message.slice(0, charIdx));

        const ch = message[charIdx - 1];
        if (ch && ch.trim() !== "") {
          nonSpaceCount += 1;
          if (nonSpaceCount % 2 === 1) {
            playPeekBlip(156 + (Math.random() - 0.5) * 20);
          }
        }

        if (charIdx >= message.length) {
          if (typeTimer) window.clearInterval(typeTimer);
          typeTimer = null;
          setIsTyping(false);
        }
      }, TYPE_INTERVAL_MS);
    }, 260);

    return () => {
      window.clearTimeout(startDelay);
      if (typeTimer) window.clearInterval(typeTimer);
    };
  }, [message, isPeekActive]);

  // Natural blinking while visible
  useEffect(() => {
    if (phase !== "entering" && phase !== "visible") return;
    let timeoutId = 0;
    const scheduleBlink = () => {
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        timeoutId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, 2200 + Math.random() * 1800);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, [phase]);

  const handleClick = () => {
    playJumpClickSound();
    const contactEl = document.getElementById("contact");
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    triggerExit();
  };

  if (phase === "waiting" || phase === "gone") {
    return null;
  }

  const mouthOpen = isTyping && displayedText.length % 2 === 0;
  const animClass =
    phase === "entering"
      ? "animate-pece-peek-in"
      : phase === "exiting"
      ? "animate-pece-peek-out"
      : "animate-pece-peek-idle";

  return (
    <div
      data-testid="pece-peek-buddy"
      data-phase={phase}
      className={`yuro-hide-in-secret fixed bottom-0 z-[60] ${
        hasAdminButton ? "left-20 sm:left-24" : "left-3 sm:left-6"
      } ${phase === "exiting" ? "pointer-events-none" : "pointer-events-auto"}`}
    >
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label={t("floating.peek_aria")}
        title={message.replace("\n", " ")}
        className={`group relative flex flex-col items-start text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] ${animClass}`}
      >
        {/* Undertale-style Speech Bubble tightly proportioned to the text (no jitter while typing) */}
        <div
          className="relative mb-1.5 ml-0.5 w-fit bg-[#060908] border-2 border-white px-3 py-2 shadow-[0_0_0_2px_#060908,0_10px_24px_rgba(0,0,0,0.7)] group-hover:border-[#00ff88] transition-colors duration-200 animate-pece-bubble-pop"
          style={{ animationDelay: "180ms" }}
          aria-live="polite"
        >
          <div className="grid">
            {/* Invisible full-message sizer so the bubble stays snugly fitted with zero empty right space */}
            <p
              aria-hidden="true"
              className="col-start-1 row-start-1 invisible whitespace-pre font-mono text-[11px] sm:text-[12px] leading-snug font-semibold pr-2"
            >
              <span className="mr-1">*</span>
              {message}
            </p>
            <p className="col-start-1 row-start-1 whitespace-pre font-mono text-[11px] sm:text-[12px] text-white leading-snug font-semibold">
              <span className="text-[#00ff88] mr-1 select-none">*</span>
              {displayedText}
              {isTyping && (
                <span className="inline-block w-[6px] h-[11px] bg-[#ccff00] ml-0.5 align-middle animate-pulse" />
              )}
            </p>
          </div>
          {/* Bubble downward tail aligned cleanly over Pecê's CRT monitor */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[10px] left-[46px] sm:left-[59px] w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[10px] border-t-white group-hover:border-t-[#00ff88] transition-colors duration-200"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-[7px] left-[48px] sm:left-[61px] w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-[#060908]"
          />
        </div>

        {/* Peeking CRT Monitor Head (cropped cleanly right under the monitor chin) */}
        <div className="relative w-[108px] sm:w-[134px] aspect-[577/398] overflow-hidden drop-shadow-[0_-4px_18px_rgba(0,0,0,0.65)] group-hover:drop-shadow-[0_0_20px_rgba(0,255,136,0.45)] transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-2 active:scale-95">
          {/* Inner wrapper maintains exact 577x613 aspect ratio so screen % matches pixel-perfectly */}
          <div className="relative w-full" style={{ aspectRatio: "577 / 613" }}>
            <img
              src={retroPcImg}
              alt={language === "en" ? "Pecê peeking up" : "Pecê espiando"}
              width={577}
              height={613}
              loading="eager"
              decoding="async"
              draggable={false}
              className="w-full h-auto block select-none"
            />

            {/* Exact Glass CRT Screen Overlay */}
            <div
              className="absolute overflow-hidden rounded-[6px] flex items-center justify-center p-1"
              style={{
                left: "18.89%",
                top: "12.56%",
                width: "61.87%",
                height: "45.36%",
                background:
                  "radial-gradient(ellipse at center, rgba(0, 255, 136, 0.16) 0%, rgba(2, 10, 6, 0.65) 78%, rgba(1, 5, 3, 0.92) 100%)",
                boxShadow: "inset 0 0 14px rgba(0, 255, 136, 0.25)",
              }}
            >
              {/* Scanlines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, rgba(0,255,136,0.16) 0px, rgba(0,255,136,0.16) 1px, transparent 1px, transparent 3px)",
                }}
              />

              {/* Animated Face */}
              <svg
                viewBox="0 0 160 95"
                className="relative z-10 w-[88%] max-h-[88%] h-auto drop-shadow-[0_0_8px_rgba(0,255,136,0.75)]"
                aria-hidden="true"
              >
                {isBlinking ? (
                  <g stroke="#00ff88" strokeWidth="5.5" strokeLinecap="round">
                    <line x1="38" y1="36" x2="62" y2="36" />
                    <line x1="98" y1="36" x2="122" y2="36" />
                  </g>
                ) : isHovered ? (
                  <g stroke="#00ff88" strokeWidth="5.5" strokeLinecap="round" fill="none">
                    <path d="M 38 40 Q 50 24 62 40" />
                    <path d="M 98 40 Q 110 24 122 40" />
                  </g>
                ) : (
                  <g fill="#00ff88">
                    <rect x="43" y="25" width="14" height="19" />
                    <rect x="103" y="25" width="14" height="19" />
                    <rect x="47" y="28" width="4" height="4" fill="#d9ffbf" />
                    <rect x="107" y="28" width="4" height="4" fill="#d9ffbf" />
                  </g>
                )}

                {isHovered && (
                  <g fill="#ccff00" opacity="0.65">
                    <rect x="24" y="46" width="12" height="5" />
                    <rect x="124" y="46" width="12" height="5" />
                  </g>
                )}

                {mouthOpen ? (
                  <rect x="63" y="58" width="34" height="14" fill="#ccff00" />
                ) : isHovered ? (
                  <path d="M 55 58 Q 80 82 105 58 Z" fill="#00ff88" />
                ) : (
                  <path
                    d="M 57 60 Q 80 78 103 60"
                    stroke="#00ff88"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
              </svg>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
};

export default memo(PecePeekBuddy);
