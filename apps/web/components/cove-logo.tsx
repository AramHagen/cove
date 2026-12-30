import { useId } from 'react';
import { cn } from '@/lib/utils';

// The mark's shapes, drawn on a 400-unit grid: a speech bubble with a cove
// inside it, a hill on the right and one wave across the water.
const BAY =
  'M64 240 C56 200 62 150 92 112 C128 68 180 54 222 57 C282 61 322 98 336 160 C318 156 296 156 280 164 C262 173 252 192 238 205 C228 214 214 216 206 224 C240 228 290 232 326 246 C290 250 252 250 220 246 C185 241 150 230 118 228 C98 228 80 233 64 240 Z';
const WAVE =
  'M72 266 C88 253 110 247 136 250 C166 254 196 266 226 272 C252 277 278 273 300 265 C280 281 250 288 220 286 C188 284 158 272 130 267 C106 263 89 266 76 273 Z';
const TAIL = 'M56 292 L24 386 C60 370 96 354 126 340 Z';

/**
 * The Cove mark: a speech bubble holding a sheltered bay. It takes the text
 * color, so `text-accent` gives it the accent in every theme. Decorative:
 * the "Cove" wordmark or a label next to it names it.
 */
export function CoveLogo({ className }: Readonly<{ className?: string }>) {
  // Each mark on the page needs its own mask id.
  const mask = useId();

  return (
    <svg
      viewBox="8 12 384 384"
      aria-hidden
      focusable={false}
      className={cn('shrink-0', className)}
    >
      {/* Mask values, not colors: white shows the mark, black cuts it out. */}
      <mask id={mask}>
        <rect x="0" y="0" width="400" height="400" fill="#fff" />
        <path d={BAY} fill="#000" />
        <path d={WAVE} fill="#000" />
      </mask>
      <g fill="currentColor" mask={`url(#${mask})`}>
        <ellipse cx="200" cy="186" rx="192" ry="166" />
        <path d={TAIL} />
      </g>
    </svg>
  );
}
