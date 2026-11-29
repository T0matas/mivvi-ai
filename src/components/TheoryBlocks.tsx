import { useState } from 'react'
import { Box, Typography, Skeleton } from '@mui/material'
import { ArrowForward, ArrowDownward, LoopRounded, CheckRounded } from '@mui/icons-material'
import { TheoryDiagram } from '../types'
import { useWikiImage, useCutout, WikiImage } from '../services/wikiImage'
import { cv } from '../theme'

// The pieces of a lesson explanation, drawn in the app's style: a diagram
// (steps, comparison, layers or cycle), a real picture of the topic, key
// terms and short bullet facts.

const label = { fontSize: 11.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' as const }
const tint = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`

export function Diagram({ diagram, color }: { diagram: TheoryDiagram; color: string }) {
  const { kind, items, title } = diagram
  return (
    <Box sx={{ mt: 2, p: { xs: 1.5, sm: 2 }, borderRadius: '18px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
      {title && <Typography sx={{ ...label, color: cv.muted, mb: 1.5 }}>{title}</Typography>}

      {kind === 'steps' && (
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'stretch', gap: 0.75 }}>
          {items.map((it, i) => (
            <Box key={i} sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', gap: 0.75, flex: 1, minWidth: 0 }}>
              <Box sx={{ flex: 1, width: '100%', alignSelf: 'stretch', p: 1.25, borderRadius: '14px', bgcolor: tint(color, 0.1), boxShadow: `inset 0 0 0 1px ${tint(color, 0.25)}` }}>
                {!!it.icons?.length && <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}><IconCircle icons={it.icons} color={color} shade={i} size={60} /></Box>}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box component="span" sx={{ width: 20, height: 20, borderRadius: '7px', bgcolor: color, color: '#1d2742', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{i + 1}</Box>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 650, lineHeight: 1.25 }}>{it.label}</Typography>
                </Box>
                {it.text && <Typography sx={{ fontSize: 12.5, color: cv.muted, mt: 0.5, lineHeight: 1.4 }}>{it.text}</Typography>}
              </Box>
              {i < items.length - 1 && (
                <Box sx={{ color: cv.faint, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <ArrowForward sx={{ fontSize: 16, display: { xs: 'none', sm: 'block' } }} />
                  <ArrowDownward sx={{ fontSize: 16, display: { xs: 'block', sm: 'none' } }} />
                </Box>
              )}
            </Box>
          ))}
        </Box>
      )}

      {kind === 'compare' && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(${Math.min(items.length, 3)}, 1fr)` }, gap: 1 }}>
          {items.map((it, i) => (
            <Box key={i} sx={{ p: 1.5, borderRadius: '14px', bgcolor: i % 2 ? 'rgba(255,255,255,.03)' : tint(color, 0.1), boxShadow: `inset 0 0 0 1px ${i % 2 ? cv.border : tint(color, 0.25)}` }}>
              {!!it.icons?.length && <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}><IconCircle icons={it.icons} color={color} shade={i} size={72} /></Box>}
              <Typography sx={{ fontFamily: cv.display, fontSize: 15, fontWeight: 700, textAlign: it.icons?.length ? 'center' : 'left' }}>{it.label}</Typography>
              {it.text && <Typography sx={{ fontSize: 13, color: '#cfcfd4', mt: 0.5, lineHeight: 1.45 }}>{it.text}</Typography>}
            </Box>
          ))}
        </Box>
      )}

      {kind === 'layers' && (
        <Box sx={{ display: 'grid', gap: 0.5 }}>
          {items.map((it, i) => (
            <Box key={i} sx={{ mx: { sm: `${i * 14}px` }, display: 'flex', alignItems: it.icons?.length ? 'center' : 'baseline', gap: 1.25, p: '10px 14px', borderRadius: '12px', bgcolor: tint(color, 0.08 + (i / Math.max(1, items.length - 1)) * 0.22) }}>
              {!!it.icons?.length && <Box sx={{ flexShrink: 0, display: 'flex' }}><IconCircle icons={it.icons.slice(0, 2)} color={color} shade={i} size={40} /></Box>}
              <Typography sx={{ fontSize: 13.5, fontWeight: 700, minWidth: { sm: 120 } }}>{it.label}</Typography>
              {it.text && <Typography sx={{ fontSize: 12.5, color: '#d0d0d5', lineHeight: 1.4 }}>{it.text}</Typography>}
            </Box>
          ))}
        </Box>
      )}

      {kind === 'stack' && <StackDiagram items={items} color={color} />}

      {kind === 'groups' && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: { xs: 2, sm: 3 }, py: 1 }}>
          {items.map((it, i) => (
            <Box key={i} sx={{ width: 132, display: 'grid', justifyItems: 'center', textAlign: 'center' }}>
              {!!it.icons?.length && <IconCircle icons={it.icons} color={color} shade={i} size={104} />}
              <Typography sx={{ fontFamily: cv.display, fontSize: 15, fontWeight: 700, mt: 1, lineHeight: 1.2 }}>{it.label}</Typography>
              {it.text && <Typography sx={{ fontSize: 12.5, color: cv.muted, mt: 0.25, lineHeight: 1.35 }}>{it.text}</Typography>}
            </Box>
          ))}
        </Box>
      )}

      {kind === 'cycle' && (
        <Box sx={{ position: 'relative', display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 1 }}>
          {items.map((it, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1, p: 1.25, borderRadius: '14px', bgcolor: 'rgba(255,255,255,.03)', boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
              {it.icons?.length
                ? <Box sx={{ position: 'relative', flexShrink: 0, display: 'flex' }}><IconCircle icons={it.icons.slice(0, 2)} color={color} shade={i} size={46} /><Box component="span" sx={{ position: 'absolute', right: -4, top: -4, width: 18, height: 18, borderRadius: '50%', bgcolor: color, color: '#1d2742', fontSize: 10, fontWeight: 800, display: 'grid', placeItems: 'center' }}>{i + 1}</Box></Box>
                : <Box component="span" sx={{ width: 22, height: 22, borderRadius: '50%', bgcolor: color, color: '#1d2742', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{i + 1}</Box>}
              <Box>
                <Typography sx={{ fontSize: 13.5, fontWeight: 650 }}>{it.label}</Typography>
                {it.text && <Typography sx={{ fontSize: 12.5, color: cv.muted, mt: 0.25, lineHeight: 1.4 }}>{it.text}</Typography>}
              </Box>
            </Box>
          ))}
          <Box sx={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, color: cv.faint, fontSize: 12 }}>
            <LoopRounded sx={{ fontSize: 16 }} />e o ciclo recomeça
          </Box>
        </Box>
      )}
    </Box>
  )
}

