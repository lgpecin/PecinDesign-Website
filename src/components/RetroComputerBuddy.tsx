import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import retroPcImg from "@/assets/redesign/retro-pc-realistic.webp";
import { useLanguage } from "@/contexts/LanguageContext";

type Expression = "idle" | "happy" | "curious" | "excited";

interface RetroComputerBuddyProps {
  onHighlightCTA?: () => void;
}

let sharedVoiceCtx: AudioContext | null = null;

/**
 * Plays a warm, low-mid Undertale/Sans-style retro speech blip.
 * Safe under browser autoplay restrictions (silently skips until unlocked).
 */
const playSansBlip = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedVoiceCtx || sharedVoiceCtx.state === "closed") {
      sharedVoiceCtx = new AudioCtx();
    }
    const ctx = sharedVoiceCtx;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
      return;
    }

    const now = ctx.currentTime;
    const baseFreq = 148 + (Math.random() - 0.5) * 22;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.048);

    osc2.type = "square";
    osc2.frequency.setValueAtTime(baseFreq * 0.5, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(920, now);
    filter.Q.setValueAtTime(1.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.22, now);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.055);
    osc2.stop(now + 0.055);
  } catch {
    // Ignore audio errors when restricted by browser policy
  }
};

const unlockAudio = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedVoiceCtx || sharedVoiceCtx.state === "closed") {
      sharedVoiceCtx = new AudioCtx();
    }
    if (sharedVoiceCtx.state === "suspended") {
      void sharedVoiceCtx.resume().catch(() => {});
    }
  } catch {
    // Ignore
  }
};

interface QuickOption {
  id: "quote" | "services" | "who";
  label: string;
}

const DIALOGUE = {
  pt: {
    greeting: "Olá humano, posso te ajudar?",
    muteLabel: "Silenciar voz",
    unmuteLabel: "Ativar voz",
    options: [
      { id: "quote", label: "ORÇAMENTO" },
      { id: "services", label: "SERVIÇOS" },
      { id: "who", label: "QUEM É?" },
    ] as readonly QuickOption[],
    replies: {
      quote: "Opa! Pra orçamento, clica ali no botão verde do WhatsApp. O Leo responde rapidão!",
      services: "Branding, direção de arte, social media e interfaces. Dá uma olhada nas pastas lá em cima!",
      who: "Sou um velho CRT que ganhou consciência. Agora ajudo humanos a falarem com o Leo.",
      clicks: [
        "Ei! Isso faz cócegas nos meus pixels.",
        "eh eh eh... eu só faço o barulhinho, não solto laser.",
        "Beep boop. Ainda funcionando desde 1998!",
      ],
    },
  },
  en: {
    greeting: "Hello human, can I help you?",
    muteLabel: "Mute voice",
    unmuteLabel: "Unmute voice",
    options: [
      { id: "quote", label: "QUOTE" },
      { id: "services", label: "WORK" },
      { id: "who", label: "WHO?" },
    ] as readonly QuickOption[],
    replies: {
      quote: "Nice! For quotes, hit that green WhatsApp button on the right. Leo replies super fast!",
      services: "Branding, art direction, social media, and digital interfaces. Check out the folders above!",
      who: "I'm an old CRT that gained consciousness. Now I help humans talk to Leo.",
      clicks: [
        "Hey! That tickles my phosphor pixels.",
        "heh heh heh... I only do the voice blips, no blasters.",
        "Beep boop. Still running smoothly since 1998!",
      ],
    },
  },
} as const;

