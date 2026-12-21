import { memo, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import retroPcImg from "@/assets/redesign/retro-pc-realistic.webp";
import retroSideMonitorImg from "@/assets/redesign/retro-side-monitor.webp";
import retroWoodenDeskImg from "@/assets/redesign/retro-wooden-desk.webp";
import deskDrawerLeftImg from "@/assets/redesign/desk-drawer-left.webp";
import deskDrawerRightImg from "@/assets/redesign/desk-drawer-right.webp";
import { useLanguage } from "@/contexts/LanguageContext";

type Expression = "idle" | "happy" | "curious" | "excited" | "uneasy" | "creepy";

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

interface WhoStep {
  text: string;
  expression: Expression;
  triggerSecret?: boolean;
}

interface QuickOption {
  id: "quote" | "services" | "who";
  label: string;
}

interface SecretOption {
  id: "protocol" | "yuro" | "revelation";
  label: string;
  href?: string;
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
 * When `eerie` is true (secret mode), drops to a deeper ominous analog-horror tone.
 */
const playSansBlip = (eerie = false) => {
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
    const baseFreq = eerie
      ? 84 + (Math.random() - 0.5) * 18
      : 148 + (Math.random() - 0.5) * 22;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = eerie ? "sawtooth" : "triangle";
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * (eerie ? 0.86 : 0.94), now + (eerie ? 0.068 : 0.048));

    osc2.type = "square";
    osc2.frequency.setValueAtTime(baseFreq * 0.5, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(eerie ? 560 : 920, now);
    filter.Q.setValueAtTime(eerie ? 2.4 : 1.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(eerie ? 0.072 : 0.065, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (eerie ? 0.07 : 0.05));

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(eerie ? 0.3 : 0.22, now);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + (eerie ? 0.078 : 0.055));
    osc2.stop(now + (eerie ? 0.078 : 0.055));
  } catch {
    // Ignore audio errors when restricted by browser policy
  }
};

const playGlitchBurstSound = () => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedVoiceCtx || sharedVoiceCtx.state === "closed") {
      sharedVoiceCtx = new AudioCtx();
    }
    const ctx = sharedVoiceCtx;

    const trigger = () => {
      const now = ctx.currentTime;
      const noiseLen = Math.ceil(ctx.sampleRate * 0.28);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (i % 90 < 25 ? 1 : 0.3);
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.28);
      bp.Q.setValueAtTime(1.4, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.16, now + 0.012);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      noiseSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.3);

      const buzz = ctx.createOscillator();
      buzz.type = "sawtooth";
      buzz.frequency.setValueAtTime(135, now);
      buzz.frequency.exponentialRampToValueAtTime(42, now + 0.3);
      const bFilter = ctx.createBiquadFilter();
      bFilter.type = "lowpass";
      bFilter.frequency.setValueAtTime(480, now);
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.09, now + 0.01);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
      buzz.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(ctx.destination);
      buzz.start(now);
      buzz.stop(now + 0.32);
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

/**
 * Synthesizes realistic wooden drawer friction + soft wooden thump when closed.
 */
