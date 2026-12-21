import { Link } from "react-router-dom";

const GEAR_TEETH = [0, 45, 90, 135, 180, 225, 270, 315];
const GEAR_RIVETS = [
  { cx: 50, cy: 27 },
  { cx: 73, cy: 50 },
  { cx: 50, cy: 73 },
  { cx: 27, cy: 50 },
];

const FloatingAdminButton = () => {
  return (
    <Link
      to="/admin"
      data-testid="floating-admin-gear"
      className="fixed bottom-6 left-6 z-50 transition-transform duration-200 ease-out md:hover:scale-110 active:scale-95 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff88] focus-visible:ring-offset-4 focus-visible:ring-offset-transparent rounded-full"
      aria-label="Painel Administrativo"
      title="Painel Administrativo"
    >
      <svg
        viewBox="0 0 100 100"
        className="w-14 h-14 sm:w-[60px] sm:h-[60px] block drop-shadow-[0_10px_18px_rgba(0,0,0,0.68)] transition-transform duration-500 ease-out group-hover:rotate-90"
        aria-hidden="true"
      >
        <defs>
          {/* Brushed steel outer body gradient */}
          <linearGradient id="gearSteelOuter" x1="16%" y1="10%" x2="86%" y2="92%">
            <stop offset="0%" stopColor="#eef3f7" />
            <stop offset="28%" stopColor="#b8c2cc" />
            <stop offset="56%" stopColor="#7d8791" />
            <stop offset="82%" stopColor="#565f68" />
            <stop offset="100%" stopColor="#3c434a" />
          </linearGradient>

          {/* Top sheen specular highlight */}
          <linearGradient id="gearSteelRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#c5ced6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#14181c" stopOpacity="0.85" />
          </linearGradient>

          {/* Recessed inner face gradient (inverted light direction for 3D depth) */}
          <linearGradient id="gearSteelRecess" x1="18%" y1="14%" x2="84%" y2="88%">
            <stop offset="0%" stopColor="#383f47" />
            <stop offset="48%" stopColor="#69737d" />
            <stop offset="100%" stopColor="#9aa5b0" />
          </linearGradient>

          {/* Raised center collar gradient */}
          <linearGradient id="gearHubGrad" x1="18%" y1="14%" x2="84%" y2="86%">
            <stop offset="0%" stopColor="#e6edf2" />
            <stop offset="52%" stopColor="#8c96a0" />
            <stop offset="100%" stopColor="#414952" />
          </linearGradient>

          {/* Deep hollow axle bore */}
          <radialGradient id="gearBoreGrad" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#090c0e" />
            <stop offset="68%" stopColor="#14181c" />
            <stop offset="100%" stopColor="#2f363e" />
          </radialGradient>

          {/* Subtle brushed metal micro-ring */}
          <radialGradient id="gearBrushedSheen" cx="35%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </radialGradient>
        </defs>

        {/* Gear teeth (8 precision machined trapezoidal teeth) */}
        <g stroke="#1b2025" strokeWidth="1.6" strokeLinejoin="round">
          {GEAR_TEETH.map((angle) => (
            <path
              key={angle}
              d="M 41 18 L 44.5 7 L 55.5 7 L 59 18 Z"
              fill="url(#gearSteelOuter)"
              transform={`rotate(${angle} 50 50)`}
            />
          ))}
        </g>

        {/* Outer circular steel body */}
        <circle
          cx="50"
          cy="50"
          r="34"
          fill="url(#gearSteelOuter)"
          stroke="#1b2025"
          strokeWidth="1.8"
        />

        {/* Metallic specular edge ring */}
        <circle
          cx="50"
          cy="50"
          r="31.8"
          fill="none"
          stroke="url(#gearSteelRim)"
          strokeWidth="1.4"
          opacity="0.85"
        />

        {/* Recessed machined inner dish */}
        <circle
          cx="50"
          cy="50"
          r="26.5"
          fill="url(#gearSteelRecess)"
          stroke="#1f252b"
          strokeWidth="1.3"
        />

        {/* Subtle brushed radial sheen */}
        <circle cx="50" cy="50" r="26.5" fill="url(#gearBrushedSheen)" />

        {/* Inner catchlight bottom arc for carved realism */}
        <circle
          cx="50"
          cy="50"
          r="25"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        {/* 4 Micro Rivet Dimples around central hub */}
        {GEAR_RIVETS.map((rivet, idx) => (
          <g key={idx}>
            <circle cx={rivet.cx} cy={rivet.cy} r="2.7" fill="#23292f" />
            <circle cx={rivet.cx - 0.5} cy={rivet.cy - 0.5} r="1.4" fill="#cad3dc" opacity="0.7" />
          </g>
        ))}

        {/* Raised center hub collar */}
        <circle
          cx="50"
          cy="50"
          r="15.5"
          fill="url(#gearHubGrad)"
          stroke="#1a1f24"
          strokeWidth="1.6"
        />
        <circle
          cx="50"
          cy="50"
          r="13.8"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />

        {/* Hollow central axle bore */}
        <circle
          cx="50"
          cy="50"
          r="9"
          fill="url(#gearBoreGrad)"
          stroke="#14181c"
          strokeWidth="1.4"
        />
        {/* Bottom inner bore rim catchlight */}
        <path
          d="M 43 55.5 A 9 9 0 0 0 57 55.5"
          fill="none"
          stroke="#cfd7df"
          strokeOpacity="0.35"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    </Link>
  );
};

export default FloatingAdminButton;