const RetroComputerBuddy = ({ onHighlightCTA }: RetroComputerBuddyProps) => {
  const { language } = useLanguage();
  const copy = DIALOGUE[language];

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [fullText, setFullText] = useState<string>(copy.greeting);
  const [displayedText, setDisplayedText] = useState<string>("");
  const [isTyping, setIsTyping] = useState(false);
  const [expression, setExpression] = useState<Expression>("idle");
  const [isBlinking, setIsBlinking] = useState(false);
  const [muted, setMuted] = useState(false);

  const clickIdxRef = useRef(0);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const speak = useCallback((text: string, nextExpression: Expression = "happy") => {
    setExpression(nextExpression);
    setFullText(text);
  }, []);

  useEffect(() => {
    setFullText(DIALOGUE[language].greeting);
    setExpression("idle");
  }, [language]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasEntered) return;

    let charIdx = 0;
    let nonSpaceCount = 0;
    setDisplayedText("");
    setIsTyping(true);

    const timer = window.setInterval(() => {
      charIdx += 1;
      setDisplayedText(fullText.slice(0, charIdx));

      const ch = fullText[charIdx - 1];
      if (ch && ch.trim() !== "") {
        nonSpaceCount += 1;
        if (nonSpaceCount % 2 === 1 && !mutedRef.current) {
          playSansBlip();
        }
      }

      if (charIdx >= fullText.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, 34);

    return () => window.clearInterval(timer);
  }, [fullText, hasEntered]);

  useEffect(() => {
    let timeoutId = 0;
    const scheduleBlink = () => {
      const wait = 2600 + Math.random() * 2800;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        timeoutId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, wait);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const handleOptionClick = (optionId: QuickOption["id"]) => {
    unlockAudio();
    if (optionId === "quote") {
      speak(copy.replies.quote, "excited");
      onHighlightCTA?.();
    } else if (optionId === "services") {
      speak(copy.replies.services, "curious");
    } else {
      speak(copy.replies.who, "happy");
    }
  };

  const handleFaceClick = () => {
    unlockAudio();
    const list = copy.replies.clicks;
    const msg = list[clickIdxRef.current % list.length];
    clickIdxRef.current += 1;
    speak(msg, "excited");
  };

  const mouthOpen = isTyping && displayedText.length % 2 === 0;

  return (
    <div ref={rootRef} className="w-full max-w-[330px] sm:max-w-[370px] md:max-w-[390px] flex flex-col items-center">
      {/* Undertale-style Speech Bubble */}
      <div className="relative w-full max-w-[300px] sm:max-w-[320px] mb-1.5 min-h-[66px] flex items-end justify-center z-20">
        <div
          className="relative w-full bg-[#060908]/95 border-2 border-white px-3.5 py-2.5 text-left shadow-[0_0_0_2px_#060908,0_10px_28px_rgba(0,0,0,0.6)]"
          aria-live="polite"
        >
          <p className="font-mono text-[12px] sm:text-[13px] text-white leading-relaxed min-h-[2.4em]">
            <span className="text-[#00ff88] mr-1.5 select-none">*</span>
            {displayedText}
            {isTyping && (
              <span className="inline-block w-[7px] h-[13px] bg-[#ccff00] ml-0.5 align-middle animate-pulse" />
            )}
          </p>
          <span
            aria-hidden="true"
            className="absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[10px] border-t-white"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[8px] border-t-[#060908]"
          />
        </div>
      </div>

      {/* Photorealistic Vintage CRT Computer + Live Interactive Screen Overlay */}
      <div className="relative w-full select-none">
        <img
          src={retroPcImg}
          alt={language === "en" ? "Vintage CRT desktop computer" : "Computador CRT retrô"}
          width={758}
          height={744}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="w-full h-auto block drop-shadow-[0_22px_40px_rgba(0,0,0,0.85)]"
        />

        {/* Exact Glass CRT Screen Overlay */}
        <div
          className="absolute overflow-hidden rounded-[8px] flex flex-col justify-between p-1.5 sm:p-2"
          style={{
            left: "26.25%",
            top: "10.62%",
            width: "47.10%",
            height: "37.37%",
            background:
              "radial-gradient(ellipse at center, rgba(0, 255, 136, 0.14) 0%, rgba(2, 10, 6, 0.65) 78%, rgba(1, 5, 3, 0.92) 100%)",
            boxShadow: "inset 0 0 18px rgba(0, 255, 136, 0.22)",
          }}
        >
          {/* Scanlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, rgba(0,255,136,0.14) 0px, rgba(0,255,136,0.14) 1px, transparent 1px, transparent 3px)",
            }}
          />

          {/* Tiny Mute/Unmute Toggle inside top-right of screen */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              unlockAudio();
              setMuted((prev) => !prev);
            }}
            aria-label={muted ? copy.unmuteLabel : copy.muteLabel}
            title={muted ? copy.unmuteLabel : copy.muteLabel}
            className="absolute top-1.5 right-1.5 z-20 w-5 h-5 bg-[#020805]/70 border border-[#00ff88]/45 flex items-center justify-center text-[#00ff88] hover:border-[#ccff00] hover:text-[#ccff00] transition-colors"
          >
            {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </button>

          {/* Animated CRT Face (clickable) */}
          <button
            type="button"
            onClick={handleFaceClick}
            aria-label={language === "en" ? "Click the computer face" : "Clique no rostinho do computador"}
            className="relative z-10 flex-1 w-full flex items-center justify-center cursor-pointer focus:outline-none pt-1"
          >
            <svg
              viewBox="0 0 160 95"
              className="w-[82%] max-h-full h-auto drop-shadow-[0_0_8px_rgba(0,255,136,0.7)] transition-transform duration-150 active:scale-95"
              aria-hidden="true"
            >
              {/* Eyes */}
              {isBlinking ? (
                <g stroke="#00ff88" strokeWidth="5.5" strokeLinecap="round">
                  <line x1="38" y1="36" x2="62" y2="36" />
                  <line x1="98" y1="36" x2="122" y2="36" />
                </g>
              ) : expression === "happy" || expression === "excited" ? (
                <g stroke="#00ff88" strokeWidth="5.5" strokeLinecap="round" fill="none">
                  <path d="M 38 40 Q 50 24 62 40" />
                  <path d="M 98 40 Q 110 24 122 40" />
                </g>
              ) : expression === "curious" ? (
                <g fill="#00ff88">
                  <rect x="43" y="25" width="14" height="19" />
                  <rect x="103" y="30" width="14" height="11" />
                </g>
              ) : (
                <g fill="#00ff88">
                  <rect x="43" y="25" width="14" height="19" />
                  <rect x="103" y="25" width="14" height="19" />
                  <rect x="47" y="28" width="4" height="4" fill="#d9ffbf" />
                  <rect x="107" y="28" width="4" height="4" fill="#d9ffbf" />
                </g>
              )}

              {/* Cheeks on excited */}
              {expression === "excited" && (
                <g fill="#ccff00" opacity="0.65">
                  <rect x="24" y="46" width="12" height="5" />
                  <rect x="124" y="46" width="12" height="5" />
                </g>
              )}

              {/* Mouth (synced with typewriter speech) */}
              {mouthOpen ? (
                <rect x="63" y="58" width="34" height="14" fill="#ccff00" />
              ) : expression === "excited" ? (
                <path d="M 55 58 Q 80 82 105 58 Z" fill="#00ff88" />
              ) : expression === "curious" ? (
                <rect x="67" y="63" width="26" height="5" fill="#00ff88" />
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
          </button>

          {/* Terminal Dialogue Buttons INSIDE the CRT Screen */}
          <div className="relative z-10 w-full flex flex-wrap items-center justify-center gap-1 pt-0.5">
            {copy.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleOptionClick(opt.id)}
                className="font-mono text-[7px] sm:text-[8px] font-bold tracking-wide px-1.5 py-[2px] bg-[#00ff88]/10 border border-[#00ff88]/55 text-[#b8ff8a] hover:bg-[#00ff88] hover:text-black transition-colors cursor-pointer whitespace-nowrap leading-tight"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(RetroComputerBuddy);
