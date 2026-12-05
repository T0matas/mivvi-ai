import { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, useEffect } from 'react'
import { Box, Dialog, Typography, CircularProgress } from '@mui/material'
import { CheckRounded, ChevronRightRounded } from '@mui/icons-material'
import Mascot from './Mascot'
import { soundManager } from '../utils/soundEffects'
import { cv } from '../theme'

// The app's shared building blocks, so every screen looks the same: settings
// sections and rows (grey tile + white icon, title, muted text), the green
// switch, pill buttons, the confirm dialog, a text field, the toast, empty
// states and the loading spinner. Flat cards, hairline borders, no glows.

const rise = (delay: number) => ({ animation: `uiIn .45s cubic-bezier(.22,1,.36,1) ${delay}s both`, '@keyframes uiIn': { from: { opacity: 0, transform: 'translateY(10px)' } } })

// ── Sections and rows ───────────────────────────────────────────────────────

/** A titled card that holds rows. */
export function Section({ title, action, children, delay = 0, sx }: { title?: ReactNode; action?: ReactNode; children: ReactNode; delay?: number; sx?: object }) {
  return (
    <Box sx={{ mt: 4, ...rise(delay), ...sx }}>
      {(title || action) && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5 }}>
          <Typography component="h2" sx={{ fontSize: 15, fontWeight: 600 }}>{title}</Typography>
          {action}
        </Box>
      )}
      <Card>{children}</Card>
    </Box>
  )
}

export function Card({ children, sx }: { children: ReactNode; sx?: object }) {
  return <Box sx={{ bgcolor: cv.paper, borderRadius: '22px', boxShadow: `inset 0 0 0 1px ${cv.border}`, overflow: 'hidden', ...sx }}>{children}</Box>
}

/** The grey square with a white icon used at the start of rows. */
export function IconTile({ children, size = 36 }: { children: ReactNode; size?: number }) {
  return <Box sx={{ width: size, height: size, borderRadius: `${Math.round(size * 0.31)}px`, bgcolor: cv.surface, color: cv.text, display: 'grid', placeItems: 'center', flexShrink: 0, '& svg': { fontSize: Math.round(size * 0.53) } }}>{children}</Box>
}

interface RowProps {
  icon?: ReactNode
  title: ReactNode
  detail?: ReactNode
  /** The first row of a card has no line above it. */
  first?: boolean
  /** Makes the whole row a button (with a chevron unless it has its own control). */
  onClick?: () => void
  /** A control on the right (a switch, a pill button…). */
  children?: ReactNode
  danger?: boolean
  role?: string
  ariaChecked?: boolean
}

export function SettingsRow({ icon, title, detail, first, onClick, children, danger, role, ariaChecked }: RowProps) {
  const inner = (
    <>
      {icon && <IconTile>{icon}</IconTile>}
      <Box sx={{ flex: 1, minWidth: 160 }}>
        <Typography component="div" sx={{ fontSize: 14.5, fontWeight: 600, color: danger ? cv.coral : cv.text }}>{title}</Typography>
        {detail && <Typography component="div" sx={{ fontSize: 13, color: cv.muted, mt: 0.25, lineHeight: 1.5 }}>{detail}</Typography>}
      </Box>
      {children ?? (onClick ? <ChevronRightRounded sx={{ fontSize: 22, color: cv.muted, flexShrink: 0 }} /> : null)}
    </>
  )
  const line = first ? 0 : `1px solid ${cv.border}`
  if (!onClick) {
    return <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, px: 2.25, py: 1.75, borderTop: line, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>{inner}</Box>
  }
  return (
    <Box component="button" role={role} aria-checked={ariaChecked} onClick={onClick}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.75, px: 2.25, py: 1.75, width: '100%', border: 0, borderTop: line, bgcolor: 'transparent', color: 'inherit', font: 'inherit', textAlign: 'left', cursor: 'pointer', transition: 'background-color .15s', '&:hover': { bgcolor: 'rgba(255,255,255,.03)' } }}>
      {inner}
    </Box>
  )
}

// ── Controls ────────────────────────────────────────────────────────────────

/** The green switch. Pass onToggle to make it a button; leave it out when the whole row is the button. */
export function Switch({ on, onToggle, label }: { on: boolean; onToggle?: () => void; label?: string }) {
  const track = (
    <Box component="span" sx={{ position: 'relative', display: 'block', width: 46, height: 28, borderRadius: 999, bgcolor: on ? cv.green : cv.surfaceHover, transition: 'background-color .2s', flexShrink: 0 }}>
      <Box component="span" sx={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: '50%', bgcolor: '#fff', transition: 'left .2s cubic-bezier(.22,1,.36,1)' }} />
    </Box>
  )
  if (!onToggle) return track
  return (
    <Box component="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} sx={{ p: 0, border: 0, bgcolor: 'transparent', borderRadius: 999, cursor: 'pointer', flexShrink: 0 }}>{track}</Box>
  )
}