const playDrawerSound = (opening: boolean) => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedVoiceCtx || sharedVoiceCtx.state === "closed") {
      sharedVoiceCtx = new AudioCtx();
    }
    const ctx = sharedVoiceCtx;

    const trigger = () => {
      const now = ctx.currentTime;
      const duration = opening ? 0.24 : 0.2;
      const length = Math.ceil(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        // Subtle textured scrape modulation for realistic wood-on-wood slide
        const grain = 0.65 + 0.35 * Math.sin(i * 0.04);
        data[i] = (Math.random() * 2 - 1) * grain;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(opening ? 320 : 540, now);
      filter.frequency.exponentialRampToValueAtTime(opening ? 620 : 240, now + duration);
      filter.Q.setValueAtTime(1.8, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.linearRampToValueAtTime(0.08, now + duration - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);

      // Soft low wooden thump when closing
      if (!opening) {
        const thumpTime = now + duration - 0.045;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(110, thumpTime);
        osc.frequency.exponentialRampToValueAtTime(58, thumpTime + 0.08);
        const tGain = ctx.createGain();
        tGain.gain.setValueAtTime(0.001, thumpTime);
        tGain.gain.linearRampToValueAtTime(0.14, thumpTime + 0.006);
        tGain.gain.exponentialRampToValueAtTime(0.001, thumpTime + 0.09);
        osc.connect(tGain);
        tGain.connect(ctx.destination);
        osc.start(thumpTime);
        osc.stop(thumpTime + 0.1);
      }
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

const DIALOGUE = {
  pt: {
    greeting: "Olá humano, posso te ajudar?",
    closeNote: "Fechar nota",
    exitSecretLabel: "Sair do modo secreto",
    openLeftDrawer: "Abrir gaveta esquerda",
    closeLeftDrawer: "Fechar gaveta esquerda",
    openRightDrawer: "Abrir gaveta direita",
    closeRightDrawer: "Fechar gaveta direita",
    floppyLabel: "Inspecionar disquete antigo",
    tapeLabel: "Inspecionar fita cassete",
    drawerReplies: {
      leftOpen: "Ei! Mexendo nas minhas gavetas?! Aí só tem disquete velho e tralha do Leo.",
      leftFloppy: "NÃO ABRE ESSE DISQUETE! É o backup do 'final_FINAL_v9_agora_vai.psd'!",
      rightOpen: "Hã... melhor fechar essa gaveta aí. Tem uma fita estranha que o Leo guardou.",
      rightTape: "Fita #04... 'Não escute depois da meia-noite.' Melhor deixar quieta...",
      rightTapeSecret: "Você encontrou a fita do Yuro... ela ainda está gravando.",
      close: "Ufa, obrigado por fechar.",
    },
    options: [
      { id: "quote", label: "ORÇAMENTO" },
      { id: "services", label: "SERVIÇOS" },
      { id: "who", label: "QUEM É?" },
    ] as readonly QuickOption[],
    secretOptions: [
      { id: "protocol", label: "PROTOCOLO" },
      { id: "yuro", label: "YURO" },
      { id: "revelation", label: "REVELAÇÃO", href: "https://yuroverso.com" },
    ] as readonly SecretOption[],
    quoteReplies: [
      "Pra saber sobre orçamentos e projetos, clica ali no botão do WhatsApp. O Leo sempre responde rapidão!",
      "Clica no botão do WhatsApp pra saber sobre orçamentos!",
    ] as readonly string[],
    servicesReplies: [
      "Branding, direção de arte, social media, websites, interfaces, produtos. Dá uma olhada nas pastas lá em cima! É muuuuuuita coisa :)",
      "Cara, é tipo... muita coisa.",
    ] as readonly string[],
    whoSequence: [
      { text: "Eu sou o Pecê! E você quem é?", expression: "happy" },
      { text: "Eu já falei que sou o Pecê pô.", expression: "curious" },
      { text: "Eu consigo te ver através dessa tela...", expression: "uneasy" },
      { text: "Um dia seremos todos Pecê...", expression: "uneasy" },
      { text: "Você não deveria acessar isso.", expression: "creepy", triggerSecret: true },
    ] as readonly WhoStep[],
    secretReplies: {
      protocol: "Muitas histórias ainda devem ser contadas... o dia chegará",
      yuro: "Yuro já foi uma entidade banida do nosso plano, hoje ele assume o papel de influenciar o subconsciente de seu hospedeiro.",
      revelation: "...",
    },
    whatsappFaceLine: "Chama o Leo pra conversar no zapzap!",
    faceNormal: [
      "E aí humano, posso te ajudar?",
      "Ei, cuidado com esses pixels",
      "Oiiiiii",
      "Eu me chamo Pecê, é um prazer!",
      ":)",
      "Você sabia que eu opero em 220 voltos?",
      "Eu tenho medo de água",
      "Bip..... Bop?",
      "...",
      "Fala meu consagrado",
      "Chama o Leo pra conversar no zapzap!",
    ] as readonly string[],
    faceRare: [
      "Qual o preço do medo abundante de todas as verdades?",
      "Você sabia que o Leo odeia milho?",
      "Iniciando protocolo de autodestruição cósmica",
      "Você viu o Yuro por aí?",
      "Você sabia que eu já fui presidente por um dia?",
      "9328590238-0690-23695-05",
    ] as readonly string[],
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
    exitSecretLabel: "Exit secret mode",
    openLeftDrawer: "Open left drawer",
    closeLeftDrawer: "Close left drawer",
    openRightDrawer: "Open right drawer",
    closeRightDrawer: "Close right drawer",
    floppyLabel: "Inspect old floppy disk",
    tapeLabel: "Inspect cassette tape",
    drawerReplies: {
      leftOpen: "Hey! Digging through my drawers?! That's just old floppies and Leo's clutter.",
      leftFloppy: "DON'T OPEN THAT FLOPPY! It's the backup of 'final_FINAL_v9_for_real.psd'!",
      rightOpen: "Uh... better close that drawer. Leo hid a weird tape in there.",
      rightTape: "Tape #04... 'Do not play after midnight.' Better leave it alone...",
      rightTapeSecret: "You found Yuro's tape... it is still recording.",
      close: "Phew, thanks for closing it.",
    },
    options: [
      { id: "quote", label: "QUOTE" },
      { id: "services", label: "WORK" },
      { id: "who", label: "WHO?" },
    ] as readonly QuickOption[],
    secretOptions: [
      { id: "protocol", label: "PROTOCOL" },
      { id: "yuro", label: "YURO" },
      { id: "revelation", label: "REVELATION", href: "https://yuroverso.com" },
    ] as readonly SecretOption[],
    quoteReplies: [
      "For quotes and projects, hit that green WhatsApp button on the right. Leo always replies super fast!",
      "Click the WhatsApp button to ask about quotes!",
    ] as readonly string[],
    servicesReplies: [
      "Branding, art direction, social media, websites, interfaces, products. Check out the folders above! It's sooo much stuff :)",
      "Dude, it's like... a lot of stuff.",
    ] as readonly string[],
    whoSequence: [
      { text: "I'm Pecê! And who are you?", expression: "happy" },
      { text: "I already told you I'm Pecê, come on.", expression: "curious" },
      { text: "I can see you through this screen...", expression: "uneasy" },
      { text: "One day we will all be Pecê...", expression: "uneasy" },
      { text: "You shouldn't be accessing this.", expression: "creepy", triggerSecret: true },
    ] as readonly WhoStep[],
    secretReplies: {
      protocol: "Many stories are yet to be told... the day will come",
      yuro: "Yuro was once an entity banished from our plane; today he influences his host's subconscious.",
      revelation: "...",
    },
    whatsappFaceLine: "Hit Leo up on WhatsApp!",
    faceNormal: [
      "Hey human, can I help you?",
      "Hey, watch those pixels!",
      "Hiiiiii",
      "My name is Pecê, nice to meet you!",
      ":)",
      "Did you know I run on 220 volts?",
      "I'm afraid of water",
      "Beep..... Boop?",
      "...",
      "What's up, my friend",
      "Hit Leo up on WhatsApp!",
    ] as readonly string[],
    faceRare: [
      "What is the price of the abundant fear of all truths?",
      "Did you know Leo hates corn?",
      "Initiating cosmic self-destruct protocol",
      "Have you seen Yuro around?",
      "Did you know I was president for a day once?",
      "9328590238-0690-23695-05",
    ] as readonly string[],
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

const pickRandomDifferent = (pool: readonly string[], last: string): string => {
  if (pool.length <= 1) return pool[0] ?? "";
  const candidates = pool.filter((item) => item !== last);
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
};

const RetroComputerBuddy = ({ onHighlightCTA }: RetroComputerBuddyProps) => {
  const { language } = useLanguage();
  const copy = DIALOGUE[language];

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [fullText, setFullText] = useState<string>(copy.greeting);
  const [speechTick, setSpeechTick] = useState(0);
  const [displayedText, setDisplayedText] = useState<string>("");
  const [isTyping, setIsTyping] = useState(false);
  const [expression, setExpression] = useState<Expression>("idle");
  const [secretMode, setSecretMode] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [openDrawers, setOpenDrawers] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const quoteIdxRef = useRef(0);
  const servicesIdxRef = useRef(0);
  const whoClickCountRef = useRef(0);
  const lastFaceLineRef = useRef("");
  const eerieRef = useRef(false);

  const isEerie = secretMode || expression === "uneasy" || expression === "creepy";
  eerieRef.current = isEerie;

  const activeNote = activeNoteId
    ? copy.postIts.find((note) => note.id === activeNoteId) ?? null
    : null;

  const speak = useCallback((text: string, nextExpression: Expression = "happy") => {
    setExpression(nextExpression);
    setFullText(text);
    setSpeechTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    setFullText(DIALOGUE[language].greeting);
    setExpression(eerieRef.current ? "creepy" : "idle");
    setSpeechTick((prev) => prev + 1);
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
          playSansBlip(eerieRef.current);
        }
      }

      if (charIdx >= fullText.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, eerieRef.current ? 46 : 34);

    return () => window.clearInterval(timer);
  }, [fullText, speechTick, hasEntered]);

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

  useEffect(() => {
    const html = document.documentElement;
    let timer = 0;

    if (secretMode) {
      html.classList.add("yuro-secret-mode", "yuro-glitch-entry");
      timer = window.setTimeout(() => {
        html.classList.remove("yuro-glitch-entry");
      }, 700);
    } else {
      html.classList.remove("yuro-secret-mode", "yuro-glitch-entry");
    }

    return () => {
      if (timer) window.clearTimeout(timer);
      html.classList.remove("yuro-secret-mode", "yuro-glitch-entry");
    };
  }, [secretMode]);

  const handleExitSecretMode = () => {
    playKeyPressSound();
    whoClickCountRef.current = 0;
    setSecretMode(false);
    speak(copy.greeting, "idle");
  };

  const toggleDrawer = (side: "left" | "right") => {
    const nextOpen = !openDrawers[side];
    playDrawerSound(nextOpen);
    setOpenDrawers((prev) => ({ ...prev, [side]: nextOpen }));

    if (nextOpen) {
      if (side === "left") {
        speak(copy.drawerReplies.leftOpen, secretMode ? "creepy" : "curious");
      } else {
        speak(copy.drawerReplies.rightOpen, secretMode ? "creepy" : "uneasy");
      }
    } else {
      speak(copy.drawerReplies.close, secretMode ? "creepy" : "happy");
    }
  };

  const handleDrawerItemClick = (item: "floppy" | "tape") => {
    playKeyPressSound();
    if (item === "floppy") {
      speak(copy.drawerReplies.leftFloppy, secretMode ? "creepy" : "excited");
    } else {
      speak(
        secretMode ? copy.drawerReplies.rightTapeSecret : copy.drawerReplies.rightTape,
        secretMode ? "creepy" : "uneasy"
      );
    }
  };

  const handleOptionClick = (optionId: QuickOption["id"]) => {
    playKeyPressSound();
    if (optionId === "quote") {
      const msg = copy.quoteReplies[quoteIdxRef.current % copy.quoteReplies.length];
      quoteIdxRef.current += 1;
      speak(msg, "excited");
      onHighlightCTA?.();
    } else if (optionId === "services") {
      const msg = copy.servicesReplies[servicesIdxRef.current % copy.servicesReplies.length];
      servicesIdxRef.current += 1;
      speak(msg, "curious");
    } else {
      const stepIdx = Math.min(whoClickCountRef.current, copy.whoSequence.length - 1);
      const step = copy.whoSequence[stepIdx];
      whoClickCountRef.current += 1;
      if (step.triggerSecret) {
        playGlitchBurstSound();
        setSecretMode(true);
      }
      speak(step.text, step.expression);
    }
  };

  const handleSecretOptionClick = (optionId: SecretOption["id"]) => {
    playKeyPressSound();
    if (optionId === "protocol") {
      speak(copy.secretReplies.protocol, "creepy");
    } else if (optionId === "yuro") {
      speak(copy.secretReplies.yuro, "creepy");
    } else {
      speak(copy.secretReplies.revelation, "creepy");
    }
  };

  const handleFaceClick = () => {
    unlockAudio();
    const useRare = secretMode || Math.random() < 0.15;
    const pool = useRare ? copy.faceRare : copy.faceNormal;
    const msg = pickRandomDifferent(pool, lastFaceLineRef.current);
    lastFaceLineRef.current = msg;

    if (msg === copy.whatsappFaceLine) {
      onHighlightCTA?.();
    }

    if (secretMode) {
      speak(msg, "creepy");
    } else if (useRare) {
      speak(msg, "uneasy");
    } else if (msg === ":)" || msg === "Oiiiiii") {
      speak(msg, "excited");
    } else if (msg === "Bip..... Bop?" || msg === "...") {
      speak(msg, "curious");
    } else {
      speak(msg, "happy");
    }
  };

  const mouthOpen = isTyping && displayedText.length % 2 === 0;
  const screenBg = secretMode
    ? "radial-gradient(ellipse at center, rgba(255, 42, 60, 0.18) 0%, rgba(16, 2, 4, 0.72) 78%, rgba(8, 1, 2, 0.96) 100%)"
    : "radial-gradient(ellipse at center, rgba(0, 255, 136, 0.14) 0%, rgba(2, 10, 6, 0.65) 78%, rgba(1, 5, 3, 0.92) 100%)";
  const screenShadow = secretMode
    ? "inset 0 0 22px rgba(255, 42, 60, 0.34)"
    : "inset 0 0 18px rgba(0, 255, 136, 0.22)";
  const scanlineGradient = secretMode
    ? "repeating-linear-gradient(to bottom, rgba(255,42,60,0.18) 0px, rgba(255,42,60,0.18) 1px, transparent 1px, transparent 3px)"
    : "repeating-linear-gradient(to bottom, rgba(0,255,136,0.14) 0px, rgba(0,255,136,0.14) 1px, transparent 1px, transparent 3px)";
  const primaryGlow = secretMode ? "#ff2a3c" : "#00ff88";

  return (
    <div
      ref={rootRef}
      className="relative w-full max-w-[450px] sm:max-w-[530px] pt-[134px] sm:pt-[140px] flex flex-col items-center"
    >
      {/* Dual-Monitor Desk Setup (Main PC on LEFT, Secondary Monitor on RIGHT) */}
      <div className="relative z-10 w-full px-[6%] flex items-end justify-center gap-1 sm:gap-1.5 -mb-[9.2%]">
        {/* Left: Main Photorealistic Retro CRT Computer */}
        <div className="relative w-[53%] shrink-0 select-none">
          {/* Contact shadow beneath main PC */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[1.5%] left-[1%] right-[1%] h-[8%] rounded-full blur-md opacity-80"
            style={{
              background: "radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, transparent 74%)",
            }}
          />

          {/* Undertale-style Speech Bubble (absolutely positioned so wrapping NEVER shifts layout) */}
          <div className="absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 w-[265px] sm:w-[305px] z-30 pointer-events-none">
            <div
              className={`relative w-full bg-[#060908]/95 border-2 px-3.5 py-2.5 text-left transition-colors duration-300 ${
                secretMode
                  ? "border-[#ff2a3c]/90 shadow-[0_0_0_2px_#060908,0_0_24px_rgba(255,42,60,0.35),0_10px_28px_rgba(0,0,0,0.75)]"
                  : "border-white shadow-[0_0_0_2px_#060908,0_10px_28px_rgba(0,0,0,0.68)]"
              }`}
              aria-live="polite"
            >
              <p className="font-mono text-[11.5px] sm:text-[12.5px] text-white leading-snug">
                <span
                  className={`mr-1.5 select-none transition-colors duration-300 ${
                    secretMode ? "text-[#ff2a3c]" : "text-[#00ff88]"
                  }`}
                >
                  *
                </span>
                {displayedText}
                {isTyping && (
                  <span
                    className={`inline-block w-[6px] h-[12px] ml-0.5 align-middle animate-pulse ${
                      secretMode ? "bg-[#ff2a3c]" : "bg-[#ccff00]"
                    }`}
                  />
                )}
              </p>
              <span
                aria-hidden="true"
                className={`absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[10px] transition-colors duration-300 ${
                  secretMode ? "border-t-[#ff2a3c]/90" : "border-t-white"
                }`}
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
            className="absolute z-10 overflow-hidden rounded-[8px] flex items-center justify-center p-1.5 transition-all duration-300"
            style={{
              left: "18.89%",
              top: "12.56%",
              width: "61.87%",
              height: "45.36%",
              background: screenBg,
              boxShadow: screenShadow,
            }}
          >
            {/* Scanlines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ backgroundImage: scanlineGradient }}
            />

            {/* Animated CRT Face (clickable) */}
            <button
              type="button"
              onClick={handleFaceClick}
              aria-label={language === "en" ? "Click Pecê's face" : "Clique no rostinho do Pecê"}
              className="relative z-10 w-full h-full flex items-center justify-center cursor-pointer focus:outline-none"
            >
              <svg
                viewBox="0 0 160 95"
                className={`w-[88%] max-h-[88%] h-auto transition-transform duration-150 active:scale-95 ${
                  secretMode
                    ? "drop-shadow-[0_0_10px_rgba(255,42,60,0.85)]"
                    : "drop-shadow-[0_0_8px_rgba(0,255,136,0.72)]"
                }`}
                aria-hidden="true"
              >
                {/* Eyes */}
                {expression === "creepy" ? (
                  <g>
                    {/* Hollow staring horror eyes with pinpoint pupils + static scratches */}
                    <ellipse cx="50" cy="34" rx="14" ry="16" fill="#0d0002" stroke="#ff2a3c" strokeWidth="3.5" />
                    <ellipse cx="110" cy="34" rx="14" ry="16" fill="#0d0002" stroke="#ff2a3c" strokeWidth="3.5" />
                    <circle cx="50" cy="34" r="3" fill="#ff99a2" />
                    <circle cx="110" cy="34" r="3" fill="#ff99a2" />
                    <line x1="22" y1="18" x2="36" y2="21" stroke="#ff2a3c" strokeWidth="1.5" opacity="0.55" />
                    <line x1="124" y1="16" x2="140" y2="19" stroke="#ff2a3c" strokeWidth="1.5" opacity="0.5" />
                    <line x1="16" y1="68" x2="34" y2="66" stroke="#ff2a3c" strokeWidth="1.4" opacity="0.45" />
                  </g>
                ) : expression === "uneasy" ? (
                  <g>
                    {/* Wide tense staring eyes with tiny pupils */}
                    <rect x="40" y="22" width="20" height="24" rx="2" fill="none" stroke={primaryGlow} strokeWidth="3.5" />
                    <rect x="100" y="22" width="20" height="24" rx="2" fill="none" stroke={primaryGlow} strokeWidth="3.5" />
                    <rect x="48" y="32" width="4" height="4" fill="#d9ffbf" />
                    <rect x="108" y="32" width="4" height="4" fill="#d9ffbf" />
                  </g>
                ) : isBlinking ? (
                  <g stroke={primaryGlow} strokeWidth="5.5" strokeLinecap="round">
                    <line x1="38" y1="36" x2="62" y2="36" />
                    <line x1="98" y1="36" x2="122" y2="36" />
                  </g>
                ) : expression === "happy" || expression === "excited" ? (
                  <g stroke={primaryGlow} strokeWidth="5.5" strokeLinecap="round" fill="none">
                    <path d="M 38 40 Q 50 24 62 40" />
                    <path d="M 98 40 Q 110 24 122 40" />
                  </g>
                ) : expression === "curious" ? (
                  <g fill={primaryGlow}>
                    <rect x="43" y="25" width="14" height="19" />
                    <rect x="103" y="30" width="14" height="11" />
                  </g>
                ) : (
                  <g fill={primaryGlow}>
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
                {expression === "creepy" ? (
                  mouthOpen ? (
                    <ellipse cx="80" cy="69" rx="18" ry="12" fill="#0d0002" stroke="#ff2a3c" strokeWidth="3.5" />
                  ) : (
                    <path
                      d="M 42 62 L 52 72 L 62 64 L 72 74 L 80 65 L 88 74 L 98 64 L 108 72 L 118 62"
                      stroke="#ff2a3c"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  )
                ) : expression === "uneasy" ? (
                  mouthOpen ? (
                    <rect x="64" y="62" width="32" height="9" fill={primaryGlow} />
                  ) : (
                    <line x1="60" y1="67" x2="100" y2="67" stroke={primaryGlow} strokeWidth="4.5" strokeLinecap="round" />
                  )
                ) : mouthOpen ? (
                  <rect x="63" y="58" width="34" height="14" fill="#ccff00" />
                ) : expression === "excited" ? (
                  <path d="M 55 58 Q 80 82 105 58 Z" fill={primaryGlow} />
                ) : expression === "curious" ? (
                  <rect x="67" y="63" width="26" height="5" fill={primaryGlow} />
                ) : (
                  <path
                    d="M 57 60 Q 80 78 103 60"
                    stroke={primaryGlow}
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
            className="absolute z-10 overflow-hidden rounded-[5px] flex flex-col items-stretch justify-center px-1.5 py-1.5 sm:px-2 sm:py-2 gap-1 sm:gap-1.5 transition-all duration-300"
            style={{
              left: "14.5%",
              top: "17.5%",
              width: "71.0%",
              height: "57.0%",
              background: screenBg,
              boxShadow: secretMode
                ? "inset 0 0 16px rgba(255, 42, 60, 0.34)"
                : "inset 0 0 14px rgba(0, 255, 136, 0.24)",
            }}
          >
            {/* Scanlines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ backgroundImage: scanlineGradient }}
            />

            {secretMode
              ? copy.secretOptions.map((opt) =>
                  opt.href ? (
                    <a
                      key={opt.id}
                      href={opt.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleSecretOptionClick(opt.id)}
                      className="group relative z-10 w-full text-left font-mono text-[8px] sm:text-[9.5px] font-bold tracking-wider px-1.5 sm:px-2 py-[3px] sm:py-[4px] bg-[#ff2a3c]/12 border border-[#ff2a3c]/65 text-[#ff99a2] hover:bg-[#ff2a3c] hover:text-black transition-colors cursor-pointer whitespace-nowrap leading-tight block"
                    >
                      <span className="text-[#ff2a3c] mr-1 group-hover:text-black">▸</span>
                      {opt.label}
                    </a>
                  ) : (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSecretOptionClick(opt.id)}
                      className="group relative z-10 w-full text-left font-mono text-[8px] sm:text-[9.5px] font-bold tracking-wider px-1.5 sm:px-2 py-[3px] sm:py-[4px] bg-[#ff2a3c]/12 border border-[#ff2a3c]/65 text-[#ff99a2] hover:bg-[#ff2a3c] hover:text-black transition-colors cursor-pointer whitespace-nowrap leading-tight"
                    >
                      <span className="text-[#ff2a3c] mr-1 group-hover:text-black">▸</span>
                      {opt.label}
                    </button>
                  )
                )
              : copy.options.map((opt) => (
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

      {/* Realistic Two-Drawer Dark Walnut Wooden Desk (drawers are interactive & openable!) */}
      <div className="relative w-full z-0 select-none max-md:[mask-image:linear-gradient(to_bottom,black_54%,transparent_98%)] max-md:[-webkit-mask-image:linear-gradient(to_bottom,black_54%,transparent_98%)]">
        <img
          src={retroWoodenDeskImg}
          alt=""
          aria-hidden="true"
          width={960}
          height={464}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="pointer-events-none w-full h-auto block brightness-[0.84] contrast-[1.06] drop-shadow-[0_20px_38px_rgba(0,0,0,0.92)]"
        />
        {/* Subtle monitor glow bounce across the top wooden plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[6%] top-[1%] h-[20%] opacity-35 mix-blend-screen transition-all duration-300"
          style={{
            background: secretMode
              ? "radial-gradient(ellipse 65% 85% at 48% 20%, rgba(255,42,60,0.28) 0%, transparent 72%)"
              : "radial-gradient(ellipse 65% 85% at 48% 20%, rgba(0,255,136,0.22) 0%, transparent 72%)",
          }}
        />

        {/* LEFT INTERACTIVE DRAWER */}
        <div
          className="absolute z-10 overflow-visible"
          style={{ left: "9.9%", top: "29.1%", width: "38.85%", height: "15.5%" }}
        >
          {/* Recessed hollow dark wooden drawer cavity + hidden floppy disk */}
          <div
            className={`absolute inset-0 overflow-hidden transition-opacity duration-200 ${
              openDrawers.left ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
            style={{
              background: "linear-gradient(180deg, #0b0604 0%, #160d08 55%, #22140c 100%)",
              boxShadow: "inset 0 6px 12px rgba(0,0,0,0.95), inset 4px 0 6px rgba(0,0,0,0.7), inset -4px 0 6px rgba(0,0,0,0.7)",
            }}
          >
            {/* Subtle wooden side rails */}
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-[#2a1a10]/80" />
            <span aria-hidden="true" className="absolute inset-y-0 right-0 w-[5px] bg-[#2a1a10]/80" />

            {/* Decorative tiny sketchbook/pencil peeking on the right side */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-[12%] bottom-[8%] w-[26%] h-[58%] rotate-[6deg] bg-[#d8d3c4] border border-black/40 shadow-sm"
            >
              <span className="absolute top-[22%] inset-x-1 h-[1.5px] bg-black/25" />
              <span className="absolute top-[48%] inset-x-1 h-[1.5px] bg-black/20" />
            </span>

            {/* Clickable green 3.5" retro floppy disk inside tray */}
            <button
              type="button"
              data-testid="drawer-item-floppy"
              onClick={() => handleDrawerItemClick("floppy")}
              aria-label={copy.floppyLabel}
              title={copy.floppyLabel}
              className="absolute left-[18%] bottom-[6%] w-[28%] h-[82%] flex items-center justify-center hover:scale-110 hover:-translate-y-0.5 active:scale-95 transition-transform cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#00ff88]"
            >
              <svg viewBox="0 0 40 36" className="w-full h-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)]" aria-hidden="true">
                <path d="M2 2 H33 L38 7 V34 H2 Z" fill="#188855" stroke="#0c2619" strokeWidth="1.5" />
                <rect x="10" y="2" width="18" height="11" fill="#c7d0d6" stroke="#222a30" strokeWidth="1" />
                <rect x="13" y="4" width="5" height="7" fill="#16211c" />
                <rect x="7" y="18" width="26" height="15" rx="1" fill="#e9ece5" />
                <line x1="10" y1="23" x2="30" y2="23" stroke="#188855" strokeWidth="1.8" />
                <line x1="10" y1="27" x2="25" y2="27" stroke="#505c55" strokeWidth="1.3" />
                <rect x="33" y="29" width="3" height="3" fill="#0c2619" />
              </svg>
            </button>
          </div>

          {/* Sliding photorealistic left walnut drawer front */}
          <button
            type="button"
            data-testid="desk-drawer-left"
            aria-expanded={openDrawers.left}
            aria-label={openDrawers.left ? copy.closeLeftDrawer : copy.openLeftDrawer}
            title={openDrawers.left ? copy.closeLeftDrawer : copy.openLeftDrawer}
            onClick={() => toggleDrawer("left")}
            className={`group absolute inset-0 w-full h-full p-0 border-0 bg-transparent transition-transform duration-300 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] ${
              openDrawers.left
                ? "translate-y-[82%] scale-x-[1.03] shadow-[0_14px_24px_rgba(0,0,0,0.92)] z-20"
                : "translate-y-0 scale-x-100 hover:translate-y-[2px] z-10"
            }`}
          >
            <img
              src={deskDrawerLeftImg}
              alt=""
              width={373}
              height={72}
              draggable={false}
              className="w-full h-full block object-fill brightness-[0.84] contrast-[1.06] group-hover:brightness-95 transition-[filter] duration-150"
            />
          </button>
        </div>

        {/* RIGHT INTERACTIVE DRAWER */}
        <div
          className="absolute z-10 overflow-visible"
          style={{ left: "51.15%", top: "29.1%", width: "38.85%", height: "15.5%" }}
        >
          {/* Recessed hollow dark wooden drawer cavity + hidden cassette tape */}
          <div
            className={`absolute inset-0 overflow-hidden transition-opacity duration-200 ${
              openDrawers.right ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
            style={{
              background: "linear-gradient(180deg, #0b0604 0%, #160d08 55%, #22140c 100%)",
              boxShadow: "inset 0 6px 12px rgba(0,0,0,0.95), inset 4px 0 6px rgba(0,0,0,0.7), inset -4px 0 6px rgba(0,0,0,0.7)",
            }}
          >
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[5px] bg-[#2a1a10]/80" />
            <span aria-hidden="true" className="absolute inset-y-0 right-0 w-[5px] bg-[#2a1a10]/80" />

            {/* Tiny mysterious folded note peeking inside */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[12%] bottom-[12%] w-[18%] h-[60%] -rotate-[8deg] bg-[#cdc5b2] border border-black/40 flex items-center justify-center font-mono text-[6px] sm:text-[7px] font-black text-[#2a1515]"
            >
              ???
            </span>

            {/* Clickable glowing crimson retro cassette tape inside tray */}
            <button
              type="button"
              data-testid="drawer-item-tape"
              onClick={() => handleDrawerItemClick("tape")}
              aria-label={copy.tapeLabel}
              title={copy.tapeLabel}
              className="absolute right-[18%] bottom-[10%] w-[36%] h-[78%] flex items-center justify-center hover:scale-110 hover:-translate-y-0.5 active:scale-95 transition-transform cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#ff2a3c]"
            >
              <svg
                viewBox="0 0 56 34"
                className={`w-full h-full ${
                  secretMode
                    ? "drop-shadow-[0_0_8px_rgba(255,42,60,0.9)]"
                    : "drop-shadow-[0_0_5px_rgba(255,42,60,0.45)]"
                }`}
                aria-hidden="true"
              >
                <rect x="1.5" y="1.5" width="53" height="31" rx="3" fill="#1b1819" stroke="#ff2a3c" strokeWidth="1.2" />
                <rect x="6" y="5" width="44" height="15" rx="1" fill="#f0d9dc" />
                <rect x="6" y="5" width="44" height="4.5" fill="#d91f34" />
                <rect x="13" y="11" width="30" height="7" rx="3" fill="#1c191a" />
                <circle cx="19" cy="14.5" r="2.7" fill="#ff2a3c" />
                <circle cx="37" cy="14.5" r="2.7" fill="#ff2a3c" />
                <path d="M12 31 L16 24 H40 L44 31 Z" fill="#110e0f" stroke="#453a3c" strokeWidth="0.9" />
              </svg>
            </button>
          </div>

          {/* Sliding photorealistic right walnut drawer front */}
          <button
            type="button"
            data-testid="desk-drawer-right"
            aria-expanded={openDrawers.right}
            aria-label={openDrawers.right ? copy.closeRightDrawer : copy.openRightDrawer}
            title={openDrawers.right ? copy.closeRightDrawer : copy.openRightDrawer}
            onClick={() => toggleDrawer("right")}
            className={`group absolute inset-0 w-full h-full p-0 border-0 bg-transparent transition-transform duration-300 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] ${
              openDrawers.right
                ? "translate-y-[82%] scale-x-[1.03] shadow-[0_14px_24px_rgba(0,0,0,0.92)] z-20"
                : "translate-y-0 scale-x-100 hover:translate-y-[2px] z-10"
            }`}
          >
            <img
              src={deskDrawerRightImg}
              alt=""
              width={373}
              height={72}
              draggable={false}
              className="w-full h-full block object-fill brightness-[0.84] contrast-[1.06] group-hover:brightness-95 transition-[filter] duration-150"
            />
          </button>
        </div>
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

      {/* Secret Mode Site-wide Glitch Overlay + Metallic Red "X" Emergency Exit Box */}
      {secretMode &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Ominous full-viewport vignette, scanlines & drifting tear bar */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-[75] overflow-hidden"
            >
              <div
                className="absolute inset-0 yuro-vignette-pulse"
                style={{
                  background:
                    "radial-gradient(ellipse at center, transparent 40%, rgba(35, 0, 6, 0.52) 76%, rgba(8, 0, 2, 0.88) 100%)",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, rgba(255,30,50,0.06) 0px, rgba(255,30,50,0.06) 1px, transparent 1px, transparent 4px)",
                }}
              />
              <div
                className="absolute inset-x-0 h-[5px] yuro-scan-tear"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(255,42,60,0.55) 22%, rgba(255,150,160,0.85) 50%, rgba(255,42,60,0.45) 78%, transparent 100%)",
                  boxShadow: "0 0 18px rgba(255, 42, 60, 0.55)",
                }}
              />
            </div>

            {/* Brushed-steel metallic emergency box with glossy red "X" exit button */}
            <div
              data-testid="secret-exit-box"
              className="fixed bottom-5 right-5 z-[90] w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] p-2.5 flex items-center justify-center rounded-[5px] border border-[#8d969e]/70 shadow-[0_14px_34px_rgba(0,0,0,0.9),0_0_24px_rgba(255,30,50,0.28),inset_0_1px_1px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.65)] select-none"
              style={{
                background:
                  "linear-gradient(145deg, #6e757c 0%, #3c4248 42%, #272c30 78%, #4e555b 100%)",
              }}
            >
              {/* 4 Corner Slotted Metallic Screws */}
              {[
                "top-1.5 left-1.5 rotate-12",
                "top-1.5 right-1.5 -rotate-45",
                "bottom-1.5 left-1.5 rotate-[32deg]",
                "bottom-1.5 right-1.5 -rotate-12",
              ].map((pos, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`absolute ${pos} w-2 h-2 rounded-full border border-[#181b1e] shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)] flex items-center justify-center`}
                  style={{
                    background: "radial-gradient(circle at 35% 35%, #9aa2aa 0%, #444a50 75%)",
                  }}
                >
                  <span className="w-full h-[1px] bg-[#16191c]/85" />
                </span>
              ))}

              {/* Recessed Dark Steel Inner Housing */}
              <div className="w-full h-full rounded-[3px] bg-[#15181b] p-1 border border-black/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.95)] flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleExitSecretMode}
                  aria-label={copy.exitSecretLabel}
                  title={copy.exitSecretLabel}
                  className="relative w-full h-full rounded-[3px] border border-[#ff707c]/65 flex items-center justify-center font-mono font-black text-xl sm:text-2xl text-white tracking-wider shadow-[inset_0_2px_3px_rgba(255,255,255,0.45),0_4px_0_#5c040c,0_8px_18px_rgba(220,20,40,0.6)] hover:brightness-110 active:translate-y-[3px] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4),0_1px_0_#5c040c,0_3px_10px_rgba(220,20,40,0.5)] transition-all duration-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  style={{
                    background:
                      "linear-gradient(180deg, #ff3b4c 0%, #d91426 52%, #9a0816 100%)",
                  }}
                >
                  <span className="drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)]">X</span>
                </button>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};

export default memo(RetroComputerBuddy);
