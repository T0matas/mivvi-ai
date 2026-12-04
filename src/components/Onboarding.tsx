import { useEffect, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { ArrowBack, ArrowForward, Check, Search, NotificationsActiveRounded, LockRounded, NotificationsOffRounded, ScheduleRounded, VolumeOffRounded } from '@mui/icons-material'
import { askNotificationPermission, shouldAskNotifications } from '../services/reminders'
import { SchoolYear, Subject, UserProfile } from '../types'
import Mascot from './Mascot'
import { SubjectTile } from './SubjectDoodle'
import { soundManager } from '../utils/soundEffects'
import { COURSES, COURSE_TYPES, YEARS, isSecondary, subjectGroupsFor, subjectName, courseInfo, yearNumber, CourseInfo } from '../data/ptCurriculum'
import { yearModules } from '../data/profModules'
import { setPlanModules } from '../services/lessonPlan'
import { cv } from '../theme'
import { auth } from '../firebase'
import { onAuthStateChanged, User } from 'firebase/auth'
import { isNameFree, nameProblem } from '../services/social'
import LoginButtons from './LoginButtons'

// Getting to know the student. On the left, Mivvi comments on each choice and
// a profile card fills in as the student answers; on the right, one question
// at a time. On a phone the side panel shrinks to a strip at the top.
// For now the app follows the Portuguese curriculum, in European Portuguese.

interface OnboardingProps {
    onComplete: (profile: UserProfile) => void
}

type Step = 'name' | 'year' | 'course' | 'subjects' | 'modules' | 'notify' | 'account'

const TITLES: Record<Step, { title: string; hint: string }> = {
    name: { title: 'Como te chamas?', hint: 'É o teu nome no Mivvi e o teu ID para os amigos te encontrarem. Tem de ser único.' },
    account: { title: 'Guarda o teu progresso', hint: 'Com uma conta Google, continuas em qualquer dispositivo e podes falar com amigos.' },
    year: { title: 'Em que ano andas?', hint: 'As lições seguem o programa português do teu ano.' },
    course: { title: 'Qual é o teu curso?', hint: 'No secundário, as disciplinas dependem do curso.' },
    subjects: { title: 'Que disciplinas queres estudar?', hint: 'Escolhe uma ou mais. Podes mudar quando quiseres.' },
    modules: { title: 'Escolhe os teus módulos', hint: 'Os módulos obrigatórios do teu curso já estão incluídos. Escolhe os opcionais que tens este ano.' },
    notify: { title: 'Queres que o Mivvi te lembre?', hint: 'Só se passares 3 dias sem abrir o Mivvi, um aviso para voltares. Podes desligar no Perfil quando quiseres.' },
}

/** A name suggestion from the Google account: first name, only allowed characters. */
const fromGoogle = (u: User | null) => (u?.displayName || '').split(' ')[0].normalize('NFC').replace(/[^\p{L}\p{N}_.]/gu, '').slice(0, 20)

export default function Onboarding({ onComplete }: OnboardingProps) {
    const [stepIndex, setStepIndex] = useState(0)
    const [user, setUser] = useState<User | null>(auth.currentUser)
    const [name, setName] = useState(() => fromGoogle(auth.currentUser))
    const [nameState, setNameState] = useState<'idle' | 'checking' | 'free' | 'taken' | 'unknown'>('idle')
    useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); if (u && !name) setName(fromGoogle(u)) }), [])  // eslint-disable-line react-hooks/exhaustive-deps

    // Is the name free? Checked a moment after the student stops typing.
    const problem = name.trim() ? nameProblem(name) : null
    useEffect(() => {
        if (!name.trim() || problem) { setNameState('idle'); return }
        setNameState('checking')
        let alive = true
        const t = setTimeout(() => {
            isNameFree(name, auth.currentUser?.uid)
                .then((free) => { if (alive) setNameState(free ? 'free' : 'taken') })
                .catch(() => { if (alive) setNameState('unknown') })
        }, 450)
        return () => { alive = false; clearTimeout(t) }
    }, [name, problem])
    const [year, setYear] = useState<SchoolYear | null>(null)
    const [course, setCourse] = useState<string | null>(null)
    // The student's own picks; mandatory subjects of the course are added on top (see `subjects`).
    const [ownPicks, setOwnPicks] = useState<Subject[]>([])
    // Professional courses: optional modules picked per subject (the mandatory ones always count).
    const [picked, setPicked] = useState<Record<string, string[]>>({})
    const [query, setQuery] = useState('')

    const [startedSignedIn] = useState(() => !!auth.currentUser)
    // Notifications are asked once, here (browsers always need the student's OK).
    const [askNotify] = useState(shouldAskNotifications)
    const [notifyState, setNotifyState] = useState<'idle' | 'on' | 'off'>('idle')
    const groups = subjectGroupsFor(year, course)
    const allSubjects = [...new Set(groups.flatMap((g) => g.items))]
    const required = groups.filter((g) => g.mode === 'required').flatMap((g) => g.items)
    const subjects: Subject[] = [...new Set([...required, ...ownPicks.filter((s) => allSubjects.includes(s))])]
    const groupOf = (s: string) => groups.find((g) => g.items.includes(s))
    // 'pick' groups (one foreign language, 2 two-year subjects…): how many are still missing.
    const missingSubjects = groups.reduce((sum, g) => sum + (g.mode === 'pick' && g.pick ? Math.max(0, g.pick - g.items.filter((s) => subjects.includes(s)).length) : 0), 0)
    // Year → (course) → subjects → modules of the chosen subjects (professional courses only).
    const withModules = subjects.map((s) => ({ subject: s, ym: yearModules(s, course, year) })).filter((x) => !!x.ym) as { subject: string; ym: NonNullable<ReturnType<typeof yearModules>> }[]
    const steps: Step[] = ['name', 'year', ...(isSecondary(year) ? ['course' as Step] : []), 'subjects', ...(withModules.length ? ['modules' as Step] : []), ...(askNotify ? ['notify' as Step] : []), ...(startedSignedIn ? [] : ['account' as Step])]
    const step = steps[stepIndex]
    const many = allSubjects.length > 10
    const q = query.trim().toLowerCase()

    // Subjects where the programme says how many optional modules to choose, and how many are still missing.
    const missingPicks = withModules.reduce((sum, { subject, ym }) => sum + (ym.pick ? Math.max(0, ym.pick - (picked[subject] || []).filter((n) => ym.optional.some((m) => m.n === n)).length) : 0), 0)
    const moduleCount = withModules.reduce((sum, { subject, ym }) => sum + ym.mandatory.length + (picked[subject] || []).length, 0)

    const valid = (step === 'name' && !!name.trim() && !problem && nameState !== 'taken' && nameState !== 'checking')
        || (step === 'year' && !!year) || (step === 'course' && !!course) || (step === 'subjects' && subjects.length > 0 && missingSubjects === 0) || step === 'notify' || step === 'account'
        || (step === 'modules' && missingPicks === 0)

    const finish = (uid?: string) => {
        soundManager.playSuccess()
        const modules = Object.fromEntries(withModules.map(({ subject }) => [subject, picked[subject] || []]))
        // Before the profile is saved, so the first plans already follow these modules.
        setPlanModules(withModules.length ? modules : undefined)
        onComplete({ name: name.trim(), schoolYear: year!, course: isSecondary(year) ? course || undefined : undefined, selectedSubjects: subjects, difficulty: 'medium', language: 'pt-PT', isOnboarded: true, ...(withModules.length && { modules }), ...(uid && { uid }) })
    }

    const next = () => {
        if (!valid) return
        if (stepIndex < steps.length - 1) { soundManager.playClick(); setStepIndex(stepIndex + 1); setQuery(''); return }
        finish(user?.uid)
    }
    const back = () => { if (stepIndex > 0) { soundManager.playClick(); setStepIndex(stepIndex - 1) } }

    const pickYear = (y: SchoolYear) => { soundManager.playClick(); setYear(y); setOwnPicks([]); setPicked({}); if (!isSecondary(y)) setCourse(null) }
    const pickCourse = (c: string) => { soundManager.playClick(); setCourse(c); setOwnPicks([]); setPicked({}) }
    // An optional module on or off; when the programme says how many, a new one replaces the oldest beyond that.
    const toggleModule = (subject: string, n: string, pick?: number) => {
        soundManager.playClick()
        setPicked((p) => {
            const cur = p[subject] || []
            let next = cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]
            if (pick && next.length > pick) next = next.slice(next.length - pick)
            return { ...p, [subject]: next }
        })
    }
    // Mandatory subjects can't be taken off; in a 'pick' group a new choice replaces the oldest beyond the limit.
    const toggle = (s: Subject) => {
        const g = groupOf(s)
        if (g?.mode === 'required') return
        soundManager.playClick()
        setOwnPicks((p) => {
            if (p.includes(s)) return p.filter((x) => x !== s)
            let next = [...p, s]
            if (g?.mode === 'pick' && g.pick) {
                const inGroup = next.filter((x) => g.items.includes(x))
                const drop = inGroup.slice(0, Math.max(0, inGroup.length - g.pick))
                next = next.filter((x) => !drop.includes(x))
            }
            return next
        })
    }
    const toggleGroup = (items: string[]) => {
        soundManager.playClick()
        const all = items.every((s) => subjects.includes(s))
        setOwnPicks((p) => (all ? p.filter((s) => !items.includes(s)) : [...new Set([...p, ...items])]))
    }

    // What Mivvi says, reacting to the answers so far.
    const comment = (() => {
        if (step === 'name') return name.trim() && !problem ? `Prazer, ${name.trim()}! 👋` : 'Olá! Sou o Mivvi. Primeiro, como te chamas?'
        if (step === 'account') return user ? 'Conta ligada! Já podes começar.' : 'Quase lá! Queres guardar o teu progresso?'
        if (step === 'notify') return notifyState === 'on' ? 'Combinado! Eu aviso-te. 🔔' : 'Eu lembro-te de estudar, se quiseres.'
        if (step === 'year') return year ? `${yearNumber(year)}.º ano, boa! Vamos a isso.` : 'Olá! Sou o Mivvi. Vamos montar o teu plano de estudo.'
        if (step === 'course') return course ? `${courseInfo(course)?.name}? Fixe!` : 'E o teu curso? Assim sei que disciplinas tens.'
        if (step === 'modules') return missingPicks ? `Falta escolher ${missingPicks} ${missingPicks === 1 ? 'módulo opcional' : 'módulos opcionais'}.` : 'Perfeito! As tuas lições vão seguir estes módulos.'
        if (missingSubjects) return `Falta escolher ${missingSubjects} ${missingSubjects === 1 ? 'disciplina' : 'disciplinas'}. As obrigatórias do teu curso já estão incluídas.`
        return subjects.length ? `${subjects.length} ${subjects.length === 1 ? 'disciplina' : 'disciplinas'}. Vou preparar um plano para cada uma, ao nível do teu ano.` : 'Agora escolhe o que queres praticar comigo.'
    })()

    const summary: { step: Step; label: string; value: string | null }[] = [
        { step: 'name', label: 'Nome', value: name.trim() && !problem ? name.trim() : null },
        { step: 'year', label: 'Ano', value: year ? `${yearNumber(year)}.º ano` : null },
        ...(isSecondary(year) ? [{ step: 'course' as Step, label: 'Curso', value: courseInfo(course)?.name || null }] : []),
        { step: 'subjects', label: 'Disciplinas', value: subjects.length ? `${subjects.length} escolhidas` : null },
        ...(withModules.length ? [{ step: 'modules' as Step, label: 'Módulos', value: stepIndex > steps.indexOf('modules') ? `${moduleCount} módulos` : null }] : []),
    ]

    const card = (on: boolean) => ({
        border: 0, font: 'inherit', color: cv.text, cursor: 'pointer', textAlign: 'left' as const,
        bgcolor: on ? cv.surface : cv.paper, boxShadow: `inset 0 0 0 ${on ? 2 : 1}px ${on ? '#fff' : cv.border}`,
        transition: 'background-color .15s, box-shadow .15s, transform .15s',
        '&:hover': { boxShadow: `inset 0 0 0 ${on ? 2 : 1}px ${on ? '#fff' : cv.borderStrong}` },
        '&:active': { transform: 'scale(.98)' },
    })
    const tick = (on: boolean) => (
        <Box component="span" sx={{ width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: on ? '#fff' : 'transparent', boxShadow: on ? 'none' : `inset 0 0 0 1.5px ${cv.borderStrong}`, color: '#0d0d0d' }}>
            {on && <Check sx={{ fontSize: 15, animation: 'obPop .25s cubic-bezier(.34,1.56,.64,1)' }} />}
        </Box>
    )
    const groupLabel = (text: string, extra?: React.ReactNode) => (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: cv.muted, textTransform: 'uppercase', letterSpacing: '.06em' }}>{text}</Typography>
            {extra}
        </Box>
    )

    const cycles = [...new Set(YEARS.map((y) => y.cycle))]
    const courseTypes = Object.keys(COURSE_TYPES) as CourseInfo['type'][]

    return (
        <Box sx={{ minHeight: '100dvh', bgcolor: cv.bg, color: cv.text, textAlign: 'left',
            '@keyframes obIn': { from: { opacity: 0, transform: 'translateY(10px)' } },
            '@keyframes obPop': { from: { transform: 'scale(0)' } },
            '@keyframes obNotif': { from: { opacity: 0, transform: 'translateY(-14px) scale(.97)' } },
            '@keyframes obBubble': { from: { opacity: 0, transform: 'translateY(4px) scale(.98)' } } }}>
            <Box sx={{ maxWidth: 1080, mx: 'auto', px: { xs: 2, md: 3 }, py: { xs: 2, md: 4 }, boxSizing: 'border-box', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '340px 1fr' }, gap: { xs: 2.5, md: 4 }, alignItems: 'start' }}>

                {/* Side panel: Mivvi + profile */}
                <Box sx={{ position: { md: 'sticky' }, top: { md: 32 }, p: { xs: 2, md: 3 }, borderRadius: '28px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
                    <Box sx={{ display: 'flex', alignItems: { xs: 'center', md: 'flex-start' }, flexDirection: { xs: 'row', md: 'column' }, gap: { xs: 1.5, md: 2 } }}>
                        <Box sx={{ width: { xs: 52, md: 96 }, height: { xs: 52, md: 96 }, borderRadius: { xs: '16px', md: '28px' }, bgcolor: cv.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                            <Mascot size={70} mood={valid ? 'happy' : 'idle'} sx={{ width: { xs: 40, md: 70 }, height: { xs: 40, md: 70 } }} />
                        </Box>
                        <Box key={comment} sx={{ px: 1.75, py: 1.25, borderRadius: { xs: '16px 16px 16px 4px', md: '4px 18px 18px 18px' }, bgcolor: cv.surface, fontSize: 14.5, fontWeight: 500, lineHeight: 1.45, animation: 'obBubble .3s ease both' }}>
                            {comment}
                        </Box>
                    </Box>

                    {/* Profile filling in (desktop) */}
                    <Box sx={{ display: { xs: 'none', md: 'block' }, mt: 3 }}>
                        <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: cv.muted, textTransform: 'uppercase', letterSpacing: '.06em', mb: 1 }}>O teu perfil</Typography>
                        {summary.map((row) => {
                            const current = row.step === step
                            const idx = steps.indexOf(row.step)
                            return (
                                <Box key={row.step} component="button" disabled={idx > stepIndex} onClick={() => { if (idx <= stepIndex) { soundManager.playClick(); setStepIndex(idx) } }}
                                    sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1.25, py: 1.25, border: 0, borderTop: `1px solid ${cv.border}`, bgcolor: 'transparent', font: 'inherit', color: cv.text, textAlign: 'left', cursor: idx <= stepIndex ? 'pointer' : 'default' }}>
                                    <Box sx={{ width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, bgcolor: row.value && !current ? cv.green : 'transparent', boxShadow: row.value && !current ? 'none' : `inset 0 0 0 1.5px ${current ? '#fff' : cv.borderStrong}`, color: '#0d0d0d', transition: 'background-color .2s' }}>
                                        {row.value && !current ? <Check sx={{ fontSize: 14 }} /> : current ? <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#fff' }} /> : null}
                                    </Box>
                                    <Typography sx={{ fontSize: 14, color: current ? cv.text : cv.muted, fontWeight: current ? 600 : 500, width: 82 }}>{row.label}</Typography>
                                    <Typography sx={{ fontSize: 13.5, color: row.value ? cv.text : cv.faint, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }}>{row.value || '—'}</Typography>
                                </Box>
                            )
                        })}
                    </Box>

                    {/* Progress dots (phone) */}
                    <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 0.75, mt: 1.75 }}>
                        {steps.map((s, i) => <Box key={s} sx={{ height: 4, flex: i === stepIndex ? 2 : 1, borderRadius: 999, bgcolor: i <= stepIndex ? '#fff' : 'rgba(255,255,255,.12)', transition: 'flex .3s, background-color .3s' }} />)}
                    </Box>
                </Box>

                {/* Question */}
                <Box key={step} sx={{ minWidth: 0, pb: '110px', animation: 'obIn .4s cubic-bezier(.22,1,.36,1) both' }}>
                    <Typography sx={{ fontSize: 13, color: cv.muted, fontWeight: 600 }}>Passo {stepIndex + 1} de {steps.length}</Typography>
                    <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: { xs: 26, sm: 32 }, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, mt: 0.5 }}>{TITLES[step].title}</Typography>
                    <Typography sx={{ color: cv.muted, fontSize: 15, mt: 0.75, mb: 3 }}>{step === 'subjects' && groups.some((g) => g.mode) ? 'As disciplinas obrigatórias do teu curso já estão incluídas. Escolhe as opcionais.' : TITLES[step].hint}</Typography>

                    {/* Name: the student's unique id */}
                    {step === 'name' && (
                        <Box sx={{ maxWidth: 460 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 56, px: 2, borderRadius: '18px', bgcolor: cv.paper,
                                boxShadow: `inset 0 0 0 1.5px ${nameState === 'taken' || problem ? cv.coral : nameState === 'free' ? cv.green : cv.borderStrong}`, transition: 'box-shadow .2s' }}>
                                <Box component="span" sx={{ color: cv.faint, fontSize: 18, fontWeight: 600 }}>@</Box>
                                <Box component="input" autoFocus value={name} maxLength={20} aria-label="Nome de utilizador" placeholder="o teu nome" autoComplete="nickname" spellCheck={false}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value.replace(/\s/g, ''))}
                                    onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') next() }}
                                    sx={{ flex: 1, minWidth: 0, border: 0, outline: 'none', bgcolor: 'transparent', color: cv.text, font: 'inherit', fontSize: 18, fontWeight: 600, '&::placeholder': { color: cv.faint, fontWeight: 500 } }} />
                                <Typography sx={{ fontSize: 12.5, color: cv.faint, fontVariantNumeric: 'tabular-nums' }}>{name.length}/20</Typography>
                            </Box>
                            <Typography sx={{ mt: 1, fontSize: 13.5, minHeight: 20, color: problem || nameState === 'taken' ? cv.coral : nameState === 'free' ? cv.green : cv.muted }}>
                                {problem || (nameState === 'checking' ? 'A verificar…' : nameState === 'taken' ? 'Esse nome já existe. Experimenta outro (por exemplo com um número).' : nameState === 'free' ? 'Este nome está livre ✓' : nameState === 'unknown' ? 'Não deu para verificar agora; confirmamos quando criares a conta.' : 'Letras, números, "_" ou ".", sem espaços.')}
                            </Typography>
                        </Box>
                    )}

                    {/* Notifications: asked once, with the browser's own permission prompt */}
                    {step === 'notify' && (
                        <Box sx={{ maxWidth: 460 }}>
                            {/* What a reminder looks like on the phone */}
                            <Box sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: '28px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}`, position: 'relative', overflow: 'hidden' }}>
                                <Typography sx={{ fontSize: 12, fontWeight: 600, color: cv.faint, textTransform: 'uppercase', letterSpacing: '.06em', mb: 1.25 }}>Pré-visualização</Typography>
                                <Box sx={{ display: 'flex', gap: 1.5, p: 1.5, borderRadius: '20px', bgcolor: cv.surface, boxShadow: '0 10px 30px rgba(0,0,0,.35)', animation: 'obNotif .55s cubic-bezier(.22,1,.36,1) .15s both' }}>
                                    <Box sx={{ width: 40, height: 40, borderRadius: '12px', bgcolor: cv.bg, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                                        <Mascot size={30} mood="happy" />
                                    </Box>
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
                                            <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Mivvi</Typography>
                                            <Typography sx={{ fontSize: 12, color: cv.faint }}>· agora</Typography>
                                        </Box>
                                        <Typography sx={{ fontSize: 14, fontWeight: 600, mt: 0.25 }}>O Mivvi tem saudades 🐱</Typography>
                                        <Typography sx={{ fontSize: 13, color: cv.muted, lineHeight: 1.4 }}>Há 3 dias que não estudas. Bora fazer uma lição rápida?</Typography>
                                        <Box sx={{ display: 'inline-flex', mt: 1, px: 1.25, py: 0.4, borderRadius: 999, bgcolor: 'rgba(255,255,255,.08)', fontSize: 12, fontWeight: 600 }}>Estudar agora</Box>
                                    </Box>
                                </Box>

                                <Box sx={{ mt: 2, display: 'grid', gap: 1.25 }}>
                                    {[
                                        { icon: <ScheduleRounded sx={{ fontSize: 18 }} />, text: 'Só se estiveres 3 dias sem abrir a app' },
                                        { icon: <VolumeOffRounded sx={{ fontSize: 18 }} />, text: 'Sem spam nem publicidade' },
                                        { icon: <NotificationsOffRounded sx={{ fontSize: 18 }} />, text: 'Desligas quando quiseres no teu perfil' },
                                    ].map((b) => (
                                        <Box key={b.text} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                                            <Box sx={{ width: 32, height: 32, borderRadius: '10px', bgcolor: cv.surface, color: cv.muted, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{b.icon}</Box>
                                            <Typography sx={{ fontSize: 14, color: cv.text }}>{b.text}</Typography>
                                        </Box>
                                    ))}
                                </Box>

                                {notifyState === 'idle' ? (
                                    <Box component="button" onClick={async () => { soundManager.playClick(); const ok = await askNotificationPermission(); setNotifyState(ok ? 'on' : 'off'); if (ok) soundManager.playSuccess() }}
                                        sx={{ mt: 2.5, width: '100%', height: 48, border: 0, borderRadius: 999, bgcolor: '#fff', color: '#0d0d0d', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 1, transition: 'background-color .15s, transform .15s', '&:hover': { bgcolor: '#e6e6e6' }, '&:active': { transform: 'scale(.98)' } }}>
                                        <NotificationsActiveRounded sx={{ fontSize: 19 }} />Ativar lembretes
                                    </Box>
                                ) : (
                                    <Box role="status" sx={{ mt: 2.5, display: 'flex', alignItems: 'center', gap: 1.25, p: 1.5, borderRadius: '16px', bgcolor: notifyState === 'on' ? 'rgba(125,219,168,.12)' : 'rgba(255,255,255,.05)', animation: 'obBubble .3s ease both' }}>
                                        <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: notifyState === 'on' ? cv.green : cv.surface, color: notifyState === 'on' ? '#0d0d0d' : cv.muted, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                                            {notifyState === 'on' ? <Check sx={{ fontSize: 17 }} /> : <NotificationsOffRounded sx={{ fontSize: 16 }} />}
                                        </Box>
                                        <Typography sx={{ fontSize: 13.5, lineHeight: 1.4, color: notifyState === 'on' ? cv.text : cv.muted }}>
                                            {notifyState === 'on' ? 'Lembretes ativados. Eu aviso-te quando for preciso.' : 'Ficaram bloqueados. Podes ativar mais tarde no cadeado ao lado do endereço do site.'}
                                        </Typography>
                                    </Box>
                                )}
                            </Box>
                        </Box>
                    )}

                    {/* Account: optional, keeps progress across devices */}
                    {step === 'account' && (
                        <Box sx={{ maxWidth: 400, p: 2.5, borderRadius: '24px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
                            {user ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                    <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: cv.green, color: '#0d0d0d', display: 'grid', placeItems: 'center' }}><Check /></Box>
                                    <Box>
                                        <Typography sx={{ fontWeight: 600 }}>{user.displayName || 'Conta ligada'}</Typography>
                                        <Typography sx={{ fontSize: 13, color: cv.muted }}>{user.email}</Typography>
                                    </Box>
                                </Box>
                            ) : (
                                <LoginButtons onSuccess={({ user: u }) => finish(u.uid)} onError={() => soundManager.playError()} />
                            )}
                            <Typography sx={{ fontSize: 12.5, color: cv.faint, mt: 2, lineHeight: 1.5 }}>Se já tens conta no Mivvi, continuas exatamente onde ficaste.</Typography>
                        </Box>
                    )}

                    {/* Year: number tiles by cycle */}
                    {step === 'year' && cycles.map((cycle) => (
                        <Box key={cycle} sx={{ mb: 2.25 }}>
                            {groupLabel(cycle)}
                            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
                                {YEARS.filter((y) => y.cycle === cycle).map((y) => (
                                    <Box key={y.value} component="button" aria-label={`${y.n}.º ano`} onClick={() => pickYear(y.value)}
                                        sx={{ ...card(year === y.value), height: { xs: 64, sm: 76 }, borderRadius: '18px', display: 'grid', placeItems: 'center' }}>
                                        <Box component="span" sx={{ fontFamily: cv.display, fontSize: { xs: 24, sm: 28 }, fontWeight: 700, lineHeight: 1 }}>
                                            {y.n}<Box component="span" sx={{ fontSize: 13, color: cv.muted }}>.º</Box>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    ))}

                    {/* Course: cards with code + name */}
                    {step === 'course' && courseTypes.map((type) => (
                        <Box key={type} sx={{ mb: 2.25 }}>
                            {groupLabel(COURSE_TYPES[type])}
                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
                                {COURSES.filter((c) => c.type === type).map((c) => (
                                    <Box key={c.id} component="button" onClick={() => pickCourse(c.id)} sx={{ ...card(course === c.id), display: 'flex', alignItems: 'center', gap: 1.5, p: 1.25, pr: 1.75, borderRadius: '18px' }}>
                                        <Box component="span" sx={{ minWidth: 48, height: 40, px: 0.75, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: { ch: '#a9c8f5', prof: '#9fe3c9', art: '#ff9fbb' }[type], color: '#1d2742', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>{c.short}</Box>
                                        <Box component="span" sx={{ flex: 1, fontSize: 14.5, fontWeight: 500, lineHeight: 1.3 }}>{c.name}</Box>
                                        {tick(course === c.id)}
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    ))}

                    {/* Subjects: tiles by group, with search when there are many */}
                    {step === 'subjects' && (
                        <>
                            {many && !groups.some((g) => g.mode) && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 44, px: 1.75, mb: 2.5, borderRadius: 999, bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}`, '&:focus-within': { boxShadow: `inset 0 0 0 1px ${cv.borderStrong}` } }}>
                                    <Search sx={{ fontSize: 19, color: cv.muted }} />
                                    <Box component="input" value={query} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)} placeholder={`Procurar entre ${allSubjects.length} disciplinas`} aria-label="Procurar disciplina"
                                        sx={{ flex: 1, minWidth: 0, border: 0, outline: 'none', bgcolor: 'transparent', color: cv.text, font: 'inherit', fontSize: 14.5, '&::placeholder': { color: cv.faint } }} />
                                    <Box component="button" onClick={() => toggleGroup(allSubjects)} sx={{ border: 0, bgcolor: 'transparent', color: cv.text, font: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                        {allSubjects.every((s) => subjects.includes(s)) ? 'Limpar' : 'Todas'}
                                    </Box>
                                </Box>
                            )}
                            {groups.map((g) => {
                                const items = g.items.filter((s) => !q || subjectName(s).toLowerCase().includes(q))
                                if (!items.length) return null
                                const all = g.items.every((s) => subjects.includes(s))
                                return (
                                    <Box key={g.title} sx={{ mb: 2.25 }}>
                                        {groupLabel(g.mode === 'pick' ? `${g.title} · escolhe ${g.pick}` : g.title, g.mode === 'required' ? (
                                            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 12.5, fontWeight: 600, color: cv.faint }}><LockRounded sx={{ fontSize: 14 }} />Obrigatórias</Box>
                                        ) : g.mode === 'pick' ? (() => {
                                            const left = Math.max(0, (g.pick || 0) - g.items.filter((s) => subjects.includes(s)).length)
                                            return <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: left ? cv.coral : cv.green }}>{left ? `Faltam ${left}` : 'Completo ✓'}</Typography>
                                        })() : !q && g.items.length > 1 && (
                                            <Box component="button" onClick={() => toggleGroup(g.items)} sx={{ border: 0, bgcolor: 'transparent', color: cv.muted, font: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', '&:hover': { color: cv.text } }}>
                                                {all ? 'Tirar todas' : 'Escolher todas'}
                                            </Box>
                                        ))}
                                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 1 }}>
                                            {items.map((s) => {
                                                const on = subjects.includes(s)
                                                if (g.mode === 'required') return (
                                                    <Box key={s} aria-label={`${subjectName(s)} (obrigatória)`} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, pr: 1.5, borderRadius: '16px', bgcolor: cv.surface }}>
                                                        <SubjectTile subject={s} size={38} />
                                                        <Box component="span" sx={{ flex: 1, fontSize: 13.5, fontWeight: 600, lineHeight: 1.25 }}>{subjectName(s)}</Box>
                                                        <LockRounded sx={{ fontSize: 16, color: cv.faint }} />
                                                    </Box>
                                                )
                                                return (
                                                    <Box key={s} component="button" aria-pressed={on} onClick={() => toggle(s)} sx={{ ...card(on), display: 'flex', alignItems: 'center', gap: 1.25, p: 1, pr: 1.5, borderRadius: '16px' }}>
                                                        <SubjectTile subject={s} size={38} />
                                                        <Box component="span" sx={{ flex: 1, fontSize: 13.5, fontWeight: 600, lineHeight: 1.25 }}>{subjectName(s)}</Box>
                                                        {tick(on)}
                                                    </Box>
                                                )
                                            })}
                                        </Box>
                                    </Box>
                                )
                            })}
                            {q && !allSubjects.some((s) => subjectName(s).toLowerCase().includes(q)) && (
                                <Typography sx={{ color: cv.muted, fontSize: 14 }}>Nenhuma disciplina com “{query}”.</Typography>
                            )}
                        </>
                    )}

                    {/* Modules (professional courses): mandatory ones locked in, optional ones to choose */}
                    {step === 'modules' && withModules.map(({ subject, ym }) => {
                        const mine = picked[subject] || []
                        const left = ym.pick ? Math.max(0, ym.pick - mine.length) : 0
                        return (
                            <Box key={subject} sx={{ mb: 2, p: { xs: 1.5, sm: 2 }, borderRadius: '24px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.75 }}>
                                    <SubjectTile subject={subject} size={42} />
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography sx={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }}>{subjectName(subject)}</Typography>
                                        <Typography sx={{ fontSize: 12.5, color: cv.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {ym.optional.length ? `${ym.mandatory.length} obrigatórios · ${ym.optional.length} opcionais` : `${ym.mandatory.length} módulos obrigatórios`}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ px: 1.25, py: 0.5, borderRadius: 999, bgcolor: cv.surface, fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                                        {ym.mandatory.length + mine.length} módulos
                                    </Box>
                                </Box>

                                {ym.mandatory.length > 0 && (
                                    <>
                                        {groupLabel('Obrigatórios')}
                                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.75, mb: ym.optional.length ? 1.75 : 0 }}>
                                            {ym.mandatory.map((m) => (
                                                <Box key={m.n} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, pr: 1.25, borderRadius: '14px', bgcolor: cv.surface }}>
                                                    <Box component="span" sx={{ minWidth: 34, height: 28, px: 0.5, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: '#9fe3c9', color: '#1d2742', fontSize: 11.5, fontWeight: 800, flexShrink: 0 }}>{m.n}</Box>
                                                    <Box component="span" sx={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 500, lineHeight: 1.3 }}>{m.title}</Box>
                                                    <LockRounded aria-label="Obrigatório" sx={{ fontSize: 16, color: cv.faint, flexShrink: 0 }} />
                                                </Box>
                                            ))}
                                        </Box>
                                    </>
                                )}

                                {ym.optional.length > 0 && (
                                    <>
                                        {groupLabel(ym.pick ? `Opcionais · escolhe ${ym.pick}` : 'Opcionais', ym.pick ? (
                                            <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: left ? cv.coral : cv.green }}>{left ? `Faltam ${left}` : 'Completo ✓'}</Typography>
                                        ) : (
                                            <Typography sx={{ fontSize: 12.5, color: cv.faint }}>Escolhe os que tens</Typography>
                                        ))}
                                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.75 }}>
                                            {ym.optional.map((m) => {
                                                const on = mine.includes(m.n)
                                                return (
                                                    <Box key={m.n} component="button" aria-pressed={on} onClick={() => toggleModule(subject, m.n, ym.pick)} sx={{ ...card(on), display: 'flex', alignItems: 'center', gap: 1.25, p: 1, pr: 1.25, borderRadius: '14px' }}>
                                                        <Box component="span" sx={{ minWidth: 34, height: 28, px: 0.5, borderRadius: '9px', display: 'grid', placeItems: 'center', bgcolor: on ? '#a9c8f5' : cv.surface, color: on ? '#1d2742' : cv.muted, fontSize: 11.5, fontWeight: 800, flexShrink: 0, transition: 'background-color .15s' }}>{m.n}</Box>
                                                        <Box component="span" sx={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 500, lineHeight: 1.3 }}>{m.title}</Box>
                                                        {tick(on)}
                                                    </Box>
                                                )
                                            })}
                                        </Box>
                                    </>
                                )}
                            </Box>
                        )
                    })}

                </Box>
            </Box>

            {/* Bottom bar */}
            <Box sx={{ position: 'fixed', left: 0, right: 0, bottom: 0, bgcolor: 'rgba(20,20,20,.92)', backdropFilter: 'blur(10px)', borderTop: `1px solid ${cv.border}` }}>
                <Box sx={{ maxWidth: 1080, mx: 'auto', px: { xs: 2, md: 3 }, py: 1.5, pb: 'calc(12px + env(safe-area-inset-bottom, 0px))', display: 'flex', alignItems: 'center', gap: 1.5, boxSizing: 'border-box' }}>
                    <Box component="button" onClick={back} disabled={stepIndex === 0}
                        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 46, px: 2, border: 0, borderRadius: 999, bgcolor: 'transparent', color: cv.muted, font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', visibility: stepIndex === 0 ? 'hidden' : 'visible', '&:hover': { color: cv.text } }}>
                        <ArrowBack sx={{ fontSize: 18 }} /> Voltar
                    </Box>
                    <Box sx={{ flex: 1 }} />
                    <Box component="button" onClick={next} disabled={!valid}
                        sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 1, height: 46, minWidth: { xs: 160, sm: 200 }, px: 3, border: 0, borderRadius: 999, font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer',
                            bgcolor: '#fff', color: '#0d0d0d', transition: 'background-color .15s, opacity .2s',
                            '&:hover:not(:disabled)': { bgcolor: '#e6e6e6' }, '&:disabled': { bgcolor: cv.surface, color: cv.faint, cursor: 'default' } }}>
                        {step === 'account' && !user ? 'Continuar sem conta' : step === 'notify' && notifyState === 'idle' ? 'Agora não' : stepIndex === steps.length - 1 ? 'Começar' : 'Continuar'}
                        {stepIndex === steps.length - 1 ? <Check sx={{ fontSize: 19 }} /> : <ArrowForward sx={{ fontSize: 19 }} />}
                    </Box>
                </Box>
            </Box>
        </Box>
    )
}