/** The main picture of a Wikipedia article about the section's idea: no frame and no caption,
 *  and without its background when it's a plain one (an object on white). */
export function TopicImage(props: { query?: string; hideTitle?: boolean; /** Already chosen (see useUniqueImages): undefined = still looking, null = none. */ image?: WikiImage | null }) {
  const chosen = 'image' in props
  const looked = useWikiImage(chosen ? undefined : props.query)
  const img = chosen ? props.image : looked
  const cut = useCutout(img?.src || undefined)
  if (img === null) return null
  const ready = img && cut !== undefined
  return (
    <Box component="figure" sx={{ m: 0, mt: 2, display: 'grid', placeItems: 'center', minHeight: { xs: 150, sm: 190 } }}>
      {!ready ? (
        <Skeleton variant="rounded" animation="wave" sx={{ width: '100%', height: { xs: 150, sm: 190 }, borderRadius: '18px', bgcolor: '#1f1f1f' }} />
      ) : (
        <Box component="img" src={cut || img.src} alt={img.title} referrerPolicy="no-referrer"
          sx={{ display: 'block', maxWidth: '100%', maxHeight: { xs: 190, sm: 240 }, objectFit: 'contain',
            // A cut-out object floats with a soft shadow; a photo keeps rounded corners.
            ...(cut ? { filter: 'drop-shadow(0 10px 22px rgba(0,0,0,.5))' } : { borderRadius: '16px' }),
            animation: 'thImg .5s ease both', '@keyframes thImg': { from: { opacity: 0, transform: 'scale(.97)' } } }} />
      )}
    </Box>
  )
}