type PillVariant = 'primary' | 'outline' | 'danger' | 'quiet'
interface PillProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  variant?: PillVariant
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  loading?: boolean
  sx?: object
}

/** The app's pill button: white (primary), outlined, red outline (danger) or plain text (quiet). */
export function Pill({ variant = 'outline', size = 'md', icon, loading, children, sx, disabled, ...rest }: PillProps) {
  const h = size === 'sm' ? 34 : size === 'lg' ? 46 : 40
  const look: Record<PillVariant, object> = {
    primary: { bgcolor: '#fff', color: '#0d0d0d', '&:hover:not(:disabled)': { bgcolor: '#e6e6e6' } },
    outline: { bgcolor: 'transparent', color: cv.text, boxShadow: `inset 0 0 0 1px ${cv.borderStrong}`, '&:hover:not(:disabled)': { bgcolor: 'rgba(255,255,255,.05)' } },
    danger: { bgcolor: 'transparent', color: cv.coral, boxShadow: 'inset 0 0 0 1px rgba(255,159,136,.4)', '&:hover:not(:disabled)': { bgcolor: 'rgba(255,159,136,.08)' } },
    quiet: { bgcolor: 'transparent', color: cv.muted, '&:hover:not(:disabled)': { color: cv.text, bgcolor: 'rgba(255,255,255,.04)' } },
  }
  return (
    <Box component="button" disabled={disabled || loading} {...rest}
      sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.75, height: h, px: size === 'sm' ? 1.5 : size === 'lg' ? 2.75 : 2, border: 0, borderRadius: 999,
        font: 'inherit', fontSize: size === 'sm' ? 13.5 : size === 'lg' ? 15 : 14.5, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer', flexShrink: 0,
        transition: 'background-color .15s, transform .15s', '&:active:not(:disabled)': { transform: 'scale(.98)' },
        '&:disabled': { opacity: 0.45, cursor: 'default' }, '& svg': { fontSize: size === 'sm' ? 16 : 18 }, ...look[variant], ...sx }}>
      {loading ? <CircularProgress size={15} sx={{ color: 'currentColor' }} /> : icon}{children}
    </Box>
  )
}

/** The app's text field: dark, rounded, a brighter border while typing. */
export function TextInput({ error, sx, ...rest }: InputHTMLAttributes<HTMLInputElement> & { error?: string; sx?: object }) {
  return (
    <Box>
      <Box component="input" {...rest}
        sx={{ width: '100%', boxSizing: 'border-box', height: 46, px: 1.75, border: 0, borderRadius: '14px', outline: 'none', bgcolor: cv.paper, color: cv.text, font: 'inherit', fontSize: 15,
          boxShadow: `inset 0 0 0 1px ${error ? 'rgba(255,159,136,.6)' : cv.borderStrong}`, transition: 'box-shadow .15s',
          '&:focus': { boxShadow: `inset 0 0 0 1.5px ${error ? cv.coral : 'rgba(255,255,255,.5)'}` }, '&::placeholder': { color: cv.faint }, ...sx }} />
      {error && <Typography sx={{ fontSize: 12.5, color: cv.coral, mt: 0.75 }}>{error}</Typography>}
    </Box>
  )
}

// ── Dialog ──────────────────────────────────────────────────────────────────

interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  message?: ReactNode
  /** Extra content between the message and the buttons (e.g. a text field). */
  children?: ReactNode
  confirmLabel?: ReactNode
  confirmIcon?: ReactNode
  cancelLabel?: ReactNode
  /** The confirm button is red (deleting, leaving…) and "cancel" is the white one; otherwise confirm is white. */
  danger?: boolean
  /** Only one button (an "OK" message). */
  single?: boolean
  mood?: 'idle' | 'happy' | 'sad' | 'thinking'
  outfit?: string
  busy?: boolean
  zIndex?: number
  onConfirm: () => void
  onClose: () => void
}

