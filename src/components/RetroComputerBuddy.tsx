import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import retroPcImg from "@/assets/redesign/retro-pc-realistic.webp";
import retroSideMonitorImg from "@/assets/redesign/retro-side-monitor.webp";
import retroWoodenDeskImg from "@/assets/redesign/retro-wooden-desk.webp";
import { useLanguage } from "@/contexts/LanguageContext";

type Expression = "idle" | "happy" | "curious" | "excited";

interface RetroComputerBuddyProps {
  onHighlightCTA?: () => void;
}

interface PostItNote {
  id: string;
  color: string;
  tapeColor: string;
  shortLabel: string;
  title: string;
  body: string;
  left: string;
  top: string;
  rotateClass: string;
}

let sharedVoiceCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

const getNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const length = Math.ceil(ctx.sampleRate * 0.06);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
};

/**
 * Synthesizes a tactile vintage mechanical keyboard switch press (click + bottom-out thock).
 */
const triggerKeyClack = (ctx: AudioContext) => {
  const now = ctx.currentTime;
  const jitter = 0.92 + Math.random() * 0.16;
  const noiseBuffer = getNoiseBuffer(ctx);

  // Layer 1: Tactile switch click
  const clickSource = ctx.createBufferSource();
  clickSource.buffer = noiseBuffer;
  const clickFilter = ctx.createBiquadFilter();
  clickFilter.type = "bandpass";
  clickFilter.frequency.setValueAtTime(2800 * jitter, now);
  clickFilter.Q.setValueAtTime(2.2, now);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.001, now);
  clickGain.gain.linearRampToValueAtTime(0.24, now + 0.0015);
  clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
  clickSource.connect(clickFilter);
  clickFilter.connect(clickGain);
  clickGain.connect(ctx.destination);
  clickSource.start(now);
  clickSource.stop(now + 0.018);

  // Layer 2: Plastic keycap bottom-out thock
  const thockTime = now + 0.011;
  const thockSource = ctx.createBufferSource();
  thockSource.buffer = noiseBuffer;
  const thockFilter = ctx.createBiquadFilter();
  thockFilter.type = "bandpass";
  thockFilter.frequency.setValueAtTime(760 * jitter, thockTime);
  thockFilter.Q.setValueAtTime(1.5, thockTime);
  const thockGain = ctx.createGain();
  thockGain.gain.setValueAtTime(0.001, thockTime);
  thockGain.gain.linearRampToValueAtTime(0.17, thockTime + 0.002);
  thockGain.gain.exponentialRampToValueAtTime(0.001, thockTime + 0.034);
  thockSource.connect(thockFilter);
  thockFilter.connect(thockGain);
  thockGain.connect(ctx.destination);
  thockSource.start(thockTime);
  thockSource.stop(thockTime + 0.04);

  // Damped plastic body knock
  const knockOsc = ctx.createOscillator();
  knockOsc.type = "triangle";
  knockOsc.frequency.setValueAtTime(210 * jitter, thockTime);
  knockOsc.frequency.exponentialRampToValueAtTime(92, thockTime + 0.036);
  const knockGain = ctx.createGain();
  knockGain.gain.setValueAtTime(0.001, thockTime);
  knockGain.gain.linearRampToValueAtTime(0.14, thockTime + 0.002);
  knockGain.gain.exponentialRampToValueAtTime(0.001, thockTime + 0.038);
  knockOsc.connect(knockGain);
  knockGain.connect(ctx.destination);
  knockOsc.start(thockTime);
  knockOsc.stop(thockTime + 0.042);
};