export function Points({ points, color }: { points: string[]; color: string }) {
  return (
    <Box component="ul" sx={{ m: 0, mt: 1.5, p: 0, listStyle: 'none', display: 'grid', gap: 0.75 }}>
      {points.map((p, i) => (
        <Box component="li" key={i} sx={{ display: 'flex', gap: 1, fontSize: 14.5, lineHeight: 1.5, color: '#dcdce0' }}>
          <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: color, mt: '9px', flexShrink: 0 }} />
          <span>{p.replace(/\*\*/g, '')}</span>
        </Box>
      ))}
    </Box>
  )
}

export function Terms({ terms, color }: { terms: { term: string; meaning: string }[]; color: string }) {
  return (
    <Box sx={{ mt: 1.75, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 0.75 }}>
      {terms.map((t, i) => (
        <Box key={i} sx={{ p: '10px 12px', borderRadius: '12px', bgcolor: 'rgba(255,255,255,.03)', boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <CheckRounded sx={{ fontSize: 14, color }} />
            <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{t.term}</Typography>
          </Box>
          <Typography sx={{ fontSize: 12.5, color: cv.muted, mt: 0.25, lineHeight: 1.4 }}>{t.meaning}</Typography>
        </Box>
      ))}
    </Box>
  )
}

// ── Illustrated diagrams ─────────────────────────────────────────────────────

/** A shade of the subject colour: 0 = the colour itself, higher = darker. */
function shade(hex: string, step: number) {
  const n = parseInt(hex.slice(1), 16)
  const k = Math.max(0.45, 1 - step * 0.16)
  const c = (v: number) => Math.round(v * k).toString(16).padStart(2, '0')
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`
}

/**
 * A real drawing for an emoji: Google's open-source Noto illustrations
 * (served by Google Fonts), so a 🌋 becomes a coloured drawing of a volcano.
 * If a drawing can't load, the emoji itself is shown.
 */
export function Drawing({ emoji, size, sx }: { emoji: string; size: number; sx?: object }) {
  const code = [...emoji].map((c) => c.codePointAt(0)!.toString(16)).filter((h) => h !== 'fe0f').join('_')
  const [failed, setFailed] = useState(false)
  if (failed || !code) return <Box component="span" sx={{ fontSize: size * 0.85, lineHeight: 1, display: 'inline-block', ...sx }}>{emoji}</Box>
  return <Box component="img" src={`https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/emoji.svg`} alt="" loading="lazy" onError={() => setFailed(true)}
    sx={{ width: size, height: size, display: 'block', filter: 'drop-shadow(0 6px 12px rgba(0,0,0,.35))', ...sx }} />
}

/** A little group of drawings, loosely arranged like a sketch (no frame around them). */
function IconCircle({ icons, size }: { icons: string[]; color?: string; shade?: number; size: number }) {
  const list = icons.slice(0, 4)
  if (list.length === 1) return <Box sx={{ width: size, height: size, display: 'grid', placeItems: 'center' }}><Drawing emoji={list[0]} size={size * 0.9} /></Box>
  // Positions (in % of the box) and a small tilt, so they look placed by hand.
  const layout: [number, number, number][] = list.length === 2 ? [[28, 50, -6], [72, 50, 5]] : list.length === 3 ? [[50, 30, 0], [26, 70, -7], [74, 70, 6]] : [[28, 28, -6], [72, 28, 5], [28, 72, 4], [72, 72, -5]]
  const d = size * (list.length === 2 ? 0.52 : 0.46)
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {list.map((ic, i) => (
        <Drawing key={i} emoji={ic} size={d} sx={{ position: 'absolute', left: `calc(${layout[i][0]}% - ${d / 2}px)`, top: `calc(${layout[i][1]}% - ${d / 2}px)`, transform: `rotate(${layout[i][2]}deg)` }} />
      ))}
    </Box>
  )
}

/**
 * A building in levels: 3D layers stacked bottom-up (1 at the bottom), each
 * with an arrow to its circle of icons — e.g. the floors of a warehouse and
 * what is kept on each one.
 */
function StackDiagram({ items, color }: { items: TheoryDiagram['items']; color: string }) {
  const n = items.length
  const H = 66, RY = 16, X = 30, W = 250
  const GAP = 104, R = 46 // the circles get their own column, spaced so they never touch
  const height = Math.max(n * H + RY + 60, n * GAP + 16)
  const TOP = Math.max(30, (height - n * H) / 2)
  const circlesTop = (height - n * GAP) / 2
  const groupX = 486
  return (
    <svg viewBox={`0 0 600 ${height}`} width="100%" style={{ display: 'block', maxWidth: 620, margin: '0 auto' }} role="img" aria-label={items.map((it, i) => `${i + 1}. ${it.label}`).join(', ')}>
      <defs>
        <marker id="stackArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#e4e4e7" /></marker>
      </defs>
      {items.map((it, i) => {
        // i = 0 is the bottom layer; drawn from the top down so lower layers sit behind.
        const level = n - 1 - i
        const y = TOP + level * H
        const fill = shade(color, i * 0.7)
        const side = shade(color, i * 0.7 + 1.2)
        const cy = y + H / 2
        const gy = circlesTop + level * GAP + GAP / 2
        return (
          <g key={i}>
            {/* body + bottom curve */}
            <path d={`M${X} ${y} L${X} ${y + H} A${W / 2} ${RY} 0 0 0 ${X + W} ${y + H} L${X + W} ${y} Z`} fill={side} />
            <path d={`M${X} ${y} L${X} ${y + H} A${W / 2} ${RY} 0 0 0 ${X + W / 2} ${y + H + RY} L${X + W / 2} ${y + RY} A${W / 2} ${RY} 0 0 1 ${X} ${y}`} fill={fill} />
            <text x={X + W / 2} y={cy + 8} textAnchor="middle" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="800" fontSize="24" fill="#141414">{i + 1}</text>
            <text x={X + W / 2} y={cy + 28} textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="13" fill="#1d1d1f">{it.label.slice(0, 22)}</text>
            {/* arrow to the group */}
            <line x1={X + W + 10} y1={cy + 6} x2={groupX - R - 10} y2={gy} stroke="#e4e4e7" strokeWidth="3" markerEnd="url(#stackArrow)" />
            {it.icons?.length ? (
              <g transform={`translate(${groupX - R} ${gy - R})`}><foreignObject width={R * 2} height={R * 2}><IconCircle icons={it.icons} color={color} shade={i} size={R * 2} /></foreignObject></g>
            ) : (
              <text x={groupX - R} y={gy + 5} fontFamily="Inter, sans-serif" fontSize="14" fill="#d4d4d8">{(it.text || '').slice(0, 30)}</text>
            )}
          </g>
        )
      })}
      {/* lid of the stack */}
      <ellipse cx={X + W / 2} cy={TOP} rx={W / 2} ry={RY} fill={shade(color, (n - 1) * 0.7)} />
      <ellipse cx={X + W / 2} cy={TOP} rx={W / 2 - 1} ry={RY - 1} fill="rgba(255,255,255,.18)" />
    </svg>
  )
}

