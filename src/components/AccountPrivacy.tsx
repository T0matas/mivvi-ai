import { Box, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut, User } from 'firebase/auth'
import { DownloadRounded, RefreshRounded, DeleteOutlineRounded, AccountCircleRounded, VolumeUpRounded, SchoolRounded, ShieldRounded, DescriptionRounded, LogoutRounded } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { auth } from '../firebase'
import { UserProfile, UserProgress } from '../types'
import { YEARS, isSecondary, courseInfo } from '../data/ptCurriculum'
import SchoolYearDialog from './SchoolYearDialog'
import { soundManager } from '../utils/soundEffects'
import LoginButtons from './LoginButtons'
import Mascot from './Mascot'
import { Section, SettingsRow, Switch, Pill, ConfirmDialog, Toast } from './ui'
import { cv } from '../theme'

// Account & privacy: who is signed in, the school settings the lessons depend
// on, preferences, the privacy policy and terms, and the student's controls
// over their data (download, rebuild plans, delete all).

interface AccountPrivacyProps {
    userProfile: UserProfile
    userProgress: UserProgress
    onUpdateProfile?: (updates: Partial<UserProfile>) => void
}

const MIVVI_KEY = /^(mivvi_|userProfile$)/

export default function AccountPrivacy({ userProfile, onUpdateProfile }: AccountPrivacyProps) {
    const [user, setUser] = useState<User | null>(auth.currentUser)
    const [sound, setSound] = useState(soundManager.isEnabled())
    const [confirm, setConfirm] = useState<null | 'signout' | 'delete'>(null)
    const [done, setDone] = useState('')
    const [yearOpen, setYearOpen] = useState(false)
    const navigate = useNavigate()
    const clearDone = useCallback(() => setDone(''), [])

    useEffect(() => onAuthStateChanged(auth, setUser), [])

    // ── Data controls ──
    const download = () => {
        const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), account: user ? { name: user.displayName, email: user.email } : null }
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i)!
            if (!MIVVI_KEY.test(k)) continue
            try { data[k] = JSON.parse(localStorage.getItem(k) || 'null') } catch { data[k] = localStorage.getItem(k) }
        }
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
        const a = document.createElement('a')
        a.href = url
        a.download = `mivvi-dados-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
        setDone('Os teus dados foram descarregados.')
    }
    const resetPlans = () => {
        Object.keys(localStorage).filter((k) => k.startsWith('mivvi_plan_')).forEach((k) => localStorage.removeItem(k))
        soundManager.playClick()
        setDone('Os planos vão ser refeitos quando abrires cada disciplina.')
    }
    const leave = async (wipe: boolean) => {
        try { await signOut(auth) } catch { /* not signed in */ }
        const keys = Object.keys(localStorage).filter((k) => (wipe ? MIVVI_KEY.test(k) : ['mivvi_userProfile', 'mivvi_userProgress', 'mivvi_selectedSubject', 'mivvi_recentSubjects', 'mivvi_lastActivity', 'userProfile'].includes(k)))
        keys.forEach((k) => localStorage.removeItem(k))
        window.location.href = '/welcome'
    }
    const open = (path: string) => { soundManager.playClick(); navigate(path) }

    const n = YEARS.find((y) => y.value === userProfile.schoolYear)?.n
    const rise = (d: number) => ({ animation: `apIn .45s cubic-bezier(.22,1,.36,1) ${d}s both`, '@keyframes apIn': { from: { opacity: 0, transform: 'translateY(10px)' } } })

    return (
        <Box component="div" sx={{ maxWidth: 720, mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2.5, sm: 4 }, pb: 4, boxSizing: 'border-box', textAlign: 'left', color: cv.text }}>
            <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: { xs: 26, sm: 30 }, fontWeight: 700, letterSpacing: '-0.03em', ...rise(0) }}>Conta e privacidade</Typography>
            <Typography sx={{ color: cv.muted, fontSize: 15, mt: 0.75, ...rise(0.04) }}>Gere a tua conta, o que o Mivvi sabe sobre ti e os teus dados.</Typography>

            {/* Account */}
            <Section title="Conta" delay={0.06}>
                {user ? (
                    <SettingsRow first icon={user.photoURL ? <Box component="img" src={user.photoURL} alt="" referrerPolicy="no-referrer" sx={{ width: 36, height: 36, borderRadius: '11px' }} /> : <AccountCircleRounded />}
                        title={user.displayName || userProfile.name || 'A tua conta'}
                        detail={<>{user.email} · <Box component="span" sx={{ color: cv.green }}>ligada com Google</Box></>}>
                        <Pill size="sm" onClick={() => setConfirm('signout')}>Terminar sessão</Pill>
                    </SettingsRow>
                ) : (
                    <Box sx={{ p: 2.25 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
                            <Box sx={{ width: 36, height: 36, borderRadius: '11px', bgcolor: cv.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}><Mascot size={28} animated={false} /></Box>
                            <Box>
                                <Typography sx={{ fontSize: 14.5, fontWeight: 600 }}>Estás a usar o Mivvi sem conta</Typography>
                                <Typography sx={{ fontSize: 13, color: cv.muted, mt: 0.25, lineHeight: 1.5 }}>O teu progresso só existe neste dispositivo. Cria uma conta para não o perderes.</Typography>
                            </Box>
                        </Box>
                        <Box sx={{ mt: 2, maxWidth: 360 }}>
                            <LoginButtons onSuccess={({ user: u }: { user?: User }) => {
                                soundManager.playSuccess()
                                if (u && !userProfile.name && u.displayName) onUpdateProfile?.({ name: u.displayName.split(' ')[0], uid: u.uid })
                                else if (u) onUpdateProfile?.({ uid: u.uid })
                                setDone('Conta ligada. O teu progresso foi mantido.')
                            }} onError={() => soundManager.playError()} />
                        </Box>
                    </Box>
                )}
            </Section>

            {/* School */}
            <Section title="Estudos" delay={0.1}>
                <SettingsRow first icon={<SchoolRounded />} title="Ano escolar"
                    detail={`${n ? `${n}.º ano` : 'Sem ano'}${isSecondary(userProfile.schoolYear) && courseInfo(userProfile.course) ? ` · ${courseInfo(userProfile.course)!.name}` : ''}. As lições seguem o programa deste ano.`}>
                    <Pill size="sm" onClick={() => { soundManager.playClick(); setYearOpen(true) }}>Mudar ano</Pill>
                </SettingsRow>
            </Section>
            <SchoolYearDialog open={yearOpen} profile={userProfile} onClose={() => setYearOpen(false)}
                onSave={(u) => { onUpdateProfile?.(u); setYearOpen(false); setDone('Ano escolar atualizado.') }} />

            {/* Preferences */}
            <Section title="Preferências" delay={0.14}>
                <SettingsRow first icon={<VolumeUpRounded />} title="Sons" detail="Efeitos ao responder e navegar."
                    role="switch" ariaChecked={sound} onClick={() => { const on = soundManager.toggleSound(); setSound(on); if (on) soundManager.playClick() }}>
                    <Switch on={sound} />
                </SettingsRow>
            </Section>

            {/* Privacy policy and terms: each opens its own page */}
            <Section title="Privacidade e termos" delay={0.18}>
                <SettingsRow first icon={<ShieldRounded />} title="Política de privacidade" onClick={() => open('/privacidade')}
                    detail="Que dados recolhemos, para que os usamos e os teus direitos. Não vendemos os teus dados nem mostramos anúncios." />
                <SettingsRow icon={<DescriptionRounded />} title="Termos de serviço" onClick={() => open('/termos')}
                    detail="As regras para usar o Mivvi, o chat e as aulas com IA." />
            </Section>

            {/* Data controls */}
            <Section title="Os teus dados" delay={0.22}>
                <SettingsRow first icon={<DownloadRounded />} title="Descarregar os meus dados" detail="Um ficheiro com o teu perfil, progresso e planos.">
                    <Pill size="sm" onClick={download}>Descarregar</Pill>
                </SettingsRow>
                <SettingsRow icon={<RefreshRounded />} title="Refazer os planos de lições" detail="O Mivvi volta a planear os temas de cada disciplina.">
                    <Pill size="sm" onClick={resetPlans}>Refazer</Pill>
                </SettingsRow>
                <SettingsRow icon={<DeleteOutlineRounded />} title="Apagar todos os dados" detail="Apaga tudo o que o Mivvi guardou neste dispositivo e termina a sessão.">
                    <Pill size="sm" variant="danger" onClick={() => setConfirm('delete')}>Apagar</Pill>
                </SettingsRow>
            </Section>

            <Toast message={done} onDone={clearDone} />

            <ConfirmDialog open={!!confirm} danger mood="sad" onClose={() => setConfirm(null)} onConfirm={() => leave(confirm === 'delete')}
                title={confirm === 'delete' ? 'Apagar todos os dados?' : 'Terminar sessão?'}
                message={confirm === 'delete'
                    ? 'O teu perfil, progresso, amigos e planos de lições vão ser apagados deste dispositivo. Isto não pode ser desfeito.'
                    : 'Vais sair da tua conta. O progresso guardado neste dispositivo será apagado.'}
                confirmIcon={confirm === 'delete' ? <DeleteOutlineRounded /> : <LogoutRounded />}
                confirmLabel={confirm === 'delete' ? 'Apagar tudo' : 'Terminar sessão'} />
        </Box>
    )
}