const playKeyPressSound = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedVoiceCtx || sharedVoiceCtx.state === "closed") {
      sharedVoiceCtx = new AudioCtx();
    }
    const ctx = sharedVoiceCtx;
    if (ctx.state === "running") {
      triggerKeyClack(ctx);
    } else {
      void ctx
        .resume()
        .then(() => triggerKeyClack(ctx))
        .catch(() => {});
    }
  } catch {
    // Ignore audio errors when restricted by browser policy
  }
};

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
    closeNote: "Fechar nota",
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
    postIts: [
      {
        id: "leo",
        color: "#ccff00",
        tapeColor: "#b5e000",
        shortLabel: "LEO",
        title: "LEO",
        body: "Leonardo Pecin, também conhecido como Yuro ou só como Leo, é um ser de muitas ideias e tremenda energia. Adora criar histórias e dar uma carinha a elas através do design.",
        left: "4%",
        top: "6%",
        rotateClass: "-rotate-12",
      },
      {
        id: "skills",
        color: "#2dd4bf",
        tapeColor: "#14b8a6",
        shortLabel: "Skills",
        title: "Skills",
        body: "Com mais de 6 anos trabalhando com design, Leo se aventura por diversas áreas: direção de arte, branding, marketing, escrita de narrativas... entre muitos outros.",
        left: "79%",
        top: "8%",
        rotateClass: "rotate-[10deg]",
      },
      {
        id: "plans",
        color: "#ffe866",
        tapeColor: "#e6cf4f",
        shortLabel: "PLANOS",
        title: "Planos para conquistar o mundo:",
        body: "- beber muita água\n- salvar o arquivo várias vezes por minuto\n- revisar espaços duplos nas artes",
        left: "3%",
        top: "45%",
        rotateClass: "rotate-[7deg]",
      },
    ] as readonly PostItNote[],
  },
  en: {
    greeting: "Hello human, can I help you?",
    closeNote: "Close note",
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
    postIts: [
      {
        id: "leo",
        color: "#ccff00",
        tapeColor: "#b5e000",
        shortLabel: "LEO",
        title: "LEO",
        body: "Leonardo Pecin, also known as Yuro or just Leo, is a person full of ideas and tremendous energy. He loves creating stories and giving them a visual identity through design.",
        left: "4%",
        top: "6%",
        rotateClass: "-rotate-12",
      },
      {
        id: "skills",
        color: "#2dd4bf",
        tapeColor: "#14b8a6",
        shortLabel: "Skills",
        title: "Skills",
        body: "With over 6 years working in design, Leo explores a wide range of areas: art direction, branding, marketing, narrative writing... and much more.",
        left: "79%",
        top: "8%",
        rotateClass: "rotate-[10deg]",
      },
      {
        id: "plans",
        color: "#ffe866",
        tapeColor: "#e6cf4f",
        shortLabel: "PLANS",
        title: "Plans to take over the world:",
        body: "- drink plenty of water\n- save the file several times per minute\n- double-check for double spaces in artwork",
        left: "3%",
        top: "45%",
        rotateClass: "rotate-[7deg]",
      },
    ] as readonly PostItNote[],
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
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  const clickIdxRef = useRef(0);
  const activeNote = activeNoteId
    ? copy.postIts.find((note) => note.id === activeNoteId) ?? null
    : null;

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
        if (nonSpaceCount % 2 === 1) {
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

  useEffect(() => {
    if (!activeNoteId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveNoteId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeNoteId]);

  const handleOptionClick = (optionId: QuickOption["id"]) => {
    playKeyPressSound();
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
    <div
      ref={rootRef}
      className="relative w-full max-w-[450px] sm:max-w-[530px] pt-[122px] sm:pt-[128px] flex flex-col items-center"
    >
      {/* Dual-Monitor Desk Setup (Main PC on LEFT, Secondary Monitor on RIGHT) */}
      <div className="relative z-10 w-full px-[6%] flex items-end justify-center gap-1 sm:gap-1.5 -mb-[9.2%]">
        {/* Left: Main Photorealistic Retro CRT Computer */}
        <div className="relative w-[53%] shrink-0 select-none">
          {/* Contact shadow beneath main PC & keyboard */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[1.5%] left-[1%] right-[1%] h-[8%] rounded-full blur-md opacity-80"
            style={{
              background: "radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, transparent 74%)",
            }}
          />

          {/* Undertale-style Speech Bubble (absolutely positioned so wrapping NEVER shifts layout) */}
          <div className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 w-[250px] sm:w-[290px] z-30 pointer-events-none">
            <div
              className="relative w-full bg-[#060908]/95 border-2 border-white px-3.5 py-2.5 text-left shadow-[0_0_0_2px_#060908,0_10px_28px_rgba(0,0,0,0.68)]"
              aria-live="polite"
            >
              <p className="font-mono text-[11.5px] sm:text-[12.5px] text-white leading-snug">
                <span className="text-[#00ff88] mr-1.5 select-none">*</span>
                {displayedText}
                {isTyping && (
                  <span className="inline-block w-[6px] h-[12px] bg-[#ccff00] ml-0.5 align-middle animate-pulse" />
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

          <img
            src={retroPcImg}
            alt={language === "en" ? "Vintage CRT desktop computer" : "Computador CRT retrô"}
            width={577}
            height={613}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="relative z-10 w-full h-auto block drop-shadow-[0_14px_24px_rgba(0,0,0,0.82)]"
          />

          {/* Exact Main CRT Glass Screen Overlay (Face only) */}
          <div
            className="absolute z-10 overflow-hidden rounded-[8px] flex items-center justify-center p-1.5"
            style={{
              left: "18.89%",
              top: "12.56%",
              width: "61.87%",
              height: "45.36%",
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

            {/* Animated CRT Face (clickable) */}
            <button
              type="button"
              onClick={handleFaceClick}
              aria-label={language === "en" ? "Click the computer face" : "Clique no rostinho do computador"}
              className="relative z-10 w-full h-full flex items-center justify-center cursor-pointer focus:outline-none"
            >
              <svg
                viewBox="0 0 160 95"
                className="w-[88%] max-h-[88%] h-auto drop-shadow-[0_0_8px_rgba(0,255,136,0.72)] transition-transform duration-150 active:scale-95"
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
          </div>

          {/* Clickable Post-it Notes pinned on the main monitor bezel */}
          {copy.postIts.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => {
                unlockAudio();
                setActiveNoteId(note.id);
              }}
              aria-label={`${note.shortLabel} — ${note.title}`}
              title={note.title}
              style={{
                left: note.left,
                top: note.top,
                backgroundColor: note.color,
              }}
              className={`absolute z-20 w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] ${note.rotateClass} flex flex-col items-center justify-center shadow-[2px_4px_10px_rgba(0,0,0,0.75)] hover:scale-125 hover:rotate-0 hover:z-30 active:scale-95 transition-transform duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white`}
            >
              {/* Adhesive top strip */}
              <span
                aria-hidden="true"
                className="w-full h-[6px] sm:h-[7px] absolute top-0 left-0"
                style={{ backgroundColor: note.tapeColor }}
              />
              {/* Tiny handwritten-feel lines + label */}
              <span className="font-mono text-[6px] sm:text-[7px] font-black text-[#121611] leading-none tracking-tight mt-1 select-none">
                {note.shortLabel}
              </span>
              <span aria-hidden="true" className="w-[62%] h-[1.5px] bg-[#121611]/35 mt-1 rounded-full" />
              <span aria-hidden="true" className="w-[46%] h-[1.5px] bg-[#121611]/25 mt-[2px] rounded-full" />
              {/* Subtle bottom-right corner fold */}
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 w-0 h-0 border-l-[6px] border-l-transparent border-b-[6px] border-b-black/25"
              />
            </button>
          ))}
        </div>

        {/* Right: Compact Secondary CRT Monitor holding terminal buttons */}
        <div className="relative w-[33%] shrink-0 mb-[0.5%] sm:mb-[1%] select-none">
          {/* Contact shadow beneath secondary monitor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[4%] left-[2%] right-[2%] h-[14%] rounded-full blur-md opacity-85"
            style={{
              background: "radial-gradient(ellipse at center, rgba(0,0,0,0.94) 0%, transparent 72%)",
            }}
          />

          <img
            src={retroSideMonitorImg}
            alt={language === "en" ? "Secondary CRT control monitor" : "Monitor CRT secundário de controle"}
            width={520}
            height={495}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="relative z-10 w-full h-auto block drop-shadow-[0_12px_20px_rgba(0,0,0,0.85)]"
          />

          {/* Secondary CRT Glass Screen Overlay */}
          <div
            className="absolute z-10 overflow-hidden rounded-[5px] flex flex-col items-stretch justify-center px-1.5 py-1.5 sm:px-2 sm:py-2 gap-1 sm:gap-1.5"
            style={{
              left: "14.5%",
              top: "17.5%",
              width: "71.0%",
              height: "57.0%",
              background:
                "radial-gradient(ellipse at center, rgba(0, 255, 136, 0.14) 0%, rgba(2, 10, 6, 0.68) 78%, rgba(1, 5, 3, 0.94) 100%)",
              boxShadow: "inset 0 0 14px rgba(0, 255, 136, 0.24)",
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

            {copy.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleOptionClick(opt.id)}
                className="group relative z-10 w-full text-left font-mono text-[8px] sm:text-[9.5px] font-bold tracking-wider px-1.5 sm:px-2 py-[3px] sm:py-[4px] bg-[#00ff88]/10 border border-[#00ff88]/55 text-[#b8ff8a] hover:bg-[#00ff88] hover:text-black transition-colors cursor-pointer whitespace-nowrap leading-tight"
              >
                <span className="text-[#ccff00] mr-1 group-hover:text-black">▸</span>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Realistic Two-Drawer Dark Walnut Wooden Desk */}
      <div
        className="relative w-full z-0 pointer-events-none select-none max-md:[mask-image:linear-gradient(to_bottom,black_36%,transparent_98%)] max-md:[-webkit-mask-image:linear-gradient(to_bottom,black_36%,transparent_98%)]"
        aria-hidden="true"
      >
        <img
          src={retroWoodenDeskImg}
          alt=""
          width={960}
          height={464}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="w-full h-auto block brightness-[0.84] contrast-[1.06] drop-shadow-[0_20px_38px_rgba(0,0,0,0.92)]"
        />
        {/* Subtle emerald monitor bounce across the top wooden plane */}
        <div
          className="absolute inset-x-[6%] top-[1%] h-[20%] opacity-35 mix-blend-screen"
          style={{
            background:
              "radial-gradient(ellipse 65% 85% at 48% 20%, rgba(0,255,136,0.22) 0%, transparent 72%)",
          }}
        />
      </div>

      {/* Zoomed Post-it Modal (portaled to body so transforms never clip it) */}
      {activeNote &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeNote.title}
            onClick={() => setActiveNoteId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-transparent"
          >
            <div className="relative flex items-center justify-center">
              {/* Soft layered Gaussian-blurred radial shadows behind the post-it */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-24 rounded-full bg-black/80 blur-[72px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 rounded-full bg-black/70 blur-[32px]"
              />

              <div
                onClick={(e) => e.stopPropagation()}
                style={{ backgroundColor: activeNote.color }}
                className="relative z-10 w-full max-w-[340px] min-h-[260px] px-7 pt-10 pb-8 -rotate-[1.5deg] text-[#141913] shadow-[0_28px_80px_rgba(0,0,0,0.85),0_10px_28px_rgba(0,0,0,0.6)] flex flex-col justify-between"
              >
                {/* Top Adhesive Strip */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-7"
                  style={{ backgroundColor: activeNote.tapeColor }}
                />

                {/* Close button */}
                <button
                  type="button"
                  onClick={() => setActiveNoteId(null)}
                  aria-label={copy.closeNote}
                  className="absolute top-1.5 right-1.5 z-10 w-7 h-7 flex items-center justify-center text-[#141913]/80 hover:text-black hover:bg-black/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div>
                  <h3 className="font-boldonse text-lg tracking-wide text-[#10150f] mb-4 leading-snug">
                    {activeNote.title}
                  </h3>
                  <p className="font-mono text-sm sm:text-[15px] leading-relaxed whitespace-pre-line font-semibold text-[#181f17]">
                    {activeNote.body}
                  </p>
                </div>

                <div className="pt-5 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#141913]/55">
                    {activeNote.shortLabel}
                  </span>
                </div>

                {/* Bottom-right realistic dog-ear corner fold */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 w-0 h-0 border-l-[24px] border-l-transparent border-b-[24px] border-b-black/20"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default memo(RetroComputerBuddy);
