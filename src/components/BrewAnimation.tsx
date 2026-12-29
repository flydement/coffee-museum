import { memo, useId } from 'react'
import type { BrewStep, CoffeeExhibit } from '../types/coffee'

interface BrewAnimationProps {
  coffee: CoffeeExhibit
  step: BrewStep
  prevVisualLevel?: number
  isRunning: boolean
  stepProgress: number // 0..1 within current step
}

function SteamCurls({ show, y = 62 }: { show?: boolean; y?: number }) {
  if (!show) return null
  return (
    <g opacity="0.72">
      <path
        className="svg-steam"
        d={`M136 ${y} C132 ${y - 16}, 144 ${y - 24}, 139 ${y - 38}`}
        stroke="#C28C4D"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        className="svg-steam-2"
        d={`M160 ${y + 4} C156 ${y - 14}, 168 ${y - 24}, 163 ${y - 40}`}
        stroke="#AE763A"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        className="svg-steam-3"
        d={`M184 ${y} C180 ${y - 14}, 190 ${y - 22}, 186 ${y - 35}`}
        stroke="#C28C4D"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
}

export const BrewAnimation = memo(function BrewAnimation({
  coffee,
  step,
  prevVisualLevel,
  isRunning,
  stepProgress,
}: BrewAnimationProps) {
  const uid = useId().replace(/:/g, '')
  const clipId = (name: string) => `${uid}-${name}`
  const activePour = Boolean(step.isPouring && (isRunning || stepProgress > 0))
  const startFill = typeof prevVisualLevel === 'number' ? prevVisualLevel : step.visualLevel
  const interpolated =
    step.durationSec > 0
      ? startFill + (step.visualLevel - startFill) * stepProgress
      : step.visualLevel
  const fillPercent = Math.min(98, Math.max(6, interpolated))
  const { liquid, crema, accent } = coffee.palette

  // 1. V60 Pour-over glass server + dripper + gooseneck spout
  if (coffee.method === 'v60') {
    const serverLiquidHeight = Math.round((fillPercent / 100) * 72)
    const serverLiquidY = 236 - serverLiquidHeight

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="手冲实时动态演示">
        <defs>
          <clipPath id={clipId('v60-server-clip')}>
            <path d="M114 156 H206 L222 224 C224 233 216 240 206 240 H114 C104 240 96 233 98 224 Z" />
          </clipPath>
        </defs>

        <rect x="78" y="242" width="164" height="12" rx="6" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        <g transform={activePour ? 'translate(-6, 4) rotate(-6 240 50)' : 'translate(0, 0)'} style={{ transition: 'transform 0.5s ease' }}>
          <path
            d="M276 58 C242 58, 224 34, 198 44 C184 49, 174 60, 166 64"
            stroke="#9E5E32"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M276 58 C242 58, 224 34, 198 44 C184 49, 174 60, 166 64"
            stroke="#D9A36B"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="282" cy="64" rx="20" ry="26" fill="#B56E3B" stroke="#5A341C" strokeWidth="2" />
        </g>

        {activePour && (
          <path
            className="svg-pour-stream"
            d="M164 66 Q160 92 160 118"
            stroke="#D6E6EE"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        )}

        <path
          d="M114 156 H206 L222 224 C224 233 216 240 206 240 H114 C104 240 96 233 98 224 Z"
          fill="rgba(255,255,255,0.68)"
          stroke="#463125"
          strokeWidth="2.4"
        />
        <path
          d="M210 174 H228 C236 174 242 181 242 190 V206 C242 215 235 221 225 221 H218"
          stroke="#6E4E34"
          strokeWidth="5.5"
          strokeLinecap="round"
          fill="none"
        />

        <g clipPath={`url(#${clipId('v60-server-clip')})`}>
          <rect
            x="92"
            y={serverLiquidY}
            width="136"
            height={serverLiquidHeight + 12}
            fill={liquid}
            style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
          />
          <ellipse
            cx="160"
            cy={serverLiquidY}
            rx="56"
            ry="6"
            fill={crema}
            opacity="0.75"
            style={{ transition: 'cy 0.4s linear' }}
          />
          {step.hasIce && (
            <g opacity="0.76">
              <rect x="118" y="204" width="24" height="24" rx="4" transform="rotate(-10 130 216)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
              <rect x="149" y="208" width="26" height="26" rx="4" transform="rotate(12 162 221)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
              <rect x="178" y="202" width="22" height="22" rx="4" transform="rotate(-8 189 213)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
            </g>
          )}
        </g>

        {(activePour || step.phase === 'bloom' || step.phase === 'finish') && (
          <circle className="svg-drip" cx="160" cy="156" r="3.6" fill={liquid} />
        )}

        <rect x="116" y="148" width="88" height="8" rx="4" fill="#C28C4D" stroke="#463125" strokeWidth="1.6" />
        <polygon points="104,88 216,88 175,148 145,148" fill="#F8EFE0" stroke="#463125" strokeWidth="2.2" />
        <polygon points="122,115 198,115 174,147 146,147" fill="#5A331E" />

        {step.isBlooming && (
          <g>
            <circle className="svg-bloom-bubble" cx="148" cy="113" r="6" fill={crema} />
            <circle className="svg-bloom-bubble" cx="161" cy="110" r="8" fill={crema} />
            <circle className="svg-bloom-bubble" cx="174" cy="113" r="5.5" fill={crema} />
          </g>
        )}

        <SteamCurls show={step.hasSteam} y={78} />
      </svg>
    )
  }

  // 1b. Chemex Hourglass Glass Brewer (MoMA Design Classic with Wood Collar & Leather Tie)
  if (coffee.method === 'chemex') {
    const lowerFillH = Math.round((fillPercent / 100) * 76)
    const lowerFillY = 238 - lowerFillH

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="Chemex 沙漏手冲实时动态演示">
        <defs>
          <clipPath id={clipId('chemex-lower-clip')}>
            <path d="M138 148 H182 L218 228 C221 235 215 240 207 240 H113 C105 240 99 235 102 228 Z" />
          </clipPath>
        </defs>

        <rect x="78" y="242" width="164" height="10" rx="5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        {/* Gooseneck kettle spout */}
        <g transform={activePour ? 'translate(-6, 4) rotate(-6 240 44)' : 'translate(0, 0)'} style={{ transition: 'transform 0.5s ease' }}>
          <path d="M276 52 C242 52, 224 28, 198 38 C184 43, 174 54, 166 58" stroke="#9E5E32" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M276 52 C242 52, 224 28, 198 38 C184 43, 174 54, 166 58" stroke="#D9A36B" strokeWidth="3" strokeLinecap="round" fill="none" />
          <ellipse cx="282" cy="58" rx="19" ry="24" fill="#B56E3B" stroke="#5A341C" strokeWidth="2" />
        </g>

        {activePour && (
          <path className="svg-pour-stream" d="M164 60 Q160 82 160 106" stroke="#D6E6EE" strokeWidth="4" strokeLinecap="round" fill="none" />
        )}

        {/* Thick Square Chemex Paper Filter protruding top */}
        <polygon points="104,78 216,78 176,144 144,144" fill="#FAF4E8" stroke="#8A6D53" strokeWidth="1.8" />
        <polygon points="122,106 198,106 176,143 144,143" fill="#5E351F" />
        {step.isBlooming && (
          <g>
            <circle className="svg-bloom-bubble" cx="148" cy="104" r="5.5" fill={crema} />
            <circle className="svg-bloom-bubble" cx="161" cy="100" r="7.5" fill={crema} />
            <circle className="svg-bloom-bubble" cx="174" cy="104" r="5" fill={crema} />
          </g>
        )}

        {/* Hourglass Borosilicate Carafe */}
        <path
          d="M112 88 H208 L182 148 L218 228 C221 235 215 240 207 240 H113 C105 240 99 235 102 228 L138 148 Z"
          fill="rgba(255,255,255,0.58)"
          stroke="#463125"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Brewed coffee inside lower flask */}
        <g clipPath={`url(#${clipId('chemex-lower-clip')})`}>
          <rect
            x="96"
            y={lowerFillY}
            width="128"
            height={lowerFillH + 10}
            fill={liquid}
            style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
          />
          <ellipse cx="160" cy={lowerFillY} rx="52" ry="5.5" fill={crema} opacity="0.72" style={{ transition: 'cy 0.4s linear' }} />
        </g>

        {(activePour || step.phase === 'bloom' || step.phase === 'finish') && (
          <circle className="svg-drip" cx="160" cy="154" r="3.6" fill={liquid} />
        )}

        {/* Iconic Polished Wood Collar & Rawhide Leather Tie + Wooden Bead */}
        <path d="M132 134 H188 L184 166 H136 Z" fill="#AE733D" stroke="#463125" strokeWidth="2" strokeLinejoin="round" />
        <line x1="134" y1="150" x2="186" y2="150" stroke="#5A331C" strokeWidth="3.5" />
        <circle cx="160" cy="150" r="6" fill="#E3B376" stroke="#463125" strokeWidth="1.6" />

        <SteamCurls show={step.hasSteam} y={70} />
      </svg>
    )
  }

  // 2. French Press (glass beaker + stainless frame + pressing mesh plunger)
  if (coffee.method === 'frenchpress') {
    const liquidH = Math.round((fillPercent / 100) * 116)
    const liquidY = 232 - liquidH
    const isPlunging = step.phase === 'extract' || step.phase === 'finish'
    const plungerY = isPlunging ? 116 + Math.round(stepProgress * 56) : 108

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="法压壶全浸泡动态演示">
        <defs>
          <clipPath id={clipId('fp-beaker-clip')}>
            <rect x="112" y="96" width="96" height="138" rx="8" />
          </clipPath>
        </defs>

        <rect x="86" y="240" width="148" height="10" rx="5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        {activePour && step.phase === 'pour' && (
          <line
            className="svg-pour-stream"
            x1="160"
            y1="30"
            x2="160"
            y2={Math.max(106, liquidY)}
            stroke="#D6E6EE"
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}

        {/* Glass Beaker */}
        <rect
          x="112"
          y="96"
          width="96"
          height="138"
          rx="8"
          fill="rgba(255,255,255,0.68)"
          stroke="#3E2A20"
          strokeWidth="2.4"
        />

        {/* Handle */}
        <path
          d="M208 114 H228 C236 114 242 120 242 128 V196 C242 204 236 210 228 210 H208"
          stroke="#2E1F17"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Liquid & immersed grounds */}
        <g clipPath={`url(#${clipId('fp-beaker-clip')})`}>
          <rect
            x="108"
            y={liquidY}
            width="104"
            height={liquidH + 10}
            fill={liquid}
            style={{ transition: 'y 0.45s linear, height 0.45s linear' }}
          />
          {fillPercent > 30 && (
            <rect
              x="108"
              y={liquidY}
              width="104"
              height="12"
              fill={crema}
              opacity={step.phase === 'extract' ? 0.35 : 0.8}
              style={{ transition: 'y 0.45s linear, opacity 0.4s ease' }}
            />
          )}
          {/* Settled coffee grounds at bottom */}
          <rect x="110" y="216" width="100" height="20" fill="#3B1E10" opacity="0.85" />
        </g>

        {/* Stainless base & band */}
        <rect x="108" y="224" width="104" height="14" rx="4" fill="#C8BEB0" stroke="#3E2A20" strokeWidth="1.8" />
        <rect x="108" y="132" width="104" height="7" fill="#C8BEB0" stroke="#3E2A20" strokeWidth="1.5" />

        {/* Lid & Animated Plunger */}
        {step.phase !== 'pour' && (
          <g>
            <path d="M106 96 Q160 84 214 96 Z" fill="#D5CCC0" stroke="#3E2A20" strokeWidth="2.2" />
            <line
              x1="160"
              y1={plungerY - 58}
              x2="160"
              y2={plungerY}
              stroke="#5A4A3F"
              strokeWidth="3.2"
              style={{ transition: 'all 0.35s linear' }}
            />
            <circle
              cx="160"
              cy={plungerY - 62}
              r="7.5"
              fill="#B88446"
              stroke="#3E2A20"
              strokeWidth="1.8"
              style={{ transition: 'cy 0.35s linear' }}
            />
            {/* Stainless mesh filter plate */}
            <rect
              x="115"
              y={plungerY}
              width="90"
              height="6"
              rx="3"
              fill="#B88446"
              stroke="#3E2A20"
              strokeWidth="1.5"
              style={{ transition: 'y 0.35s linear' }}
            />
          </g>
        )}

        <SteamCurls show={step.hasSteam} y={76} />
      </svg>
    )
  }

  // 3. AeroPress Flash Brew over Ice Server
  if (coffee.method === 'aeropress') {
    const serverH = step.phase === 'extract' ? Math.round(18 + stepProgress * 56) : step.phase === 'finish' ? 74 : 18
    const serverY = 238 - serverH
    const plungerOffset = step.phase === 'extract' ? Math.round(stepProgress * 36) : 0

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="爱乐压气压急冷动态演示">
        <defs>
          <clipPath id={clipId('ap-server-clip')}>
            <path d="M112 162 H208 L220 228 C221 235 215 240 206 240 H114 C105 240 99 235 100 228 Z" />
          </clipPath>
        </defs>

        <rect x="82" y="242" width="156" height="10" rx="5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        {/* Lower Ice Carafe */}
        <path
          d="M112 162 H208 L220 228 C221 235 215 240 206 240 H114 C105 240 99 235 100 228 Z"
          fill="rgba(255,255,255,0.66)"
          stroke="#3E2A20"
          strokeWidth="2.4"
        />
        <path
          d="M210 176 H226 C234 176 240 183 240 192 V208 C240 216 234 222 225 222 H217"
          stroke="#463125"
          strokeWidth="5.5"
          strokeLinecap="round"
          fill="none"
        />

        <g clipPath={`url(#${clipId('ap-server-clip')})`}>
          <rect
            x="96"
            y={serverY}
            width="128"
            height={serverH + 10}
            fill={liquid}
            style={{ transition: 'y 0.35s linear, height 0.35s linear' }}
          />
          {/* Crystal ice cubes inside server */}
          <g opacity="0.78">
            <rect x="122" y="204" width="24" height="24" rx="4" transform="rotate(-12 134 216)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
            <rect x="152" y="208" width="26" height="26" rx="4" transform="rotate(10 165 221)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
            <rect x="178" y="202" width="22" height="22" rx="4" transform="rotate(-6 189 213)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
          </g>
        </g>

        {/* Pressurized micro-filter shower streams */}
        {step.phase === 'extract' && activePour && (
          <g>
            <line className="svg-pour-stream" x1="146" y1="162" x2="146" y2="212" stroke={liquid} strokeWidth="2.6" />
            <line className="svg-pour-stream" x1="160" y1="162" x2="160" y2="216" stroke={crema} strokeWidth="3" />
            <line className="svg-pour-stream" x1="174" y1="162" x2="174" y2="212" stroke={liquid} strokeWidth="2.6" />
          </g>
        )}

        {/* AeroPress Hexagonal Skirt & Black Filter Cap */}
        <rect x="104" y="152" width="112" height="7" rx="3.5" fill="#2A1D16" />
        <rect x="130" y="156" width="60" height="8" rx="3" fill="#221610" />

        {/* AeroPress Outer Translucent Chamber */}
        <rect
          x="128"
          y="86"
          width="64"
          height="66"
          rx="3"
          fill="rgba(232, 224, 211, 0.82)"
          stroke="#3E2A20"
          strokeWidth="2.2"
        />
        {/* Coffee slurry inside chamber */}
        {step.phase !== 'prep' && (
          <rect
            x="131"
            y={98 + plungerOffset}
            width="58"
            height={Math.max(10, 52 - plungerOffset)}
            fill={liquid}
            opacity="0.88"
            style={{ transition: 'all 0.35s linear' }}
          />
        )}

        {/* AeroPress Inner Plunger */}
        {step.phase !== 'prep' && (
          <g transform={`translate(0, ${plungerOffset})`} style={{ transition: 'transform 0.35s linear' }}>
            <rect x="122" y="34" width="76" height="8" rx="4" fill="#5A4638" stroke="#2E1F17" strokeWidth="1.8" />
            <rect x="134" y="42" width="52" height="50" fill="#D8CFC1" stroke="#3E2A20" strokeWidth="1.8" />
            {/* Rubber seal */}
            <rect x="131" y="90" width="58" height="9" rx="3" fill="#221610" />
          </g>
        )}
      </svg>
    )
  }

  // 4. Espresso machine grouphead & golden crema demitasse
  if (coffee.method === 'espresso') {
    const cupHeight = Math.round((fillPercent / 100) * 58)
    const cupY = 224 - cupHeight
    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="意式浓缩实时萃取演示">
        <defs>
          <clipPath id={clipId('esp-cup-clip')}>
            <path d="M114 156 H206 V196 C206 218 186 232 160 232 C134 232 114 218 114 196 Z" />
          </clipPath>
        </defs>

        <rect x="92" y="24" width="136" height="36" rx="8" fill="#3E2A20" stroke="#221610" strokeWidth="2" />
        <rect x="116" y="60" width="88" height="22" rx="4" fill="#B5844A" stroke="#221610" strokeWidth="2" />
        <rect x="202" y="66" width="76" height="11" rx="5.5" fill="#2A1D16" />
        <path d="M144 82 V96 M176 82 V96" stroke="#7A5B47" strokeWidth="6" strokeLinecap="round" />

        {activePour && (
          <g>
            <line className="svg-pour-stream" x1="144" y1="98" x2="148" y2="180" stroke={crema} strokeWidth="4.5" strokeLinecap="round" />
            <line className="svg-pour-stream" x1="176" y1="98" x2="172" y2="180" stroke={liquid} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        )}

        <ellipse cx="160" cy="238" rx="74" ry="10" fill="#EFE7D8" stroke="#B88446" strokeWidth="2.4" />

        <path
          d="M114 156 H206 V196 C206 218 186 232 160 232 C134 232 114 218 114 196 Z"
          fill="#FCF9F3"
          stroke="#2E1F17"
          strokeWidth="2.6"
        />
        <path
          d="M206 168 H222 C233 168 240 176 240 186 C240 197 233 205 222 205 H204"
          stroke="#2E1F17"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />

        <g clipPath={`url(#${clipId('esp-cup-clip')})`}>
          <rect
            x="110"
            y={cupY}
            width="100"
            height={cupHeight + 16}
            fill={liquid}
            style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
          />
          <rect
            x="110"
            y={cupY}
            width="100"
            height="13"
            fill={crema}
            style={{ transition: 'y 0.4s linear' }}
          />
        </g>

        <SteamCurls show={step.hasSteam} y={145} />
      </svg>
    )
  }

  // 5. Milk Coffee (Flat White / Latte) with pouring pitcher & latte tulip art
  if (coffee.method === 'milk') {
    const milkHeight = Math.round((fillPercent / 100) * 86)
    const milkY = 230 - milkHeight
    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="意式奶咖融合拉花演示">
        <defs>
          <clipPath id={clipId('latte-cup-clip')}>
            <path d="M96 138 H224 V184 C224 216 196 234 160 234 C124 234 96 216 96 184 Z" />
          </clipPath>
        </defs>

        {step.hasMilk && (
          <g
            transform={
              activePour
                ? 'translate(-18, 12) rotate(-28 240 66)'
                : 'translate(0, 0) rotate(-6 240 66)'
            }
            style={{ transition: 'transform 0.55s ease' }}
          >
            <path
              d="M214 42 H268 L260 98 H222 Z"
              fill="#E5DED2"
              stroke="#463125"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M214 42 L198 52 L218 58" fill="#E5DED2" stroke="#463125" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M266 52 H280 C285 52 287 58 286 66 L282 82 H263" stroke="#463125" strokeWidth="2.2" fill="none" />
          </g>
        )}

        {activePour && (
          <line
            className="svg-pour-stream"
            x1={step.hasMilk ? 176 : 160}
            y1="82"
            x2="160"
            y2="162"
            stroke={step.hasMilk ? '#FFFDF8' : liquid}
            strokeWidth={step.hasMilk ? '7' : '4.5'}
            strokeLinecap="round"
          />
        )}

        <ellipse cx="160" cy="240" rx="86" ry="11" fill="#EFE7D8" stroke="#B88446" strokeWidth="2.4" />

        <path
          d="M96 138 H224 V184 C224 216 196 234 160 234 C124 234 96 216 96 184 Z"
          fill="#FCF9F3"
          stroke="#2E1F17"
          strokeWidth="2.6"
        />
        <path
          d="M224 156 H242 C254 156 262 166 262 178 C262 190 254 200 242 200 H221"
          stroke="#2E1F17"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />

        <g clipPath={`url(#${clipId('latte-cup-clip')})`}>
          <rect
            x="92"
            y={milkY}
            width="136"
            height={milkHeight + 14}
            fill={step.hasMilk ? liquid : '#4B2817'}
            style={{ transition: 'y 0.4s linear, height 0.4s linear, fill 0.5s ease' }}
          />
          {step.hasMilk && (
            <rect
              x="92"
              y={milkY}
              width="136"
              height="20"
              fill={crema}
              style={{ transition: 'y 0.4s linear' }}
            />
          )}
        </g>

        {fillPercent >= 85 && (
          <g>
            <ellipse cx="160" cy="146" rx="58" ry="11" fill={accent} opacity="0.88" />
            <path
              d="M160 153 C148 148, 144 140, 152 139 C156 138.5, 158.5 141, 160 143 C161.5 141, 164 138.5, 168 139 C176 140, 172 148, 160 153 Z"
              fill="#FFFDF9"
            />
          </g>
        )}

        <SteamCurls show={step.hasSteam} y={128} />
      </svg>
    )
  }

  // 6. Layered Dirty / Coconut Cloud / Einspänner / Affogato / Cold Brew / Nitro / Coffee Jelly / Iced Specials
  if (coffee.method === 'dirty' || coffee.method === 'coldbrew' || coffee.method === 'iced') {
    const totalH = Math.round((fillPercent / 100) * 144)
    const topY = 232 - totalH
    const isDirty = coffee.method === 'dirty'
    const isBumble = coffee.id === 'bumble-honey-orange-coffee'
    const isOrange =
      coffee.id === 'orange-c-cold-americano' ||
      isBumble ||
      coffee.id === 'passionfruit-honey-iced-coffee' ||
      coffee.id === 'mango-pomelo-coldbrew'
    const isGrapefruit = coffee.id === 'grapefruit-rosemary-coldbrew'
    const isMuscatGrape = coffee.id === 'muscat-grape-coldbrew'
    const isTonic =
      coffee.id === 'espresso-tonic-citrus' ||
      coffee.id === 'swedish-kaffeost-berry-iced' ||
      coffee.id === 'yuzu-soda-coldbrew'
    const isLemonSlice =
      coffee.id === 'sicilian-lemon-americano' ||
      coffee.id === 'espresso-romano-cold-sparkle' ||
      coffee.id === 'mazagran-portuguese-iced' ||
      coffee.id === 'yuzu-soda-coldbrew'
    const isSparklingBerry =
      coffee.id === 'lychee-sparkling-espresso' ||
      coffee.id === 'watermelon-mint-coldbrew' ||
      coffee.id === 'black-plum-osmanthus-americano'
    const isPineappleCoconut = coffee.id === 'pineapple-coconut-coldbrew'
    const isShakenBlack =
      coffee.id === 'shakerato-milan-martini' ||
      coffee.id === 'freddo-espresso-athens' ||
      coffee.id === 'espresso-martini-zero-proof'
    const isNitro = coffee.id === 'nitro-velvet-cold-brew'
    const isCoffeeJelly = coffee.id === 'japanese-coffee-jelly-latte'
    const isFrappe =
      coffee.id === 'greek-iced-frappe' || coffee.id === 'dalgona-400-whipped-coffee'
    const isPeachOolong = coffee.id === 'peach-oolong-shaken-coffee'
    const isEisbockDirty = coffee.id === 'eisbock-thick-milk-dirty'
    const isMatchaFusion =
      coffee.id === 'uji-matcha-espresso-fusion' ||
      coffee.id === 'jasmine-green-tea-dirty' ||
      coffee.id === 'avocado-espresso-smoothie' ||
      coffee.id === 'mint-mojito-iced-latte'
    const isCreamTop =
      coffee.id === 'viennese-einspanner' ||
      coffee.id === 'irish-velvet-coffee' ||
      coffee.id === 'turin-bicerin-layered' ||
      coffee.id === 'freddo-cappuccino-athens' ||
      coffee.id === 'strawberry-cream-coldbrew' ||
      coffee.id === 'salted-caramel-cold-foam'
    const isAffogato = coffee.id === 'florence-affogato'
    const isSparkling =
      isMuscatGrape || isTonic || isLemonSlice || isSparklingBerry || isGrapefruit || isPineappleCoconut
    const isLayeredIced =
      isLemonSlice || isOrange || isGrapefruit || isTonic || isSparklingBerry || isPineappleCoconut

    const baseFill =
      isCreamTop || isFrappe || isPeachOolong || isShakenBlack || isNitro
        ? liquid
        : isDirty
          ? crema
          : isMuscatGrape
            ? '#A8D584'
            : isTonic
              ? '#DFEEF0'
              : isGrapefruit
                ? '#EA7B6D'
                : isSparklingBerry
                  ? coffee.id === 'black-plum-osmanthus-americano'
                    ? '#8F3C45'
                    : coffee.id === 'watermelon-mint-coldbrew'
                      ? '#E56B70'
                      : '#F0DFD8'
                  : isPineappleCoconut
                    ? '#F2DC84'
                    : isOrange
                      ? '#F4A642'
                      : isLemonSlice
                        ? '#F2D985'
                        : liquid

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="冰饮与分层咖啡实时演示">
        <defs>
          <clipPath id={clipId('glass-clip')}>
            <path d="M108 76 H212 L200 228 C199 235 193 240 186 240 H134 C127 240 121 235 120 228 Z" />
          </clipPath>
        </defs>

        <rect x="86" y="242" width="148" height="10" rx="5" fill="#D5BE9A" stroke="#7A5B47" strokeWidth="1.4" />

        {activePour && (
          <line
            className="svg-pour-stream"
            x1="160"
            y1="26"
            x2="160"
            y2={Math.max(90, isAffogato ? 148 : topY + 12)}
            stroke={isCreamTop && step.phase === 'assemble' ? crema : isDirty || step.phase === 'extract' ? liquid : '#B8D4DC'}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        )}

        <path
          d="M108 76 H212 L200 228 C199 235 193 240 186 240 H134 C127 240 121 235 120 228 Z"
          fill="rgba(255, 255, 255, 0.6)"
          stroke="#463125"
          strokeWidth="2.4"
        />

        <g clipPath={`url(#${clipId('glass-clip')})`}>
          {isAffogato ? (
            <>
              {/* Espresso pool rising around the vanilla gelato */}
              {fillPercent > 52 && (
                <rect
                  x="102"
                  y={Math.min(220, topY + 26)}
                  width="116"
                  height={Math.max(24, totalH)}
                  fill={liquid}
                  style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
                />
              )}
              {/* Vanilla Gelato Scoop */}
              <circle cx="160" cy="182" r="38" fill="#FFF7E4" stroke="#E5D4B3" strokeWidth="2" />
              <circle cx="144" cy="172" r="2.2" fill="#9C7A4D" opacity="0.55" />
              <circle cx="168" cy="166" r="1.8" fill="#9C7A4D" opacity="0.55" />
              <circle cx="172" cy="188" r="2" fill="#9C7A4D" opacity="0.5" />
              {/* Espresso glaze cascading over the scoop */}
              {fillPercent > 65 && (
                <path
                  d="M126 168 Q144 142 160 144 Q178 144 194 170 Q180 182 170 174 Q158 190 146 176 Q135 184 126 168 Z"
                  fill={liquid}
                  opacity="0.88"
                />
              )}
            </>
          ) : (
            <>
              <rect
                x="102"
                y={topY}
                width="116"
                height={totalH + 14}
                fill={baseFill}
                style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
              />

              {/* Bumble amber wildflower honey syrup bottom stripe */}
              {isBumble && fillPercent > 10 && (
                <rect x="102" y="208" width="116" height="36" fill="#B8621B" opacity="0.92" />
              )}

              {/* Coffee Jelly dark bouncy cubes at glass bottom */}
              {isCoffeeJelly && (
                <g opacity="0.92">
                  <rect x="122" y="208" width="22" height="22" rx="4" transform="rotate(-8 133 219)" fill="#2F180D" stroke="#5D3520" strokeWidth="1.4" />
                  <rect x="148" y="212" width="24" height="24" rx="4" transform="rotate(6 160 224)" fill="#24120A" stroke="#5D3520" strokeWidth="1.4" />
                  <rect x="174" y="206" width="21" height="21" rx="4" transform="rotate(-12 184 216)" fill="#341B0F" stroke="#5D3520" strokeWidth="1.4" />
                  <rect x="136" y="188" width="20" height="20" rx="4" transform="rotate(14 146 198)" fill="#2A150C" stroke="#5D3520" strokeWidth="1.4" />
                </g>
              )}

              {/* Layered cascade / foam crown */}
              {isMatchaFusion ? (
                <>
                  {/* Botanical emerald/jade base */}
                  <rect
                    x="102"
                    y="182"
                    width="116"
                    height="62"
                    fill={coffee.id === 'avocado-espresso-smoothie' ? '#79A54F' : coffee.id === 'jasmine-green-tea-dirty' ? '#9CB97B' : '#5A8B4B'}
                  />
                  <path
                    d="M102 182 Q132 174 160 182 T218 180 V192 H102 Z"
                    fill={coffee.id === 'avocado-espresso-smoothie' ? '#92BE65' : '#6D9F5B'}
                    opacity="0.88"
                  />
                  {/* Espresso mahogany top cascade */}
                  {fillPercent > 75 && (
                    <path
                      d={`M102 ${topY} H218 V${topY + 42} Q188 ${topY + 54} 160 ${topY + 44} T102 ${topY + 48} Z`}
                      fill={liquid}
                      opacity="0.94"
                      style={{ transition: 'all 0.5s ease' }}
                    />
                  )}
                </>
              ) : (isCreamTop || isFrappe || isPeachOolong || isNitro || isShakenBlack) && fillPercent > 50 ? (
                <path
                  d={`M102 ${topY} H218 V${topY + (isFrappe ? 48 : isNitro ? 28 : isShakenBlack ? 22 : isPeachOolong ? 34 : 38)} Q188 ${topY + (isFrappe ? 56 : isNitro ? 34 : isShakenBlack ? 26 : isPeachOolong ? 42 : 46)} 160 ${topY + (isFrappe ? 50 : isNitro ? 30 : isShakenBlack ? 23 : isPeachOolong ? 36 : 40)} T102 ${topY + (isFrappe ? 52 : isNitro ? 32 : isShakenBlack ? 24 : isPeachOolong ? 38 : 42)} Z`}
                  fill={crema}
                  style={{ transition: 'all 0.5s ease' }}
                />
              ) : (
                (isDirty || isLayeredIced) &&
                fillPercent > 75 && (
                  <path
                    d={`M102 ${topY} H218 V${topY + 46} Q188 ${topY + 62} 160 ${topY + 50} T102 ${topY + 54} Z`}
                    fill={liquid}
                    opacity="0.92"
                    style={{ transition: 'all 0.5s ease' }}
                  />
                )
              )}

              {/* Nitro cascading nitrogen micro-bubbles */}
              {isNitro && fillPercent > 40 && (
                <g fill={crema} opacity="0.45">
                  <circle cx="130" cy="148" r="2.2" />
                  <circle cx="145" cy="168" r="1.8" />
                  <circle cx="162" cy="140" r="2.4" />
                  <circle cx="176" cy="162" r="2" />
                  <circle cx="152" cy="192" r="1.9" />
                  <circle cx="182" cy="186" r="1.7" />
                  <circle cx="136" cy="204" r="1.8" />
                </g>
              )}

              {isMuscatGrape && (
                <g opacity="0.9">
                  <circle cx="136" cy="222" r="11" fill="#77B255" stroke="#CBE9A8" strokeWidth="1.5" />
                  <circle cx="160" cy="226" r="12" fill="#89C463" stroke="#CBE9A8" strokeWidth="1.5" />
                  <circle cx="182" cy="221" r="10.5" fill="#72AC4E" stroke="#CBE9A8" strokeWidth="1.5" />
                </g>
              )}

              {isSparkling && fillPercent > 45 && (
                <g fill="#FFFFFF" opacity="0.7">
                  <circle cx="132" cy="186" r="2.6" />
                  <circle cx="174" cy="198" r="2.2" />
                  <circle cx="152" cy="166" r="2.4" />
                  <circle cx="184" cy="152" r="1.9" />
                  <circle cx="144" cy="204" r="2" />
                </g>
              )}

              {step.hasIce && !isNitro && (
                <g opacity="0.72">
                  <rect x="128" y="138" width="26" height="26" rx="5" transform="rotate(-10 141 151)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
                  <rect x="160" y="156" width="28" height="28" rx="5" transform="rotate(14 174 170)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
                  <rect x="136" y="182" width="24" height="24" rx="5" transform="rotate(8 148 194)" fill="#FFFFFF" stroke="#B6CAD2" strokeWidth="1.5" />
                </g>
              )}

              {(isLemonSlice || isOrange || isGrapefruit || coffee.id === 'espresso-tonic-citrus') && (
                <g transform="translate(186, 118) rotate(20)">
                  <circle
                    cx="0"
                    cy="0"
                    r="18"
                    fill={isGrapefruit || coffee.id === 'espresso-tonic-citrus' ? '#E66F5D' : isOrange ? '#E87B22' : '#E8BE3C'}
                    stroke={isGrapefruit || coffee.id === 'espresso-tonic-citrus' ? '#FFD6CC' : isOrange ? '#FFE2B8' : '#FFF4C2'}
                    strokeWidth="3"
                  />
                  <line x1="-14" y1="0" x2="14" y2="0" stroke={isGrapefruit || coffee.id === 'espresso-tonic-citrus' ? '#FFD6CC' : isOrange ? '#FFE2B8' : '#FFF4C2'} strokeWidth="1.5" />
                  <line x1="0" y1="-14" x2="0" y2="14" stroke={isGrapefruit || coffee.id === 'espresso-tonic-citrus' ? '#FFD6CC' : isOrange ? '#FFE2B8' : '#FFF4C2'} strokeWidth="1.5" />
                </g>
              )}

              {isDirty && !isMatchaFusion && !isEisbockDirty && !isCoffeeJelly && !isFrappe && fillPercent >= 90 && (
                <g fill={isCreamTop ? '#7D4E32' : '#E6B24C'}>
                  <circle cx="144" cy={topY + 8} r="2.8" />
                  <circle cx="158" cy={topY + 6} r="3.2" />
                  <circle cx="171" cy={topY + 9} r="2.6" />
                  <circle cx="152" cy={topY + 12} r="2.2" />
                </g>
              )}
            </>
          )}
        </g>

        <line x1="120" y1="90" x2="128" y2="220" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        <SteamCurls show={step.hasSteam} y={70} />
      </svg>
    )
  }

  // 7. Vacuum Siphon (Syphon) Glass Brewer
  if (coffee.method === 'syphon') {
    const isRising = step.phase === 'bloom'
    const isSteeping = step.phase === 'pour'
    const isDrawdown = step.phase === 'extract' || step.phase === 'finish'

    const upperFillH = isRising
      ? Math.round(14 + stepProgress * 44)
      : isSteeping
        ? 58
        : isDrawdown
          ? Math.max(6, Math.round(58 * (1 - stepProgress)))
          : 0
    const lowerFillH = isRising
      ? Math.max(12, Math.round(48 * (1 - stepProgress * 0.72)))
      : isSteeping
        ? 14
        : isDrawdown
          ? Math.round(14 + stepProgress * 44)
          : 44

    const isHeating = isRising || isSteeping

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="虹吸壶真空萃取实时演示">
        <defs>
          <clipPath id={clipId('syphon-upper-clip')}>
            <rect x="122" y="42" width="76" height="72" rx="16" />
          </clipPath>
          <clipPath id={clipId('syphon-lower-clip')}>
            <circle cx="160" cy="182" r="40" />
          </clipPath>
        </defs>

        {/* Brass Stand & Alcohol Burner */}
        <path d="M98 242 H222 M204 242 V132 H186" stroke="#8E5C29" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="136" y="230" width="48" height="12" rx="5" fill="#B88446" stroke="#3E2A20" strokeWidth="1.6" />
        {isHeating && (
          <g>
            <path d="M160 212 C152 222, 154 230, 160 230 C166 230, 168 222, 160 212 Z" fill="#E68A3E" opacity="0.9" />
            <path d="M160 218 C156 224, 157 229, 160 229 C163 229, 164 224, 160 218 Z" fill="#FCE29C" />
          </g>
        )}

        {/* Lower Glass Bulb */}
        <circle cx="160" cy="182" r="40" fill="rgba(255,255,255,0.68)" stroke="#3E2A20" strokeWidth="2.3" />
        <g clipPath={`url(#${clipId('syphon-lower-clip')})`}>
          <rect
            x="116"
            y={222 - lowerFillH}
            width="88"
            height={lowerFillH + 8}
            fill={isDrawdown ? liquid : '#D8E6EC'}
            opacity={isDrawdown ? 0.94 : 0.78}
            style={{ transition: 'y 0.4s linear, height 0.4s linear, fill 0.5s ease' }}
          />
          {isDrawdown && (
            <ellipse cx="160" cy={222 - lowerFillH} rx="38" ry="5" fill={crema} opacity="0.78" />
          )}
        </g>

        {/* Rubber Collar & Glass Siphon Tube */}
        <rect x="148" y="132" width="24" height="14" rx="4" fill="#2A1D16" />
        <rect x="156" y="112" width="8" height="94" fill="rgba(255,255,255,0.55)" stroke="#3E2A20" strokeWidth="1.6" />
        {(isRising || isDrawdown) && activePour && (
          <line
            className="svg-pour-stream"
            x1="160"
            y1="114"
            x2="160"
            y2="202"
            stroke={isDrawdown ? liquid : '#B8D4DC'}
            strokeWidth="4.2"
          />
        )}

        {/* Upper Glass Chamber */}
        <rect x="122" y="42" width="76" height="72" rx="16" fill="rgba(255,255,255,0.7)" stroke="#3E2A20" strokeWidth="2.3" />
        <g clipPath={`url(#${clipId('syphon-upper-clip')})`}>
          {upperFillH > 0 && (
            <>
              <rect
                x="118"
                y={114 - upperFillH}
                width="84"
                height={upperFillH + 6}
                fill={liquid}
                style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
              />
              <rect
                x="118"
                y={114 - upperFillH}
                width="84"
                height="9"
                fill={crema}
                opacity="0.85"
                style={{ transition: 'y 0.4s linear' }}
              />
            </>
          )}
          {step.isBlooming && (
            <g>
              <circle className="svg-bloom-bubble" cx="146" cy={114 - upperFillH + 14} r="4.5" fill={crema} />
              <circle className="svg-bloom-bubble" cx="162" cy={114 - upperFillH + 18} r="5.5" fill={crema} />
              <circle className="svg-bloom-bubble" cx="174" cy={114 - upperFillH + 13} r="4" fill={crema} />
            </g>
          )}
        </g>

        {/* Cloth Filter Disk */}
        <ellipse cx="160" cy="112" rx="14" ry="3.5" fill="#F2E7D3" stroke="#6E4E34" strokeWidth="1.4" />
        <SteamCurls show={step.hasSteam} y={38} />
      </svg>
    )
  }

  // 8. Turkish Copper Cezve / Ibrik over Warm Flame
  if (coffee.method === 'turkish') {
    const foamRise =
      step.phase === 'bloom'
        ? Math.round(stepProgress * 18)
        : step.phase === 'extract'
          ? 20
          : step.phase === 'finish'
            ? 10
            : 4
    const isHeating = step.phase === 'bloom' || step.phase === 'extract'

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="土耳其铜壶煮制实时演示">
        {/* Warm Brass Burner / Sand Bed */}
        <ellipse cx="148" cy="236" rx="74" ry="12" fill="#D2B086" stroke="#7A5B47" strokeWidth="1.6" />
        {isHeating && (
          <g>
            <ellipse cx="148" cy="230" rx="44" ry="7" fill="#E37C35" opacity="0.52" />
            <path d="M132 232 Q138 218 144 232 M148 232 Q154 214 160 232 M162 232 Q166 220 170 232" stroke="#F6C86E" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* Long Brass & Walnut Handle */}
        <path
          d="M192 146 L278 96"
          stroke="#463125"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M192 146 L236 120"
          stroke="#C28848"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Hammered Copper Cezve Body */}
        <path
          d="M108 124 H188 L206 218 C207 224 201 230 194 230 H102 C95 230 89 224 90 218 Z"
          fill="#C57D3E"
          stroke="#3E2A20"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Copper Highlight & Decorative Band */}
        <path d="M118 134 L106 218" stroke="#E8B27A" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
        <path d="M102 164 H194" stroke="#8C4E22" strokeWidth="2.2" opacity="0.7" />
        <path d="M98 172 H198" stroke="#E5B076" strokeWidth="1.4" opacity="0.7" />

        {/* Rising Dark Coffee & Cardamom Foam Crown */}
        <ellipse
          cx="148"
          cy={124 - foamRise * 0.4}
          rx="40"
          ry={10 + foamRise * 0.35}
          fill={liquid}
          stroke="#3E2A20"
          strokeWidth="1.8"
          style={{ transition: 'all 0.4s ease' }}
        />
        <ellipse
          cx="148"
          cy={122 - foamRise * 0.5}
          rx="36"
          ry={8 + foamRise * 0.3}
          fill={crema}
          opacity="0.92"
          style={{ transition: 'all 0.4s ease' }}
        />
        {step.isBlooming && (
          <g>
            <circle className="svg-bloom-bubble" cx="132" cy={118 - foamRise * 0.5} r="5" fill="#E8B77C" />
            <circle className="svg-bloom-bubble" cx="150" cy={114 - foamRise * 0.5} r="6.5" fill="#F2CA93" />
            <circle className="svg-bloom-bubble" cx="166" cy={118 - foamRise * 0.5} r="4.5" fill="#E8B77C" />
          </g>
        )}

        <SteamCurls show={step.hasSteam} y={92} />
      </svg>
    )
  }

  // 9. Vietnamese / Nanyang Phin Metal Drip Filter (10 authentic drink variants)
  if (coffee.method === 'phin') {
    const isEggVariant =
      coffee.id === 'hanoi-egg-coffee' || coffee.id === 'vietnam-egg-cocoa-phin'
    const isKopiC = coffee.id === 'singapore-kopi-c-evaporated'
    const isIcedSuaDa =
      coffee.id === 'saigon-ca-phe-sua-da' || coffee.id === 'thai-oliang-milk-phin'
    const isPureBlackIced = coffee.id === 'vietnam-black-ca-phe-den-da'
    const isSaltedMuoi = coffee.id === 'hue-ca-phe-muoi-phin'
    const isCoconutPhin = coffee.id === 'vietnam-coconut-smoothie-phin'
    const isYogurtPhin = coffee.id === 'vietnam-yogurt-ca-phe-sua-chua'
    const isBacXiu = coffee.id === 'hanoi-bac-xiu-phin'
    const isColdVariant = coffee.temperature !== '热饮'
    const isFinished = step.phase === 'finish'
    const isAssembling = step.phase === 'assemble'
    const isWhipping = step.phase === 'milk'
    const showPhinOnCup = !isFinished && !isWhipping && !isAssembling
    const coffeeH = isIcedSuaDa || isPureBlackIced
      ? isFinished
        ? 84
        : step.phase === 'prep'
          ? 0
          : Math.round((Math.min(fillPercent, 74) / 100) * 96)
      : isSaltedMuoi
        ? step.phase === 'prep'
          ? 0
          : isFinished
            ? 64
            : Math.round((Math.min(fillPercent, 68) / 100) * 92)
        : isCoconutPhin
          ? isFinished || isAssembling
            ? 44
            : Math.round((Math.min(fillPercent, 55) / 100) * 86)
          : isBacXiu || isYogurtPhin
            ? isFinished
              ? 28
              : isAssembling
                ? 0
                : Math.round((Math.min(fillPercent, 52) / 100) * 84)
            : isKopiC
              ? isFinished
                ? 86
                : Math.round((Math.min(fillPercent, 78) / 100) * 96)
              : Math.round((Math.min(fillPercent, 65) / 100) * 102)
    const coffeeY = 232 - coffeeH
    const showEggFoam = isEggVariant && (isFinished || isWhipping)

    return (
      <svg
        viewBox="0 0 320 270"
        width="100%"
        style={{ maxWidth: 340 }}
        aria-label={`越南滴漏壶 · ${coffee.name}实时演示`}
      >
        <defs>
          <clipPath id={clipId('phin-cup-clip')}>
            <path d="M112 138 H208 L198 228 C197 234 191 238 184 238 H136 C129 238 123 234 122 228 Z" />
          </clipPath>
        </defs>

        {/* Saucer / Coaster */}
        <ellipse
          cx="160"
          cy="242"
          rx="76"
          ry="10"
          fill={isColdVariant ? '#D5BE9A' : '#EFE7D8'}
          stroke={isColdVariant ? '#7A5B47' : '#B88446'}
          strokeWidth="2"
        />
        {isEggVariant && <ellipse cx="160" cy="240" rx="58" ry="6" fill="#D6E6EE" opacity="0.6" />}

        {/* Lower Heatproof Glass Cup */}
        <path
          d="M112 138 H208 L198 228 C197 234 191 238 184 238 H136 C129 238 123 234 122 228 Z"
          fill="rgba(255,255,255,0.68)"
          stroke="#3E2A20"
          strokeWidth="2.4"
        />

        <g clipPath={`url(#${clipId('phin-cup-clip')})`}>
          {/* Bac Xiu 3-layer or Hanoi Yogurt cold glass */}
          {(isBacXiu || isYogurtPhin) && (isAssembling || isFinished) ? (
            <>
              {/* Fresh white milk / snowy yogurt middle layer */}
              <rect
                x="108"
                y="164"
                width="104"
                height="52"
                fill={isYogurtPhin ? '#FFFDF7' : '#FCF8F0'}
              />
              {/* Sweet condensed milk / creamy yogurt base */}
              <rect
                x="108"
                y="214"
                width="104"
                height="28"
                fill={isYogurtPhin ? '#F4ECE1' : '#F2DCBA'}
              />
              {/* Floating Phin dark coffee crown on finish */}
              {isFinished && (
                <path
                  d="M108 144 H212 V170 Q186 178 160 171 T108 173 Z"
                  fill={liquid}
                  opacity="0.95"
                  style={{ transition: 'all 0.45s ease' }}
                />
              )}
            </>
          ) : (
            <>
              {/* Rich Vietnamese/Nanyang Dark Drip Coffee (or caramel mixed milk coffee on finish) */}
              {coffeeH > 0 && (
                <rect
                  x="108"
                  y={coffeeY}
                  width="104"
                  height={coffeeH + 12}
                  fill={(isIcedSuaDa || isSaltedMuoi || isKopiC) && isFinished ? '#7C4B2A' : liquid}
                  style={{ transition: 'y 0.4s linear, height 0.4s linear, fill 0.4s ease' }}
                />
              )}
              {/* Thick Sweetened Condensed / Evaporated Milk Base */}
              {(isIcedSuaDa || isSaltedMuoi || isKopiC) && !isFinished && (
                <>
                  <rect x="108" y="210" width="104" height="32" fill="#F5E5C8" />
                  <path
                    d="M108 210 Q134 205 160 210 T212 209 V216 H108 Z"
                    fill="#FAF0DC"
                    opacity="0.92"
                  />
                </>
              )}
            </>
          )}

          {/* Coconut Smoothie Dome for Saigon Cà Phê Cốt Dừa */}
          {isCoconutPhin && (isAssembling || isFinished) && (
            <g>
              <path
                d="M116 196 Q134 152 160 148 Q186 152 204 196 Q184 208 160 206 Q136 208 116 196 Z"
                fill="#FAF6EE"
                stroke="#E4DAC6"
                strokeWidth="1.6"
              />
              {isFinished && (
                <g fill="#B97B3A" opacity="0.88">
                  <ellipse cx="146" cy="166" rx="4.5" ry="1.8" transform="rotate(-15 146 166)" />
                  <ellipse cx="164" cy="160" rx="5" ry="1.8" transform="rotate(12 164 160)" />
                  <ellipse cx="174" cy="172" rx="4.2" ry="1.6" transform="rotate(-8 174 172)" />
                  <ellipse cx="155" cy="176" rx="4" ry="1.6" transform="rotate(20 155 176)" />
                </g>
              )}
            </g>
          )}

          {/* Thick Snow-White Salted Cream Foam Crown for Hue Cà Phê Muối */}
          {isSaltedMuoi && isFinished && (
            <>
              <path
                d="M108 144 H212 V174 Q186 184 160 176 T108 178 Z"
                fill="#FAF4E8"
                style={{ transition: 'all 0.45s ease' }}
              />
              {/* Delicate Sea-Salt Crystals & Cocoa Flecks */}
              <g fill="#D5B58A" opacity="0.85">
                <circle cx="140" cy="154" r="1.8" />
                <circle cx="155" cy="151" r="2.1" />
                <circle cx="170" cy="155" r="1.9" />
                <circle cx="162" cy="161" r="1.6" />
                <circle cx="148" cy="160" r="1.5" />
              </g>
            </>
          )}

          {/* Translucent Ice Cubes for Iced Phin Variants */}
          {isColdVariant && !isCoconutPhin && (step.hasIce || isFinished) && (
            <g opacity="0.76">
              <rect
                x="126"
                y={isSaltedMuoi && isFinished ? 182 : 158}
                width="22"
                height="22"
                rx="4"
                transform="rotate(-12 138 172)"
                fill="#FFFFFF"
                stroke="#B6CAD2"
                strokeWidth="1.4"
              />
              <rect
                x="162"
                y={isSaltedMuoi && isFinished ? 188 : 168}
                width="23"
                height="23"
                rx="4"
                transform="rotate(14 174 182)"
                fill="#FFFFFF"
                stroke="#B6CAD2"
                strokeWidth="1.4"
              />
              <rect
                x="140"
                y="196"
                width="20"
                height="20"
                rx="4"
                transform="rotate(8 150 206)"
                fill="#FFFFFF"
                stroke="#B6CAD2"
                strokeWidth="1.4"
              />
            </g>
          )}

          {/* Lush Golden Whipped Egg-Yolk Cream Topping (Hanoi Egg & Egg-Cocoa Coffee only) */}
          {showEggFoam && (
            <path
              d={`M108 ${coffeeY - (isFinished ? 40 : 20)} H212 V${coffeeY + 6} Q184 ${coffeeY + 14} 160 ${coffeeY + 8} T108 ${coffeeY + 10} Z`}
              fill={crema}
              style={{ transition: 'all 0.5s ease' }}
            />
          )}
          {/* Cocoa dust garnish on finish (Hanoi Egg & Egg-Cocoa only) */}
          {isEggVariant && isFinished && (
            <g fill="#5C3118" opacity={coffee.id === 'vietnam-egg-cocoa-phin' ? '0.9' : '0.72'}>
              <circle cx="142" cy={coffeeY - 28} r="2.2" />
              <circle cx="156" cy={coffeeY - 32} r="2.5" />
              <circle cx="170" cy={coffeeY - 27} r="2.1" />
              <circle cx="162" cy={coffeeY - 22} r="1.9" />
              <circle cx="149" cy={coffeeY - 21} r="1.8" />
            </g>
          )}
        </g>

        {/* Slow Rich Drip Drop from Phin Filter */}
        {showPhinOnCup && (activePour || step.phase === 'bloom' || step.phase === 'extract') && (
          <circle className="svg-drip" cx="160" cy="140" r="3.8" fill={liquid} />
        )}

        {/* Stainless Steel Vietnamese Phin Filter Sitting on Rim */}
        {showPhinOnCup && (
          <g>
            {/* Base Flange Plate */}
            <rect x="102" y="131" width="116" height="7" rx="3.5" fill="#C9C0B3" stroke="#3E2A20" strokeWidth="1.8" />
            {/* Phin Chamber */}
            <path
              d="M124 72 H196 L190 131 H130 Z"
              fill="#DFD8CC"
              stroke="#3E2A20"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Metallic sheen highlight */}
            <line x1="136" y1="80" x2="140" y2="124" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
            {/* Side little wire handle */}
            <path d="M194 86 H208 C214 86 216 92 215 99 L212 114 H192" stroke="#3E2A20" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            {/* Lid on top */}
            <rect x="120" y="65" width="80" height="7" rx="3.5" fill="#C9C0B3" stroke="#3E2A20" strokeWidth="1.8" />
            <rect x="152" y="57" width="16" height="8" rx="3" fill="#463125" />
          </g>
        )}

        <SteamCurls show={step.hasSteam} y={showPhinOnCup ? 54 : 112} />
      </svg>
    )
  }

  // 10. Clever Dripper (Steeping Cone with Bottom Release Valve -> Mug)
  if (coffee.method === 'clever') {
    const isReleasing = step.phase === 'extract' || step.phase === 'finish'
    const upperLevel = isReleasing ? Math.max(8, Math.round(62 * (1 - stepProgress))) : Math.min(64, Math.round((fillPercent / 100) * 68))
    const mugFillH = isReleasing ? Math.round(10 + stepProgress * 56) : 0
    const mugFillY = 234 - mugFillH
    const dripperShiftY = isReleasing ? 12 : 0

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="聪明杯底阀浸泡放流实时演示">
        <defs>
          <clipPath id={clipId('clever-cone-clip')}>
            <polygon points="106,54 214,54 190,138 130,138" />
          </clipPath>
          <clipPath id={clipId('clever-mug-clip')}>
            <path d="M118 158 H202 V214 C202 228 190 236 174 236 H146 C130 236 118 228 118 214 Z" />
          </clipPath>
        </defs>

        {/* Saucer / Coaster */}
        <rect x="86" y="240" width="148" height="10" rx="5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        {/* Lower Ceramic Mug */}
        <path
          d="M118 158 H202 V214 C202 228 190 236 174 236 H146 C130 236 118 228 118 214 Z"
          fill="#FCF9F3"
          stroke="#3E2A20"
          strokeWidth="2.4"
        />
        <path
          d="M202 172 H220 C230 172 236 180 236 192 C236 204 230 212 220 212 H200"
          stroke="#3E2A20"
          strokeWidth="5.8"
          strokeLinecap="round"
          fill="none"
        />

        {/* Brewed ruby-amber coffee inside mug */}
        <g clipPath={`url(#${clipId('clever-mug-clip')})`}>
          {mugFillH > 0 && (
            <>
              <rect
                x="114"
                y={mugFillY}
                width="92"
                height={mugFillH + 10}
                fill={liquid}
                style={{ transition: 'y 0.35s linear, height 0.35s linear' }}
              />
              <ellipse cx="160" cy={mugFillY} rx="40" ry="5" fill={crema} opacity="0.78" />
            </>
          )}
        </g>

        {/* Release stream when seated on mug */}
        {isReleasing && activePour && (
          <line
            className="svg-pour-stream"
            x1="160"
            y1="150"
            x2="160"
            y2={Math.max(170, mugFillY)}
            stroke={liquid}
            strokeWidth="4.8"
            strokeLinecap="round"
          />
        )}

        {/* Clever Dripper Upper Vessel (drops onto mug to open valve) */}
        <g transform={`translate(0, ${dripperShiftY})`} style={{ transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)' }}>
          {/* Base Ring & Valve Piston */}
          <rect x="114" y="136" width="92" height="10" rx="4" fill="#D5C8B5" stroke="#3E2A20" strokeWidth="1.8" />
          <circle cx="160" cy={isReleasing ? 137 : 145} r="5.5" fill={isReleasing ? '#4F6753' : '#C28C4D'} stroke="#3E2A20" strokeWidth="1.5" />

          {/* Handle */}
          <path
            d="M204 68 H224 C232 68 236 74 234 84 L224 118 H196"
            stroke="#5A4638"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Trapezoid Clear Steep Chamber */}
          <polygon
            points="106,54 214,54 190,138 130,138"
            fill="rgba(255,255,255,0.65)"
            stroke="#3E2A20"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />

          {/* Steeped Coffee Slurry Inside */}
          <g clipPath={`url(#${clipId('clever-cone-clip')})`}>
            <rect
              x="100"
              y={138 - upperLevel}
              width="120"
              height={upperLevel + 8}
              fill={liquid}
              opacity="0.92"
              style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
            />
            {upperLevel > 14 && (
              <rect
                x="100"
                y={138 - upperLevel}
                width="120"
                height="9"
                fill={crema}
                opacity="0.82"
                style={{ transition: 'y 0.4s linear' }}
              />
            )}
            {step.isBlooming && (
              <g>
                <circle className="svg-bloom-bubble" cx="144" cy={138 - upperLevel + 12} r="4.5" fill={crema} />
                <circle className="svg-bloom-bubble" cx="160" cy={138 - upperLevel + 10} r="6" fill={crema} />
                <circle className="svg-bloom-bubble" cx="176" cy={138 - upperLevel + 13} r="4" fill={crema} />
              </g>
            )}
          </g>

          {/* Optional Lid during steeping */}
          {step.phase === 'bloom' && (
            <rect x="102" y="46" width="116" height="8" rx="4" fill="#B88446" stroke="#3E2A20" strokeWidth="1.8" />
          )}
        </g>

        <SteamCurls show={step.hasSteam} y={42} />
      </svg>
    )
  }

  // 11. Open-Mug Zero-Filter Direct Steep (Only Mug + Hot Water, Natural Grounds Settling)
  if (coffee.method === 'mug') {
    const isPrep = step.phase === 'prep'
    const isSteeping = step.phase === 'bloom'
    const isSettling = step.phase === 'extract' || step.phase === 'pour'
    const isFinished = step.phase === 'finish'
    const mugLiquidH = isPrep ? 0 : Math.round((fillPercent / 100) * 124)
    const mugLiquidY = 236 - mugLiquidH
    const settledBedH = isPrep
      ? 18
      : isSteeping
        ? 10
        : isSettling
          ? Math.round(12 + stepProgress * 12)
          : 24
    const crustH = isSteeping ? 14 : isSettling ? Math.max(4, Math.round(13 * (1 - stepProgress * 0.7))) : 5

    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="马克杯免滤纸直冲实时动态演示">
        <defs>
          <clipPath id={clipId('mug-body-clip')}>
            <path d="M106 100 H214 V206 C214 224 200 236 182 236 H138 C120 236 106 224 106 206 Z" />
          </clipPath>
        </defs>

        {/* Warm Wood Coaster */}
        <rect x="84" y="240" width="152" height="10" rx="5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        {/* Hot Water Kettle Spout Pouring Directly Into Open Mug (No Dripper / No Filter Paper) */}
        {(isPrep || isSteeping) && (
          <g
            transform={activePour ? 'translate(-8, 6) rotate(-10 244 48)' : 'translate(0, 0)'}
            style={{ transition: 'transform 0.5s ease' }}
          >
            <path
              d="M280 54 C246 54, 226 32, 198 42 C184 47, 174 58, 165 63"
              stroke="#9E5E32"
              strokeWidth="8.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M280 54 C246 54, 226 32, 198 42 C184 47, 174 58, 165 63"
              stroke="#D9A36B"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="286" cy="60" rx="19" ry="24" fill="#B56E3B" stroke="#5A341C" strokeWidth="2" />
          </g>
        )}

        {activePour && (
          <path
            className="svg-pour-stream"
            d={`M163 65 Q160 94 160 ${Math.max(114, mugLiquidY + 6)}`}
            stroke="#D6E6EE"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Sturdy Ceramic Mug Handle */}
        <path
          d="M214 122 H234 C247 122 256 132 256 146 V182 C256 196 247 206 234 206 H212"
          stroke="#3E2A20"
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M214 122 H234 C247 122 256 132 256 146 V182 C256 196 247 206 234 206 H212"
          stroke="#EFE6D5"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* Cutaway Translucent Ceramic Mug Body */}
        <path
          d="M106 100 H214 V206 C214 224 200 236 182 236 H138 C120 236 106 224 106 206 Z"
          fill="rgba(252, 249, 243, 0.84)"
          stroke="#3E2A20"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        {/* Coffee Liquid, Floating Crust & Naturally Settling Grounds Inside Mug */}
        <g clipPath={`url(#${clipId('mug-body-clip')})`}>
          {mugLiquidH > 0 && (
            <rect
              x="102"
              y={mugLiquidY}
              width="116"
              height={mugLiquidH + 10}
              fill={liquid}
              opacity={isFinished ? 0.94 : 0.9}
              style={{ transition: 'y 0.45s linear, height 0.45s linear' }}
            />
          )}

          {/* Top Golden Crust (during bloom) -> Delicate Natural Oil Sheen (after settling) */}
          {mugLiquidH > 18 && (
            <rect
              x="102"
              y={mugLiquidY}
              width="116"
              height={crustH}
              fill={crema}
              opacity={isFinished ? 0.72 : 0.92}
              style={{ transition: 'y 0.45s linear, height 0.4s ease, opacity 0.4s ease' }}
            />
          )}

          {/* Aromatic Degassing Bubbles on Crust During Hot-Water Steep */}
          {step.isBlooming && mugLiquidH > 20 && (
            <g>
              <circle className="svg-bloom-bubble" cx="138" cy={mugLiquidY + 8} r="5" fill="#F3CCA0" />
              <circle className="svg-bloom-bubble" cx="160" cy={mugLiquidY + 6} r="6.5" fill="#F7DAB5" />
              <circle className="svg-bloom-bubble" cx="182" cy={mugLiquidY + 9} r="4.8" fill="#F3CCA0" />
            </g>
          )}

          {/* Gently Sinking Coffee Particles During Crust-Break & Settling Step */}
          {isSettling && (
            <g fill="#2D150A" opacity={Math.max(0.2, 0.75 - stepProgress * 0.5)}>
              <circle cx="134" cy={142 + Math.round(stepProgress * 56)} r="2.3" />
              <circle cx="152" cy={134 + Math.round(stepProgress * 64)} r="2.6" />
              <circle cx="168" cy={148 + Math.round(stepProgress * 52)} r="2.2" />
              <circle cx="186" cy={138 + Math.round(stepProgress * 60)} r="2.4" />
              <circle cx="144" cy={162 + Math.round(stepProgress * 44)} r="2" />
              <circle cx="176" cy={166 + Math.round(stepProgress * 40)} r="2.1" />
            </g>
          )}

          {/* Dry Grounds (Prep) or Settled Compact Grounds Bed at Mug Bottom */}
          <rect
            x="104"
            y={236 - settledBedH}
            width="112"
            height={settledBedH + 4}
            rx="4"
            fill="#34190C"
            opacity="0.9"
            style={{ transition: 'y 0.45s ease, height 0.45s ease' }}
          />
          <ellipse
            cx="160"
            cy={236 - settledBedH}
            rx="54"
            ry="4"
            fill="#562B16"
            opacity="0.85"
            style={{ transition: 'cy 0.45s ease' }}
          />
        </g>

        {/* Handcrafted Ceramic Rim Band & Highlight */}
        <line x1="106" y1="106" x2="214" y2="106" stroke={accent} strokeWidth="2.4" opacity="0.55" />
        <line x1="116" y1="116" x2="116" y2="212" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.55" />

        <SteamCurls show={step.hasSteam} y={84} />
      </svg>
    )
  }

  // 6b. Flannel (nel) hoop pouring drop by drop into a glass server
  if (coffee.method === 'nel') {
    const fillH = Math.round((fillPercent / 100) * 62)
    const fillY = 238 - fillH
    const dripping = activePour || step.phase === 'bloom'
    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="法兰绒滤布手冲实时动态演示">
        <defs>
          <clipPath id={clipId('nel-server')}>
            <path d="M120 170 H200 L214 228 C216 236 210 240 202 240 H118 C110 240 104 236 106 228 Z" />
          </clipPath>
        </defs>
        <rect x="80" y="242" width="160" height="11" rx="5.5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />

        <g
          transform={activePour ? 'translate(-4, 4) rotate(-6 244 40)' : 'translate(0, 0)'}
          style={{ transition: 'transform 0.5s ease' }}
        >
          <path d="M280 48 C246 48, 226 24, 200 34 C186 39, 176 48, 168 54" stroke="#9E5E32" strokeWidth="7" strokeLinecap="round" fill="none" />
          <ellipse cx="286" cy="54" rx="18" ry="23" fill="#B56E3B" stroke="#5A341C" strokeWidth="2" />
        </g>
        {activePour && (
          <path className="svg-pour-stream" d="M165 56 Q160 72 160 90" stroke="#D6E6EE" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        )}

        {/* Cloth sock hanging from a wire hoop with a wooden handle */}
        <path d="M112 86 L60 74" stroke="#8A5A34" strokeWidth="9" strokeLinecap="round" />
        <path d="M112 86 C114 124, 140 154, 160 160 C180 154, 206 124, 208 86 Z" fill="#F6ECD8" stroke="#8C7458" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M122 100 C128 126, 146 144, 160 150 C174 144, 192 126, 198 100 Z" fill={liquid} opacity="0.88" />
        <path d="M134 88 C136 116, 150 142, 158 154 M186 88 C184 116, 170 142, 162 154" stroke="#D9C6A2" strokeWidth="1.4" fill="none" />
        <ellipse cx="160" cy="86" rx="48" ry="9" fill="none" stroke="#A7947A" strokeWidth="3" />
        <ellipse cx="160" cy="100" rx="38" ry={step.isBlooming ? 8 : 6} fill={step.isBlooming ? crema : '#4A2814'} />
        {step.isBlooming && (
          <g>
            <circle className="svg-bloom-bubble" cx="148" cy="98" r="5" fill="#F3CCA0" />
            <circle className="svg-bloom-bubble" cx="164" cy="96" r="6.5" fill="#F7DAB5" />
            <circle className="svg-bloom-bubble" cx="177" cy="99" r="4.4" fill="#F3CCA0" />
          </g>
        )}

        {dripping && <circle className="svg-drip" cx="160" cy="164" r="3.2" fill={liquid} />}

        <path d="M120 170 H200 L214 228 C216 236 210 240 202 240 H118 C110 240 104 236 106 228 Z" fill="rgba(255,255,255,0.66)" stroke="#463125" strokeWidth="2.3" />
        <g clipPath={`url(#${clipId('nel-server')})`}>
          <rect x="98" y={fillY} width="124" height={fillH + 8} fill={liquid} style={{ transition: 'y 0.4s linear, height 0.4s linear' }} />
          <rect x="98" y={fillY} width="124" height={step.hasMilk ? 13 : 4} fill={step.hasMilk ? '#FBF3E2' : crema} opacity="0.92" style={{ transition: 'y 0.4s linear' }} />
          {step.hasIce && (
            <g fill="#FFFFFF" fillOpacity="0.72" stroke="#B6CAD2" strokeWidth="1.4">
              <rect x="126" y="206" width="22" height="22" rx="4" transform="rotate(-10 137 217)" />
              <rect x="158" y="204" width="24" height="24" rx="4" transform="rotate(12 170 216)" />
            </g>
          )}
        </g>
        <SteamCurls show={step.hasSteam} y={74} />
      </svg>
    )
  }

  // 6c. Kyoto ice-drip tower: ice globe -> grounds column -> carafe
  if (coffee.method === 'icedrip') {
    const isSteeping = step.phase === 'extract' && step.isPouring
    const served = step.phase === 'finish' || (step.phase === 'extract' && !step.isPouring)
    const carafeH = Math.round((fillPercent / 100) * 44)
    const carafeY = 234 - carafeH
    const waterH = served ? 0 : isSteeping ? Math.round(40 * (1 - stepProgress)) : 40
    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="冰滴塔低温滴滤实时动态演示">
        <defs>
          <clipPath id={clipId('drip-globe')}>
            <path d="M130 26 H190 C200 40 200 62 184 74 H136 C120 62 120 40 130 26 Z" />
          </clipPath>
          <clipPath id={clipId('drip-carafe')}>
            <path d="M146 182 H174 V192 C190 198 198 212 198 224 C198 232 192 236 184 236 H136 C128 236 122 232 122 224 C122 212 130 198 146 192 Z" />
          </clipPath>
        </defs>

        {/* Wooden stand */}
        <g stroke="#6E4E34" strokeWidth="1.5" fill="#B98C5C">
          <rect x="88" y="18" width="8" height="228" rx="3" />
          <rect x="224" y="18" width="8" height="228" rx="3" />
          <rect x="82" y="12" width="156" height="8" rx="3" />
          <rect x="90" y="76" width="140" height="6" rx="2.5" />
          <rect x="90" y="162" width="140" height="6" rx="2.5" />
          <rect x="74" y="240" width="172" height="11" rx="5" />
        </g>

        {/* Ice water globe */}
        <path d="M130 26 H190 C200 40 200 62 184 74 H136 C120 62 120 40 130 26 Z" fill="rgba(255,255,255,0.7)" stroke="#463125" strokeWidth="2" />
        <g clipPath={`url(#${clipId('drip-globe')})`}>
          <rect x="116" y={74 - waterH} width="88" height={waterH + 2} fill="#BFDCE8" opacity="0.85" style={{ transition: 'y 0.4s linear, height 0.4s linear' }} />
          {waterH > 12 && (
            <g fill="#FFFFFF" fillOpacity="0.85" stroke="#9DBBC7" strokeWidth="1.3">
              <rect x="138" y={70 - waterH} width="16" height="16" rx="3" transform={`rotate(-12 146 ${78 - waterH})`} />
              <rect x="160" y={68 - waterH} width="18" height="18" rx="3" transform={`rotate(10 169 ${77 - waterH})`} />
            </g>
          )}
        </g>
        <rect x="156" y="82" width="8" height="10" rx="2" fill="#C28C4D" stroke="#463125" strokeWidth="1.3" />
        <path d="M164 87 H176" stroke="#C28C4D" strokeWidth="3.4" strokeLinecap="round" />
        {activePour && <circle className="svg-drip" cx="160" cy="96" r="2.8" fill="#7FB1C6" />}

        {/* Grounds column */}
        <rect x="140" y="104" width="40" height="56" rx="5" fill="rgba(255,255,255,0.7)" stroke="#463125" strokeWidth="2" />
        <rect x="143" y="114" width="34" height="40" rx="2" fill="#3E2110" />
        <rect x="143" y="110" width="34" height="4" rx="1.5" fill="#F8EFE0" />
        {isSteeping && (
          <rect x="143" y="114" width="34" height={Math.round(8 + 32 * Math.min(1, stepProgress * 2))} rx="2" fill={liquid} opacity="0.55" />
        )}
        {activePour && step.phase === 'extract' && <circle className="svg-drip" cx="160" cy="172" r="2.8" fill={liquid} />}

        {/* Carafe */}
        <path d="M146 182 H174 V192 C190 198 198 212 198 224 C198 232 192 236 184 236 H136 C128 236 122 232 122 224 C122 212 130 198 146 192 Z" fill="rgba(255,255,255,0.7)" stroke="#463125" strokeWidth="2.2" />
        <g clipPath={`url(#${clipId('drip-carafe')})`}>
          <rect x="118" y={carafeY} width="84" height={carafeH + 6} fill={liquid} style={{ transition: 'y 0.4s linear, height 0.4s linear' }} />
          <rect x="118" y={carafeY} width="84" height="3" fill={crema} opacity="0.7" style={{ transition: 'y 0.4s linear' }} />
        </g>
      </svg>
    )
  }

  // 6d. Clay pot over a small flame (Ethiopian jebena / Mexican olla)
  if (coffee.method === 'claypot') {
    const isPouringOut = step.phase === 'finish'
    // Settling and off-heat steeping share phases with boiling, so the flame follows step ids
    const flame = step.id === 'heat' || step.id === 'boil' || step.id === 'infuse'
    const cupH = isPouringOut ? Math.round(4 + stepProgress * 18) : 0
    return (
      <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="陶壶慢煮实时动态演示">
        <rect x="70" y="242" width="184" height="11" rx="5.5" fill="#C9A87D" stroke="#6E4E34" strokeWidth="1.5" />
        {/* Small clay brazier the pot rests on */}
        <path d="M100 210 H192 L184 242 H108 Z" fill="#B97A50" stroke="#5A341C" strokeWidth="2" strokeLinejoin="round" />
        <path d="M124 242 V232 C124 222 134 218 146 218 C158 218 168 222 168 232 V242 Z" fill="#33201A" />
        {flame && (
          <g transform="translate(58 95) scale(0.62)">
            <path d="M118 236 Q112 222 122 212 Q126 222 130 226 Q132 214 142 206 Q148 218 150 226 Q156 214 164 210 Q170 224 168 236 Z" fill="#D97836" opacity="0.9" />
            <path d="M132 236 Q130 226 142 218 Q152 228 152 236 Z" fill="#F4C262" />
          </g>
        )}

        <g transform={isPouringOut ? 'translate(4 -10) rotate(14 146 180)' : undefined} style={{ transition: 'transform 0.5s ease' }}>
          {/* Handle, long neck, spout and round belly */}
          <path d="M132 104 C98 104, 88 146, 106 166" stroke="#2E1C14" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M176 152 C192 146, 198 130, 208 118" stroke="#3B251B" strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M134 62 H158 L162 120 C186 128 200 150 200 174 C200 200 176 216 146 216 C116 216 92 200 92 174 C92 150 106 128 130 120 Z" fill="#4B3024" stroke="#24150E" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M108 160 C118 150, 174 150, 184 160 M104 174 H188" stroke={accent} strokeWidth="2" fill="none" opacity="0.8" />
          <path d="M112 152 C106 164, 106 182, 114 194" stroke="#8E6A55" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
          <ellipse cx="146" cy="62" rx="13" ry="4" fill={step.isBlooming ? crema : '#1C100A'} stroke="#24150E" strokeWidth="1.8" />
          {step.isBlooming && (
            <g>
              <circle className="svg-bloom-bubble" cx="141" cy="59" r="4" fill="#F3CCA0" />
              <circle className="svg-bloom-bubble" cx="151" cy="58" r="4.6" fill="#F7DAB5" />
            </g>
          )}
        </g>

        {/* Handle-less sini cup */}
        <path d="M214 212 H256 L250 238 C249 241 246 242 243 242 H227 C224 242 221 241 220 238 Z" fill="#FCF9F3" stroke="#463125" strokeWidth="2" strokeLinejoin="round" />
        {cupH > 0 && (
          <g>
            <path d={`M${219 - cupH * 0.12} ${238 - cupH} H${251 + cupH * 0.12} L249 238 H221 Z`} fill={liquid} />
            {activePour && (
              <path className="svg-pour-stream" d="M222 136 Q236 158 235 222" stroke={liquid} strokeWidth="3.4" strokeLinecap="round" fill="none" />
            )}
          </g>
        )}
        <SteamCurls show={step.hasSteam && !isPouringOut} y={50} />
      </svg>
    )
  }

  // 7. Classic Octagonal Moka Pot
  const upperFill = Math.round((fillPercent / 100) * 66)
  return (
    <svg viewBox="0 0 320 270" width="100%" style={{ maxWidth: 340 }} aria-label="摩卡壶萃取实时演示">
      {(step.phase === 'bloom' || step.phase === 'extract') && (
        <ellipse cx="160" cy="244" rx="56" ry="9" fill="#D97836" opacity="0.45" />
      )}

      <polygon
        points="126,158 194,158 214,236 106,236"
        fill="#D7CFC2"
        stroke="#3E2A20"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <line x1="160" y1="158" x2="160" y2="236" stroke="#B7AEA0" strokeWidth="2" />

      <circle cx="186" cy="186" r="5" fill="#C28C4D" stroke="#3E2A20" strokeWidth="1.4" />

      <polygon
        points="108,82 212,82 194,158 126,158"
        fill="#EFE8DC"
        stroke="#3E2A20"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      <rect
        x="128"
        y={154 - upperFill}
        width="64"
        height={upperFill}
        rx="4"
        fill={liquid}
        opacity="0.9"
        style={{ transition: 'y 0.4s linear, height 0.4s linear' }}
      />

      <rect x="155" y="102" width="10" height="54" rx="3" fill="#B7AEA0" stroke="#3E2A20" strokeWidth="1.5" />
      {activePour && (
        <g>
          <path className="svg-pour-stream" d="M155 104 Q142 106 140 124" stroke={crema} strokeWidth="3.2" fill="none" />
          <path className="svg-pour-stream" d="M165 104 Q178 106 180 124" stroke={crema} strokeWidth="3.2" fill="none" />
        </g>
      )}

      <path d="M108 82 L160 58 L212 82 Z" fill="#D7CFC2" stroke="#3E2A20" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="153" y="45" width="14" height="13" rx="4" fill="#2A1D16" />

      <path
        d="M210 92 H234 C244 92 248 100 245 112 L232 152 H202"
        stroke="#2A1D16"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      <SteamCurls show={step.hasSteam} y={56} />
    </svg>
  )
})
