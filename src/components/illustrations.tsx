/**
 * Small, warm spot illustrations for empty states (Duolingo pattern).
 * Flat shapes in brand colours only; decorative, so always aria-hidden.
 */
export type ArtKind = "search" | "reviews" | "compare" | "saved" | "posts" | "club";

const C = {
  teal: "#14a38a",
  tealSoft: "#d5f4ec",
  tealDeep: "#0c6b5c",
  amber: "#f8b84e",
  amberSoft: "#fdebc8",
  rose: "#f9a8c4",
  roseSoft: "#fde4ee",
  ink: "#1d2433",
  paper: "#ffffff",
  line: "#e4e7ee",
};

export function SpotArt({ kind, className = "size-28" }: { kind: ArtKind; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <circle cx="60" cy="62" r="50" fill={C.tealSoft} />
      {kind === "search" && (
        <g>
          <rect x="26" y="34" width="54" height="42" rx="8" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <path d="M34 62 46 50l10 9 8-6 10 9" fill="none" stroke={C.teal} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="66" cy="45" r="4" fill={C.amber} />
          <circle cx="74" cy="72" r="15" fill={C.paper} stroke={C.tealDeep} strokeWidth="5" />
          <path d="m85 83 11 11" stroke={C.tealDeep} strokeWidth="6" strokeLinecap="round" />
          <circle cx="70" cy="68" r="4" fill={C.tealSoft} />
        </g>
      )}
      {kind === "reviews" && (
        <g>
          <rect x="22" y="30" width="58" height="38" rx="12" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <path d="M34 68v12l12-12" fill={C.paper} stroke={C.line} strokeWidth="2" strokeLinejoin="round" />
          <path d="M34 45h34M34 54h22" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
          <rect x="52" y="58" width="48" height="32" rx="10" fill={C.teal} />
          <path d="m66 74 3.4 3.4L80 67" fill="none" stroke={C.paper} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M86 90v10l-10-10" fill={C.teal} />
          <path d="m88 30 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill={C.amber} />
        </g>
      )}
      {kind === "compare" && (
        <g>
          <rect x="20" y="36" width="36" height="50" rx="8" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <rect x="64" y="36" width="36" height="50" rx="8" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <path d="M28 50h20M72 50h20" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
          <rect x="28" y="60" width="20" height="6" rx="3" fill={C.teal} />
          <rect x="72" y="60" width="13" height="6" rx="3" fill={C.amber} />
          <rect x="28" y="72" width="12" height="6" rx="3" fill={C.amber} />
          <rect x="72" y="72" width="20" height="6" rx="3" fill={C.teal} />
          <circle cx="60" cy="28" r="10" fill={C.tealDeep} />
          <path d="M55 28h10M60 23v10" stroke={C.paper} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === "saved" && (
        <g>
          <rect x="28" y="30" width="64" height="58" rx="10" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <rect x="28" y="30" width="64" height="22" rx="10" fill={C.amberSoft} />
          <path d="M38 64h30M38 74h20" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
          <path d="M84 96s-14-8.8-14-20a8 8 0 0 1 14-5.2A8 8 0 0 1 98 76c0 11.2-14 20-14 20Z" fill={C.rose} />
        </g>
      )}
      {kind === "posts" && (
        <g>
          <rect x="24" y="28" width="62" height="70" rx="10" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <circle cx="40" cy="44" r="7" fill={C.amber} />
          <path d="M52 41h24M52 49h16M34 64h42M34 74h30" stroke={C.line} strokeWidth="4" strokeLinecap="round" />
          <path d="m78 84 16-30 6 3-16 30-8 4z" fill={C.teal} />
          <path d="m94 54 3-6 6 3-3 6z" fill={C.tealDeep} />
        </g>
      )}
      {kind === "club" && (
        <g>
          <circle cx="42" cy="52" r="11" fill={C.amber} />
          <circle cx="78" cy="52" r="11" fill={C.rose} />
          <circle cx="60" cy="44" r="12" fill={C.teal} />
          <path d="M24 92a18 18 0 0 1 36 0z" fill={C.amberSoft} />
          <path d="M60 92a18 18 0 0 1 36 0z" fill={C.roseSoft} />
          <path d="M40 92a20 20 0 0 1 40 0z" fill={C.tealDeep} />
        </g>
      )}
    </svg>
  );
}