/** The app's dialog: Mivvi beside the title, one plain line, the choices as pills (the safe one is white). */
export function ConfirmDialog({ open, title, message, children, confirmLabel = 'Confirmar', confirmIcon, cancelLabel = 'Cancelar', danger, single, mood = 'idle', outfit, busy, zIndex, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth sx={zIndex ? { zIndex } : undefined}
      PaperProps={{ sx: { bgcolor: '#1c1c1c', borderRadius: '24px', color: cv.text, m: 2, p: 2.5, textAlign: 'left', backgroundImage: 'none', boxShadow: `inset 0 0 0 1px ${cv.border}, 0 24px 60px rgba(0,0,0,.55)`,
        animation: 'uiDlg .28s cubic-bezier(.22,1,.36,1) both', '@keyframes uiDlg': { from: { opacity: 0, transform: 'translateY(10px)' } } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: cv.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <Mascot size={34} mood={mood} outfit={outfit} animated={false} />
        </Box>
        <Typography sx={{ fontFamily: cv.display, fontSize: 19, fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.25 }}>{title}</Typography>
      </Box>
      {message && <Typography component="div" sx={{ fontSize: 14.5, color: cv.muted, mt: 1.5, lineHeight: 1.55 }}>{message}</Typography>}
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2.5 }}>
        {single ? (
          <Pill variant="primary" autoFocus onClick={() => { soundManager.playClick(); onConfirm() }}>{confirmLabel}</Pill>
        ) : danger ? (
          <>
            <Pill variant="quiet" loading={busy} icon={confirmIcon} onClick={() => { soundManager.playBack(); onConfirm() }} sx={{ color: cv.coral, '&:hover:not(:disabled)': { bgcolor: 'rgba(255,159,136,.08)', color: cv.coral } }}>{confirmLabel}</Pill>
            <Pill variant="primary" autoFocus onClick={() => { soundManager.playClick(); onClose() }}>{cancelLabel}</Pill>
          </>
        ) : (
          <>
            <Pill variant="quiet" onClick={() => { soundManager.playBack(); onClose() }}>{cancelLabel}</Pill>
            <Pill variant="primary" loading={busy} icon={confirmIcon} onClick={onConfirm}>{confirmLabel}</Pill>
          </>
        )}
      </Box>
    </Dialog>
  )
}

// ── Feedback ────────────────────────────────────────────────────────────────

/** A short confirmation at the bottom of the screen, above the navigation. Clears itself. */
export function Toast({ message, onDone, ms = 2500 }: { message: string; onDone: () => void; ms?: number }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, ms)
    return () => clearTimeout(t)
  }, [message, ms, onDone])
  if (!message) return null
  return (
    <Box role="status" sx={{ position: 'fixed', left: '50%', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)', zIndex: 1400, display: 'inline-flex', alignItems: 'center', gap: 1, px: 2, py: 1.25, maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', borderRadius: 999, bgcolor: '#2a2a2a', boxShadow: '0 10px 30px rgba(0,0,0,.4)', color: cv.text, fontSize: 14, animation: 'uiToast .3s ease both', '@keyframes uiToast': { from: { opacity: 0, transform: 'translate(-50%, 8px)' } } }}>
      <CheckRounded sx={{ fontSize: 18, color: cv.green, flexShrink: 0 }} />
      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{message}</Box>
    </Box>
  )
}

/** Nothing here yet: Mivvi, one title, one line and (optionally) what to do. */
export function EmptyState({ title, text, action, mood = 'happy', compact, card = true, children }: { title: ReactNode; text?: ReactNode; action?: ReactNode; mood?: 'happy' | 'thinking' | 'sad' | 'idle'; compact?: boolean; card?: boolean; children?: ReactNode }) {
  return (
    <Box sx={{ p: compact ? { xs: 2.5, sm: 3 } : { xs: 3, sm: 5 }, display: 'grid', justifyItems: 'center', textAlign: 'center',
      ...(card ? { bgcolor: cv.paper, borderRadius: compact ? '22px' : '28px', boxShadow: `inset 0 0 0 1px ${cv.border}` } : {}), ...rise(0.05) }}>
      <Mascot size={compact ? 56 : 78} mood={mood} animated={!compact} />
      <Typography sx={{ fontFamily: cv.display, fontSize: compact ? 16 : 20, fontWeight: 700, mt: compact ? 1.25 : 2, letterSpacing: '-0.01em' }}>{title}</Typography>
      {text && <Typography component="div" sx={{ color: cv.muted, fontSize: compact ? 13.5 : 14.5, mt: 0.75, maxWidth: 380, lineHeight: 1.5 }}>{text}</Typography>}
      {children}
      {action && <Box sx={{ mt: compact ? 1.75 : 2.5 }}>{action}</Box>}
    </Box>
  )
}

/** Waiting for something: a small, muted spinner, centred. */
export function Loading({ label, sx }: { label?: string; sx?: object }) {
  return (
    <Box role="status" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.25, py: 4, color: cv.muted, fontSize: 14, ...sx }}>
      <CircularProgress size={18} thickness={5} sx={{ color: cv.muted }} />{label}
    </Box>
  )
}
