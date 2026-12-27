import { ImageResponse } from "next/og";

/** PNG app icons generated at request time (PWA manifest + Capacitor splash source). */
export async function GET(_req: Request, ctx: RouteContext<"/icons/[size]">) {
  const { size } = await ctx.params;
  const px = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0c6b5c" }}>
        <svg width={px * 0.6} height={px * 0.6} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 4l9 6.5M5 9.5V20h14V9.5M10 20v-5h4v5" />
        </svg>
      </div>
    ),
    { width: px, height: px, headers: { "cache-control": "public, max-age=86400, immutable" } },
  );
}
