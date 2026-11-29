import { useRef, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { CheckRounded, CloseRounded, PlayArrowRounded, StopRounded } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { auth } from '../firebase'
import { YEARS, COURSES, isSecondary, subjectsFor, subjectName, subjectColor, yearLabel } from '../data/ptCurriculum'
import { fetchPlan } from '../services/lessonPlan'
import { generateTheory, generateLessonExercises, illustrateSection, LessonRequest } from '../services/aiService'
import { getSharedLesson, saveSharedLesson, getLessonArt, saveLessonArt } from '../services/sharedLessons'
import { SubjectTile } from './SubjectDoodle'
import { cv } from '../theme'
import { useIsAdmin } from '../services/admin'

// "Preparar aulas" (/preparar): makes lessons before students open them. For
// the chosen year and subjects it writes the first lessons (class, exercises
// and drawings) and shares them in Firestore, one at a time and slowly, so the
// AI's per-minute limits are never hit. Lessons already shared are skipped, so
// it can be stopped and started again at any time. Only the administrator
// (services/admin) can use it.

type Line = { text: string; state: 'ok' | 'skip' | 'fail' | 'work' }
const PAUSE_MS = 12000 // between lessons, to stay well under the AI limits
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function PrepareLessons({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate()
  const admin = useIsAdmin()
  const [year, setYear] = useState<string>('7ano')
  const [course, setCourse] = useState<string>('ct')
  const [perSubject, setPerSubject] = useState(3)
  const [picked, setPicked] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [log, setLog] = useState<Line[]>([])
  const stop = useRef(false)
  const subjects = subjectsFor(year, isSecondary(year) ? course : null)

  const add = (line: Line) => setLog((l) => [line, ...l].slice(0, 200))
  const replaceTop = (line: Line) => setLog((l) => [line, ...l.slice(1)])

  const run = async () => {
    if (!auth.currentUser || !admin) return
    stop.current = false
    setRunning(true)
    const list = picked.length ? picked : subjects
    const c = isSecondary(year) ? course : undefined
    for (const subject of list) {
      if (stop.current) break
      add({ text: `${subjectName(subject)}: a ler o plano do ano…`, state: 'work' })
      const plan = await fetchPlan(subject, year, c).catch(() => null)
      if (!plan?.length) { replaceTop({ text: `${subjectName(subject)}: sem plano (tenta mais tarde)`, state: 'fail' }); continue }
      replaceTop({ text: `${subjectName(subject)}: plano com ${plan.length} lições`, state: 'ok' })
      for (let n = 1; n <= Math.min(perSubject, plan.length) && !stop.current; n++) {
        const req: LessonRequest = { lessonId: 100 + n, subject, schoolYear: year, language: 'pt-PT', course: c, difficulty: 'medium' }
        const name = `${subjectName(subject)} · Lição ${n}: ${plan[n - 1].title}`
        add({ text: `${name} — a preparar…`, state: 'work' })
        try {
          let shared = await getSharedLesson(req)
          let made = false
          if (!shared) {
            const theory = await generateTheory(req)
            if (!theory) throw new Error('sem aula')
            const exercises = await generateLessonExercises(req, theory)
            saveSharedLesson(req, theory, exercises)
            shared = { theory, exercises }
            made = true
          }
          if (!(await getLessonArt(req))) {
            const art = await Promise.all(shared.theory.sections.map((s) => illustrateSection({ subject, schoolYear: year, lesson: shared!.theory.title, heading: s.heading, body: s.body, color: subjectColor(subject) })))
            saveLessonArt(req, art)
            made = true
          }
          replaceTop({ text: `${name} — ${made ? 'pronta e partilhada' : 'já estava pronta'}`, state: made ? 'ok' : 'skip' })
          if (made) await sleep(PAUSE_MS)
        } catch {
          replaceTop({ text: `${name} — falhou (a IA pode estar ocupada)`, state: 'fail' })
          await sleep(PAUSE_MS * 2)
        }
      }
    }
    add({ text: stop.current ? 'Parado.' : 'Terminado.', state: 'ok' })
    setRunning(false)
  }

  const chip = (on: boolean) => ({
    display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 34, px: 1.5, border: 0, borderRadius: 999, font: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
    bgcolor: on ? '#fff' : 'transparent', color: on ? '#0d0d0d' : cv.muted, boxShadow: on ? 'none' : `inset 0 0 0 1px ${cv.border}`,
  })

  return (
    <Box sx={embedded ? { color: cv.text, textAlign: 'left' } : { minHeight: '100dvh', bgcolor: cv.bg, color: cv.text, textAlign: 'left' }}>
      <Box sx={embedded ? {} : { maxWidth: 760, mx: 'auto', px: { xs: 2, sm: 3 }, py: 4 }}>
        {!embedded && <Box component="button" onClick={() => navigate('/dashboard')} sx={{ ...chip(false), mb: 2 }}>← Voltar</Box>}
        {!embedded && <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>Preparar aulas</Typography>}
        <Typography sx={{ color: cv.muted, mt: 0.5, fontSize: 14.5, lineHeight: 1.5 }}>
          Cria e partilha as primeiras aulas (explicação, exercícios e desenhos) antes de os alunos as abrirem, para lhes aparecerem instantaneamente. Vai devagar para não esgotar a IA; podes parar e continuar quando quiseres.
        </Typography>

        {admin === null ? (
          <Typography sx={{ mt: 3, color: cv.muted }}>A verificar a tua conta…</Typography>
        ) : !admin ? (
          <Typography sx={{ mt: 3, color: cv.coral }}>Esta página é só para o administrador do Mivvi.</Typography>
        ) : (
          <>
            <Typography sx={{ mt: 3, mb: 1, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: cv.muted }}>Ano</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {YEARS.map((y) => <Box key={y.value} component="button" disabled={running} onClick={() => { setYear(y.value); setPicked([]) }} sx={chip(year === y.value)}>{yearLabel(y.value)}</Box>)}
            </Box>
            {isSecondary(year) && (
              <>
                <Typography sx={{ mt: 2, mb: 1, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: cv.muted }}>Curso</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {COURSES.map((co) => <Box key={co.id} component="button" disabled={running} onClick={() => { setCourse(co.id); setPicked([]) }} sx={chip(course === co.id)}>{co.short}</Box>)}
                </Box>
              </>
            )}
            <Typography sx={{ mt: 2, mb: 1, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: cv.muted }}>Disciplinas {picked.length ? `(${picked.length})` : '(todas)'}</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {subjects.map((s) => {
                const on = picked.includes(s)
                return (
                  <Box key={s} component="button" disabled={running} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== s) : [...p, s]))} sx={chip(on)}>
                    <SubjectTile subject={s} size={20} />{subjectName(s)}
                  </Box>
                )
              })}
            </Box>
            <Typography sx={{ mt: 2, mb: 1, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: cv.muted }}>Lições por disciplina</Typography>
            <Box sx={{ display: 'flex', gap: 0.75 }}>
              {[1, 3, 5, 10].map((n) => <Box key={n} component="button" disabled={running} onClick={() => setPerSubject(n)} sx={chip(perSubject === n)}>{n}</Box>)}
            </Box>

            <Box component="button" onClick={() => (running ? (stop.current = true) : run())}
              sx={{ mt: 3, display: 'inline-flex', alignItems: 'center', gap: 1, height: 46, px: 3, border: 0, borderRadius: 999, font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', bgcolor: running ? cv.surface : '#fff', color: running ? cv.text : '#0d0d0d' }}>
              {running ? <><StopRounded sx={{ fontSize: 20 }} />Parar</> : <><PlayArrowRounded sx={{ fontSize: 20 }} />Começar</>}
            </Box>

            <Box sx={{ mt: 3, display: 'grid', gap: 0.75 }}>
              {log.map((l, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 13.5, color: l.state === 'fail' ? cv.coral : l.state === 'skip' ? cv.muted : cv.text }}>
                  {l.state === 'ok' ? <CheckRounded sx={{ fontSize: 16, color: cv.green }} /> : l.state === 'fail' ? <CloseRounded sx={{ fontSize: 16 }} /> : l.state === 'work' ? <Box component="span" sx={{ width: 16, textAlign: 'center' }}>…</Box> : <Box component="span" sx={{ width: 16, textAlign: 'center' }}>·</Box>}
                  {l.text}
                </Box>
              ))}
            </Box>
          </>
        )}
      </Box>
    </Box>
  )
}
