import { memo, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Send, Volume2, VolumeX } from "lucide-react";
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
    const baseFreq = 148 + (Math.random() - 0.5) * 22; // ~137–159 Hz warm Sans-like register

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
    placeholder: "Fale comigo...",
    sendLabel: "Enviar mensagem",
    muteLabel: "Silenciar voz",
    unmuteLabel: "Ativar voz",
    options: [
      { id: "quote", label: "Quero um orçamento" },
      { id: "services", label: "O que o Leo faz?" },
      { id: "who", label: "Quem é você?" },
    ] as readonly QuickOption[],
    replies: {
      quote: "Opa! Pra orçamento, clica ali no botão verde do WhatsApp. O Leo responde rapidão!",
      services: "Branding, direção de arte, social media e interfaces. Dá uma olhada nas pastas lá em cima!",
      who: "Sou um velho CRT que ganhou consciência. Agora ajudo humanos a falarem com o Leo.",
      hi: "E aí, humano! Tudo pixelado por aí? Me pergunta qualquer coisa sobre o trabalho do Leo.",
      price: "Valores variam com o projeto! Manda uma ideia no WhatsApp ali do lado pra alinhar certinho.",
      time: "Cada projeto tem seu ritmo, mas o Leo sempre combina prazos claros logo na conversa inicial.",
      sans: "eh eh eh... calma lá, humano. Eu só faço o barulhinho, não solto osso nem laser.",
      thanks: "Por nada! Se precisar de design de verdade, o botão verde ali tá te esperando.",
      clicks: [
        "Ei! Isso faz cócegas nos meus pixels.",
        "Beep boop. Ainda funcionando desde 1998!",
        "Cuidado com a estática da tela, humano!",
      ],
      fallbacks: [
        "Hmm, processei isso aqui... acho que o Leo resolve isso no WhatsApp ali do lado!",
        "Boa pergunta! Meu processador de 16 bits sugere mandar essa direto pro Leo.",
        "Anotado no meu disquete! Quer falar direto com o humano responsável? Clica no WhatsApp.",
      ],
    },
  },
  en: {
    greeting: "Hello human, can I help you?",
    placeholder: "Talk to me...",
    sendLabel: "Send message",
    muteLabel: "Mute voice",
    unmuteLabel: "Unmute voice",
    options: [
      { id: "quote", label: "I want a quote" },
      { id: "services", label: "What does Leo do?" },
      { id: "who", label: "Who are you?" },
    ] as readonly QuickOption[],
    replies: {
      quote: "Nice! For quotes, hit that green WhatsApp button on the right. Leo replies super fast!",
      services: "Branding, art direction, social media, and digital interfaces. Check out the folders above!",
      who: "I'm an old CRT that gained consciousness. Now I help humans talk to Leo.",
      hi: "Hey human! Everything feeling crispy and pixelated? Ask me anything about Leo's work.",
      price: "Pricing depends on scope! Send your idea on WhatsApp over there to get a clear estimate.",
      time: "Every project moves at its own pace, and Leo always sets clear timelines right from the start.",
      sans: "heh heh heh... relax, human. I only make the voice blips, no bones or blasters here.",
      thanks: "Anytime! Whenever you're ready for sharp design, the green button is waiting for you.",
      clicks: [
        "Hey! That tickles my phosphor pixels.",
        "Beep boop. Still running smoothly since 1998!",
        "Careful with the CRT static, human!",
      ],
      fallbacks: [
        "Hmm, processed that... I think Leo can handle it on WhatsApp right over there!",
        "Good one! My 16-bit brain suggests sending that straight to Leo.",
        "Saved to my floppy disk! Want to reach the actual human? Click WhatsApp.",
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
  const [inputValue, setInputValue] = useState("");
  const [wobble, setWobble] = useState(false);

  const fallbackIdxRef = useRef(0);
  const clickIdxRef = useRef(0);
  const mutedRef = useRef(muted);
  const wobbleTimerRef = useRef<number | null>(null);
  mutedRef.current = muted;

  const speak = useCallback((text: string, nextExpression: Expression = "happy") => {
    setExpression(nextExpression);
    setFullText(text);
  }, []);

  // Reset greeting when language changes
  useEffect(() => {
    setFullText(DIALOGUE[language].greeting);
    setExpression("idle");
  }, [language]);

  // Start initial greeting when Contact enters viewport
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

  // Typewriter effect + Sans-style blips
  useEffect(() => {
    if (!hasEntered) return;

    let charIdx = 0;
    let nonSpaceCount = 0;
    setDisplayedText("");
    setIsTyping(true);

    const timer = window.setInterval(() => {
      charIdx += 1;
      const nextSlice = fullText.slice(0, charIdx);
      setDisplayedText(nextSlice);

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

  // Natural eye blinking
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
    return () => {
      if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
    };
  }, []);

  const triggerWobble = () => {
    setWobble(true);
    if (wobbleTimerRef.current) window.clearTimeout(wobbleTimerRef.current);
    wobbleTimerRef.current = window.setTimeout(() => setWobble(false), 320);
  };

  const handleOptionClick = (optionId: QuickOption["id"]) => {
    unlockAudio();
    triggerWobble();
    if (optionId === "quote") {
      speak(copy.replies.quote, "excited");
      onHighlightCTA?.();
    } else if (optionId === "services") {
      speak(copy.replies.services, "curious");
    } else {
      speak(copy.replies.who, "happy");
    }
  };

  const handleMonitorClick = () => {
    unlockAudio();
    triggerWobble();
    const list = copy.replies.clicks;
    const msg = list[clickIdxRef.current % list.length];
    clickIdxRef.current += 1;
    speak(msg, "excited");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    unlockAudio();
    triggerWobble();
    setInputValue("");

    const lower = trimmed.toLowerCase();
    if (/(sans|undertale|megalovania|papyrus|osso|bone)/.test(lower)) {
      speak(copy.replies.sans, "excited");
    } else if (/(oi|olá|ola|opa|eai|e aí|hello|hey|hi)/.test(lower)) {
      speak(copy.replies.hi, "happy");
    } else if (/(orçamento|orcamento|preço|preco|valor|quanto|custa|quote|price|cost|budget)/.test(lower)) {
      speak(copy.replies.price, "excited");
      onHighlightCTA?.();
    } else if (/(prazo|tempo|demora|entrega|deadline|time|long)/.test(lower)) {
      speak(copy.replies.time, "curious");
    } else if (/(design|brand|logo|site|social|arte|trabalho|serviço|servico|work|service)/.test(lower)) {
      speak(copy.replies.services, "curious");
    } else if (/(obrigad|valeu|thanks|thank you|ty)/.test(lower)) {
      speak(copy.replies.thanks, "happy");
    } else if (/(quem|você|voce|nome|who|name)/.test(lower)) {
      speak(copy.replies.who, "happy");
    } else {
      const fallbacks = copy.replies.fallbacks;
      const msg = fallbacks[fallbackIdxRef.current % fallbacks.length];
      fallbackIdxRef.current += 1;
      speak(msg, "curious");
      onHighlightCTA?.();
    }
  };

  const mouthOpen = isTyping && displayedText.length % 2 === 0;

  return (
    <div ref={rootRef} className="w-full max-w-[300px] sm:max-w-[320px] flex flex-col items-center">
      {/* Undertale-style Speech Bubble */}
      <div className="relative w-full mb-3.5 min-h-[68px] flex items-end justify-center">
        <div
          className="relative w-full bg-[#060908] border-2 border-white px-3.5 py-2.5 text-left shadow-[0_0_0_2px_#060908,0_10px_28px_rgba(0,0,0,0.55)]"
          aria-live="polite"
        >
          <p className="font-mono text-[12px] sm:text-[13px] text-white leading-relaxed min-h-[2.6em]">
            <span className="text-[#00ff88] mr-1.5 select-none">*</span>
            {displayedText}
            {isTyping && (
              <span className="inline-block w-[7px] h-[13px] bg-[#ccff00] ml-0.5 align-middle animate-pulse" />
            )}
          </p>
          {/* Downward retro tail */}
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

      {/* Retro CRT Computer Monitor */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleMonitorClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleMonitorClick();
          }
        }}
        aria-label={language === "en" ? "Interactive retro computer" : "Computador retrô interativo"}
        className={`relative w-[245px] sm:w-[270px] cursor-pointer select-none transition-transform duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] ${
          wobble ? "scale-[0.97] -rotate-1" : "hover:scale-[1.02]"
        }`}
      >
        {/* Tiny Post-it stickers inspired by reference */}
        <div
          aria-hidden="true"
          className="absolute -left-3.5 top-5 w-7 h-7 bg-[#ccff00] border border-black/30 shadow-md -rotate-12 z-20 flex items-center justify-center"
        >
          <span className="w-3.5 h-[2px] bg-black/50 block -rotate-3" />
        </div>
        <div
          aria-hidden="true"
          className="absolute -right-3 bottom-12 w-6 h-6 bg-[#00ff88] border border-black/30 shadow-md rotate-[11deg] z-20 flex items-center justify-center"
        >
          <span className="text-[9px] font-mono font-bold text-black leading-none">:)</span>
        </div>

        {/* Outer Monitor Casing */}
        <div className="relative bg-gradient-to-b from-[#234436] via-[#172e24] to-[#11221b] border-2 border-[#3f7a60] p-3 pb-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.65),inset_0_2px_0_rgba(255,255,255,0.12)]">
          {/* Corner screws */}
          <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#0a1410] border border-[#3f7a60]/60" />
          <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#0a1410] border border-[#3f7a60]/60" />
          <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#0a1410] border border-[#3f7a60]/60" />
          <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#0a1410] border border-[#3f7a60]/60" />

          {/* Recessed Dark CRT Screen */}
          <div className="relative w-full aspect-[4/3] bg-[#040a07] border-2 border-[#0b1712] shadow-[inset_0_0_22px_rgba(0,255,136,0.14)] overflow-hidden flex items-center justify-center">
            {/* Scanlines overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to bottom, rgba(0,255,136,0.12) 0px, rgba(0,255,136,0.12) 1px, transparent 1px, transparent 4px)",
              }}
            />

            {/* Animated Vector Face */}
            <svg
              viewBox="0 0 160 110"
              className="w-[82%] h-auto relative z-10 drop-shadow-[0_0_8px_rgba(0,255,136,0.55)]"
              aria-hidden="true"
            >
              {/* Eyes */}
              {isBlinking ? (
                <g stroke="#00ff88" strokeWidth="5" strokeLinecap="round">
                  <line x1="40" y1="44" x2="62" y2="44" />
                  <line x1="98" y1="44" x2="120" y2="44" />
                </g>
              ) : expression === "happy" || expression === "excited" ? (
                <g stroke="#00ff88" strokeWidth="5" strokeLinecap="round" fill="none">
                  <path d="M 40 48 Q 51 34 62 48" />
                  <path d="M 98 48 Q 109 34 120 48" />
                </g>
              ) : expression === "curious" ? (
                <g fill="#00ff88">
                  <rect x="44" y="34" width="14" height="18" />
                  <rect x="102" y="39" width="14" height="11" />
                </g>
              ) : (
                <g fill="#00ff88">
                  <rect x="44" y="34" width="14" height="18" />
                  <rect x="102" y="34" width="14" height="18" />
                  <rect x="48" y="37" width="4" height="4" fill="#b8ff8a" />
                  <rect x="106" y="37" width="4" height="4" fill="#b8ff8a" />
                </g>
              )}

              {/* Cheeks on excited */}
              {expression === "excited" && (
                <g fill="#ccff00" opacity="0.55">
                  <rect x="28" y="54" width="12" height="5" />
                  <rect x="120" y="54" width="12" height="5" />
                </g>
              )}

              {/* Mouth (synced with typewriter speech) */}
              {mouthOpen ? (
                <rect x="64" y="68" width="32" height="14" fill="#ccff00" />
              ) : expression === "excited" ? (
                <path d="M 56 68 Q 80 90 104 68 Z" fill="#00ff88" />
              ) : expression === "curious" ? (
                <rect x="68" y="72" width="24" height="5" fill="#00ff88" />
              ) : (
                <path
                  d="M 58 70 Q 80 86 102 70"
                  stroke="#00ff88"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </svg>
          </div>

          {/* Monitor bottom control bar */}
          <div className="mt-2.5 flex items-center justify-between px-1">
            {/* Vent slots */}
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="w-[3px] h-2.5 bg-[#0a1410] border-r border-[#3f7a60]/30" />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {/* Mute / Unmute sound toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  unlockAudio();
                  setMuted((prev) => !prev);
                }}
                aria-label={muted ? copy.unmuteLabel : copy.muteLabel}
                title={muted ? copy.unmuteLabel : copy.muteLabel}
                className="w-6 h-5 bg-[#0d1914] border border-[#3f7a60]/60 flex items-center justify-center text-[#00ff88] hover:border-[#ccff00] hover:text-[#ccff00] transition-colors"
              >
                {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              </button>
              {/* Power LED */}
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#00ff88] shadow-[0_0_8px_#00ff88] animate-pulse"
              />
            </div>
          </div>
        </div>

        {/* Classic CRT Pedestal Stand */}
        <div className="mx-auto w-[36%] h-2.5 bg-[#10211a] border-x border-[#3f7a60]/50" aria-hidden="true" />
        <div className="mx-auto w-[62%] h-3 bg-gradient-to-b from-[#1a3429] to-[#0f1f18] border border-[#3f7a60]/60 shadow-[0_6px_14px_rgba(0,0,0,0.6)]" aria-hidden="true" />
      </div>

      {/* Quick RPG Dialogue Options */}
      <div className="mt-4 w-full flex flex-wrap justify-center gap-1.5">
        {copy.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleOptionClick(opt.id)}
            className="font-mono text-[10px] sm:text-[11px] px-2.5 py-1 bg-[#0a0f0d] border border-white/25 text-white/90 hover:border-[#ccff00] hover:text-[#ccff00] transition-colors"
          >
            <span className="text-[#00ff88] mr-1">▸</span>
            {opt.label}
          </button>
        ))}
      </div>

      {/* Mini Chat Input */}
      <form onSubmit={handleSubmit} className="mt-2.5 w-full flex items-stretch gap-1.5">
        <div className="relative flex-1">
          <span
            aria-hidden="true"
            className="font-mono text-xs text-[#00ff88] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            &gt;
          </span>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={copy.placeholder}
            maxLength={80}
            className="w-full h-8 pl-6 pr-2 bg-[#060908] border border-white/25 focus:border-[#00ff88] focus:outline-none font-mono text-[11px] sm:text-xs text-white placeholder:text-white/40 transition-colors"
          />
        </div>
        <button
          type="submit"
          aria-label={copy.sendLabel}
          className="h-8 px-2.5 bg-[#00a166] hover:bg-[#00c17a] text-white border border-[#00ff88]/50 flex items-center justify-center transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};

export default memo(RetroComputerBuddy);
