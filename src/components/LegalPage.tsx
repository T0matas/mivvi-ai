import { ReactNode, useEffect } from 'react'
import { Box, Typography } from '@mui/material'
import { ChevronLeftRounded } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { soundManager } from '../utils/soundEffects'
import { cv } from '../theme'

// The shared layout of the public legal pages (privacy policy, terms of
// service): a back button, the title, the version and readable text.

export const CONTACT = 'mivviai@gmail.com'

export const H2 = ({ children }: { children: ReactNode }) => (
  <Typography component="h2" sx={{ fontFamily: cv.display, fontSize: 18, fontWeight: 700, letterSpacing: '-0.015em', mt: 4.5, mb: 1.25 }}>{children}</Typography>
)
export const P = ({ children }: { children: ReactNode }) => (
  <Typography sx={{ fontSize: 15, lineHeight: 1.75, color: '#c4c4c9', '& + &': { mt: 1.5 } }}>{children}</Typography>
)
export const List = ({ items }: { items: ReactNode[] }) => (
  <Box component="ul" sx={{ m: 0, mt: 1.25, mb: 1.5, p: 0, listStyle: 'none', display: 'grid', gap: 0.75 }}>
    {items.map((it, i) => (
      <Box component="li" key={i} sx={{ display: 'flex', gap: 1.25, fontSize: 15, lineHeight: 1.7, color: '#c4c4c9' }}>
        <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cv.accent, mt: '11px', flexShrink: 0 }} />
        <span>{it}</span>
      </Box>
    ))}
  </Box>
)
export const B = ({ children }: { children: ReactNode }) => <Box component="strong" sx={{ color: cv.text, fontWeight: 600 }}>{children}</Box>
export const Mail = () => <Box component="a" href={`mailto:${CONTACT}`} sx={{ color: cv.accent, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{CONTACT}</Box>

export default function LegalPage({ title, version, children }: { title: string; version: string; children: ReactNode }) {
  const navigate = useNavigate()
  useEffect(() => {
    const before = document.title
    document.title = `${title} · Mivvi`
    window.scrollTo(0, 0)
    return () => { document.title = before }
  }, [title])
  const back = () => {
    soundManager.playBack()
    if (window.history.length > 1) navigate(-1)
    else navigate('/welcome')
  }

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: cv.bg, color: cv.text, textAlign: 'left' }}>
      <Box component="article" sx={{ maxWidth: 680, mx: 'auto', px: { xs: 2.5, sm: 3 }, pt: 'calc(24px + env(safe-area-inset-top, 0px))', pb: 10, boxSizing: 'border-box' }}>
        <Box component="button" onClick={back} aria-label="Voltar"
          sx={{ width: 40, height: 40, border: 0, borderRadius: '50%', bgcolor: 'transparent', boxShadow: `inset 0 0 0 1px ${cv.borderStrong}`, color: cv.text, display: 'grid', placeItems: 'center', cursor: 'pointer', '&:hover': { bgcolor: cv.surface } }}>
          <ChevronLeftRounded sx={{ fontSize: 22 }} />
        </Box>

        <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: { xs: 28, sm: 32 }, fontWeight: 700, letterSpacing: '-0.035em', mt: 3 }}>{title}</Typography>
        <Typography sx={{ fontSize: 13.5, color: cv.muted, mt: 0.75 }}>Versão {version}</Typography>

        {children}
      </Box>
    </Box>
  )
}
