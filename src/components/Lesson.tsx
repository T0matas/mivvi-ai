import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Typography, IconButton, CircularProgress, useMediaQuery, Menu, MenuItem } from '@mui/material'
import { Close, Check, VolumeUp, Replay, ArrowForward, AutoStoriesOutlined, LightbulbOutlined, FlagOutlined } from '@mui/icons-material'

import { Exercise, AIResponse, UserProfile, LessonTheory } from '../types'
import { generateTheory, generateLessonExercises, getAIFeedback, checkTypedAnswer, normalizeAnswer, LessonRequest, illustrateSection } from '../services/aiService'
import { auth } from '../firebase'
import Mascot from './Mascot'
import { soundManager } from '../utils/soundEffects'
import ExitConfirmDialog from './ExitConfirmDialog'
import LessonRewards from './LessonRewards'
import LessonTheoryView, { rich } from './LessonTheoryView'
import { playListeningAudio } from '../services/audioService'
import { preloadVoice, voiceLanguage, stopPiper, prepareClips } from '../services/piperVoice'
import { cv } from '../theme'
import QuestionVisual from './QuestionVisual'
import { getCachedPlan } from '../services/lessonPlan'
import { readLibrary, saveToLibrary } from '../services/library'
import { subjectName, subjectColor } from '../data/ptCurriculum'
import StepDots from './StepDots'
import MivviLoader from './MivviLoader'
import LessonAIPanel, { PANEL_WIDTH } from './LessonAIPanel'
import { getSharedLesson, saveSharedLesson, lessonKey, reportQuestion, withoutReported, REPORT_REASONS, ReportReason, getLessonArt, saveLessonArt } from '../services/sharedLessons'
import { addMistake, recordReview, dueToday, dropFromReview, REVIEW_LESSON_ID } from '../services/review'

// A lesson is a class + exercises. First the "aula": Mivvi explains the topic
// like a teacher (LessonTheoryView) while the exercises are written in the
// background from that explanation. Then 10 questions, one at a time, with
// Mivvi beside them for a hint, and a result card after each answer. Typed
// answers that mean the same as the expected one count as right.

interface LessonProps {
  lessonId: number
  onComplete: (xpGained: number, correct: number, total: number, gemsEarned?: number, subject?: string) => void
  onMistake?: () => void
  onBack: (skipTutorial?: boolean) => void
  userProfile: UserProfile | null
  currentOutfit?: string
  isTutorial?: boolean
  isReplay?: boolean
}

type Outcome = 'right' | 'wrong'
type Phase = 'loading' | 'theory' | 'review' | 'quiz'

const KIND = {
  'multiple-choice': { color: '#9fc9ff', label: 'Escolhe a resposta' },
  listening: { color: cv.mint, label: 'Ouve e responde' },
  typing: { color: cv.butter, label: 'Escreve a resposta' },
} as const

const fadeUp = (delay = 0) => ({
  animation: `lsUp .32s cubic-bezier(.22,1,.36,1) ${delay}s both`,
  '@keyframes lsUp': { from: { opacity: 0, transform: 'translateY(8px)' } },
})

const shimmer = {
  color: 'transparent', backgroundImage: 'linear-gradient(90deg, #8e8e93 0%, #8e8e93 40%, #f2f2f7 50%, #8e8e93 60%, #8e8e93 100%)', backgroundSize: '300% 100%',
  WebkitBackgroundClip: 'text', backgroundClip: 'text', animation: 'lsShimmer 2.2s linear infinite',
  '@keyframes lsShimmer': { from: { backgroundPosition: '100% 0' }, to: { backgroundPosition: '0% 0' } },
}

export default function Lesson({ lessonId, onComplete, onMistake, onBack, userProfile, currentOutfit = 'default', isTutorial, isReplay }: LessonProps) {
  const [params] = useSearchParams()
  const subject = params.get('s') || localStorage.getItem('mivvi_selectedSubject') || userProfile?.selectedSubjects?.[0] || 'matematica'
  const lang = userProfile?.language || 'pt-PT'
  const isReview = lessonId === REVIEW_LESSON_ID
  const isPractice = lessonId === 99999 || isReview
  const lessonNumber = isPractice ? undefined : lessonId % 100
  const planTopic = lessonNumber ? getCachedPlan(subject, userProfile?.schoolYear, userProfile?.course)?.[lessonNumber - 1]?.title : undefined
  const request: LessonRequest = { lessonId, subject, schoolYear: userProfile?.schoolYear || '1ano', language: lang, course: userProfile?.course, difficulty: userProfile?.difficulty || 'medium' }

  const [phase, setPhase] = useState<Phase>('loading')
  const [theory, setTheory] = useState<LessonTheory | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [exState, setExState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle')
  const [loadStep, setLoadStep] = useState(0)
  // Seconds on the loading screen: after a while, say why it's taking long.
  const [waited, setWaited] = useState(0)
  const loadingNow = phase === 'loading' || (phase === 'quiz' && exState === 'loading')
  useEffect(() => {
    if (!loadingNow) { setWaited(0); return }
    const t = setInterval(() => setWaited((w) => w + 1), 1000)
    return () => clearInterval(t)
  }, [loadingNow])

  const [index, setIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [selectedOption, setSelectedOption] = useState('')
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [checking, setChecking] = useState(false)
  const [acceptedSimilar, setAcceptedSimilar] = useState(false)
  const [aiFeedback, setAiFeedback] = useState<AIResponse | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [results, setResults] = useState<(Outcome | null)[]>([])
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [retryQueue, setRetryQueue] = useState<Exercise[]>([])
  const [inRetryPhase, setInRetryPhase] = useState(false)
  const [showRetryInterstitial, setShowRetryInterstitial] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  // First time only: Mivvi's voice for this language is downloading (0–1), or null.
  const [voiceLoad, setVoiceLoad] = useState<number | null>(null)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [showRewards, setShowRewards] = useState(false)
  const [rewardsData, setRewardsData] = useState({ xp: 0, correct: 0, total: 0, gems: 0 })
  const typingRef = useRef<HTMLInputElement>(null)
  const alive = useRef(true)

  // The Mivvi AI panel beside the lesson (a sheet on smaller screens).
  const narrow = useMediaQuery('(max-width: 999px)')
  // Keep Mivvi open on desktop; on phones it stays one tap away in the lesson header.
  const [aiOpen, setAiOpen] = useState(() => !narrow)
  const inset = !narrow && aiOpen ? PANEL_WIDTH + 20 : 0

  const exercise = exercises[index]
  const kind: keyof typeof KIND = exercise
    ? (exercise.exerciseType === 'listening' && exercise.options.length ? 'listening' : exercise.type === 'typing' || !exercise.options?.length ? 'typing' : 'multiple-choice')
    : 'multiple-choice'
  const answered = outcome !== null
  const options = exercise?.options || []
  const hasOptions = options.length > 0 && kind !== 'typing'
  const answer = hasOptions ? selectedOption : userAnswer

  // ── Loading: the class first, then the exercises built from it ──────────────
  // ── Drawings ────────────────────────────────────────────────────────────────
  // One drawing per part of the class, made by the AI on the loading screen, so
  // the class opens with them ready. Already drawn for this lesson → shared from
  // Firestore (instant). Otherwise a signed-in student's app draws them all at
  // once and shares them for everyone else.
  const [art, setArt] = useState<(string | null | undefined)[] | undefined>(undefined)
  const [drawingNow, setDrawingNow] = useState(false)
  const drawingsFor = async (t: LessonTheory): Promise<(string | null)[]> => {
    if (t.sections.some((s) => s.illustration)) return t.sections.map((s) => s.illustration || null)
    const shared = await getLessonArt(request)
    if (shared) return t.sections.map((_, i) => shared[i] || null)
    if (!auth.currentUser) return t.sections.map(() => null)
    setDrawingNow(true)
    const drawn = await Promise.race([
      Promise.all(t.sections.map((s) => illustrateSection({ subject, schoolYear: userProfile?.schoolYear || '1ano', lesson: t.title, heading: s.heading, body: s.body, color: subjectColor(subject) }))),
      new Promise<null>((r) => setTimeout(() => r(null), 30000)), // never keep the student waiting more than 30 s
    ])
    setDrawingNow(false)
    const out = drawn || t.sections.map(() => null)
    saveLessonArt(request, out)
    return out
  }

  const loadExercises = useCallback(async (from: LessonTheory | null) => {
    setExState('loading')
    try {
      const list = await withoutReported(lessonKey(request), await generateLessonExercises(request, from))
      if (!alive.current) return
      if (list.length < 4) throw new Error('too few')
      // The first student to open this lesson shares it with everyone else.
      if (from && !isPractice) saveSharedLesson(request, from, list)
      setExercises(list)
      setResults(list.map(() => null))
      setExState('ready')
    } catch {
      if (alive.current) setExState('failed')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, subject])

  useEffect(() => {
    alive.current = true
    const timer = setInterval(() => setLoadStep((s) => Math.min(s + 1, 3)), 1600)
    ;(async () => {
      // Review: the questions due today, no AI needed.
      if (isReview) {
        const list = dueToday(subject).map((i) => i.exercise)
        clearInterval(timer)
        setExercises(list)
        setResults(list.map(() => null))
        setExState(list.length ? 'ready' : 'failed')
        setPhase('quiz')
        return
      }
      // A lesson done before already has its class in the Library.
      const saved = readLibrary().find((i) => i.lessonId === lessonId && i.subject === subject)?.theory
      // Someone already made this lesson: the class and exercises come straight from Firestore.
      const shared = isPractice ? null : await getSharedLesson(request)
      if (!alive.current) return
      if (shared && shared.exercises.length >= 4) {
        clearInterval(timer)
        const list = [...shared.exercises].sort(() => Math.random() - 0.5)
        const drawings = await drawingsFor(saved || shared.theory)
        if (!alive.current) return
        setArt(drawings)
        setTheory(saved || shared.theory)
        setExercises(list)
        setResults(list.map(() => null))
        setExState('ready')
        setPhase('theory')
        return
      }
      const t = isPractice ? null : saved || shared?.theory || await generateTheory(request)
      if (!alive.current) return
      // The exercises start in the background while the drawings are made.
      loadExercises(t)
      const drawings = t ? await drawingsFor(t) : undefined
      if (!alive.current) return
      clearInterval(timer)
      setTheory(t)
      setArt(drawings)
      if (t) setPhase('theory')
      else setPhase('quiz')
    })()
    return () => { alive.current = false; clearInterval(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, subject])

  // ── Actions ─────────────────────────────────────────────────────────────────
  const resetExerciseState = () => {
    setUserAnswer('')
    setSelectedOption('')
    setOutcome(null)
    setAiFeedback(null)
    setShowHint(false)
    setAcceptedSimilar(false)
  }

  const handleSubmit = useCallback(async () => {
    if (!exercise || answered || checking || !answer.trim()) return
    let correct: boolean
    let exact = true
    if (hasOptions) {
      correct = normalizeAnswer(answer) === normalizeAnswer(exercise.correctAnswer)
    } else {
      setChecking(true)
      const r = await checkTypedAnswer(answer, exercise)
      setChecking(false)
      correct = r.correct
      exact = r.exact
    }
    const result: Outcome = correct ? 'right' : 'wrong'
    setOutcome(result)
    setAcceptedSimilar(correct && !exact)
    setResults((prev) => prev.map((r, i) => (i === index ? result : r)))

    // Review: right → comes back later (or is learnt); wrong anywhere → back to the review box.
    if (isReview) recordReview(subject, exercise, correct)
    else if (!correct && !inRetryPhase) addMistake(subject, exercise)

    if (correct) {
      setScore((p) => ({ correct: p.correct + 1, total: p.total + 1 }))
      soundManager.playSuccess()
    } else {
      setScore((p) => ({ ...p, total: p.total + 1 }))
      soundManager.playError()
      onMistake?.()
      setRetryQueue((prev) => [...prev, exercise])
    }
    setAiFeedback(await getAIFeedback(exercise, correct, lang, answer, subject, {
      schoolYear: userProfile?.schoolYear,
      summary: theory ? [theory.intro, ...theory.keyPoints].join(' ').slice(0, 600) : undefined,
    }))
  }, [exercise, answered, checking, answer, hasOptions, index, lang, onMistake, subject, userProfile?.schoolYear, theory, isReview, inRetryPhase])

  const handleFinishLesson = () => {
    const right = score.correct
    let xp = isPractice ? 20 + right * 3 : 20 + right * 6 + (right === score.total ? 20 : 0)
    if (isReplay) xp = Math.round(xp / 4)
    if (score.correct >= score.total * 0.6) soundManager.playLevelUp()
    if (theory && !isPractice) {
      // The drawings go with the class into the Library.
      const withArt = { ...theory, sections: theory.sections.map((s, i) => ({ ...s, illustration: art?.[i] || s.illustration })) }
      saveToLibrary({ id: `${subject}_${lessonId}`, subject, lessonId, lessonNumber, title: theory.title, theory: withArt, correct: score.correct, total: score.total, date: Date.now() })
    }
    setRewardsData({ xp, correct: score.correct, total: score.total, gems: 0 })
    setShowRewards(true)
  }

  const handleNext = useCallback(() => {
    soundManager.playClick()
    if (index < exercises.length - 1) {
      setIndex((i) => i + 1)
      resetExerciseState()
    } else if (retryQueue.length > 0) {
      setShowRetryInterstitial(true)
    } else {
      handleFinishLesson()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, exercises.length, retryQueue.length, score, theory, art])

  // "Reportar pergunta": hidden for this student now, saved so 2+ reports hide it for everyone.
  const [reportAnchor, setReportAnchor] = useState<HTMLElement | null>(null)
  const [reportedNote, setReportedNote] = useState(false)
  const handleReport = (reason: ReportReason) => {
    setReportAnchor(null)
    if (!exercise) return
    soundManager.playClick()
    reportQuestion(lessonKey(request), exercise, reason)
    dropFromReview(subject, exercise)
    setReportedNote(true)
    setTimeout(() => setReportedNote(false), 2600)
    // Not answered yet: the question leaves this lesson without counting.
    if (!answered) {
      resetExerciseState()
      // It was the last question: end here (nothing answered at all → just go back).
      if (index >= exercises.length - 1) {
        if (retryQueue.length) setShowRetryInterstitial(true)
        else if (score.total === 0) onBack()
        else handleFinishLesson()
        return
      }
      setExercises((prev) => prev.filter((_, i) => i !== index))
      setResults((prev) => prev.filter((_, i) => i !== index))
    }
  }

  const startRetryPhase = () => {
    setShowRetryInterstitial(false)
    setInRetryPhase(true)
    setExercises(retryQueue)
    setResults(retryQueue.map(() => null))
    setRetryQueue([])
    setIndex(0)
    resetExerciseState()
  }

  const handleRewardsClose = () => {
    setShowRewards(false)
    onComplete(rewardsData.xp, rewardsData.correct, rewardsData.total, rewardsData.gems, subject)
  }

  const audioLang = voiceLanguage(subject, lang)
  const handlePlayAudio = async () => {
    if (!exercise || isPlayingAudio || voiceLoad !== null) return
    setVoiceLoad(0)
    await playListeningAudio(exercise.audioText || exercise.question, audioLang,
      () => { setVoiceLoad(null); setIsPlayingAudio(true) },
      () => { setVoiceLoad(null); setIsPlayingAudio(false) },
      (f) => setVoiceLoad(f))
  }

  // As soon as the exercises exist (usually while the class is being read),
  // their listening sentences are turned into audio, so "Ouvir" plays at once.
  useEffect(() => {
    const texts = exercises.filter((e) => e.exerciseType === 'listening').map((e) => e.audioText || e.question)
    if (texts.length) preloadVoice(audioLang).then(() => prepareClips(texts, audioLang), () => { /* browser voice */ })
  }, [exercises, audioLang])

  // A new question (or leaving) stops the voice.
  useEffect(() => () => stopPiper(), [index, inRetryPhase])

  // Mivvi's voice loads on the loading screen, with the class, so listening
  // exercises play straight away. (Already stored → done at once.)
  const [voicePct, setVoicePct] = useState<number | 'done' | 'failed'>(0)
  useEffect(() => {
    let alive = true
    preloadVoice(audioLang, (f) => { if (alive) setVoicePct(Math.min(0.99, f)) })
      .then(() => { if (alive) setVoicePct('done') }, () => { if (alive) setVoicePct('failed') })
    return () => { alive = false }
  }, [audioLang])

  // Keyboard: 1–4 pick an option, Enter checks or continues.
  useEffect(() => {
    if (phase !== 'quiz' || showRewards || showRetryInterstitial || showExitDialog) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (answered) handleNext()
        else handleSubmit()
        return
      }
      if (!answered && hasOptions && document.activeElement?.tagName !== 'INPUT') {
        const n = Number(e.key)
        if (n >= 1 && n <= options.length) { setSelectedOption(options[n - 1]); soundManager.playSelect() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, showRewards, showRetryInterstitial, showExitDialog, answered, hasOptions, options, handleNext, handleSubmit])

  useEffect(() => { if (phase === 'quiz' && kind === 'typing' && !answered) typingRef.current?.focus() }, [phase, index, kind, answered])

  // ── Screens ─────────────────────────────────────────────────────────────────
  const inQuiz = phase === 'quiz' && !!exercise && !showRetryInterstitial
  const panel = (
    <LessonAIPanel open={aiOpen} onClose={() => setAiOpen(false)} mobile={narrow}
      answered={inQuiz ? answered : undefined}
      contextLabel={inQuiz ? `Pergunta ${index + 1}` : 'Aula'}
      contextText={inQuiz ? exercise.question : theory?.title || planTopic}
      context={{
        language: lang, name: userProfile?.name, schoolYear: userProfile?.schoolYear, subject,
        lesson: {
          topic: theory?.title || planTopic,
          summary: theory ? [theory.intro, ...theory.keyPoints].join(' ') : undefined,
          question: inQuiz ? exercise.question : undefined,
          options: inQuiz && hasOptions ? options : undefined,
          answered: inQuiz ? answered : undefined,
          correctAnswer: inQuiz && answered ? exercise.correctAnswer : undefined,
        },
      }} />
  )
  const aiButton = !aiOpen && (
    <Box component="button" onClick={() => { soundManager.playClick(); setAiOpen(true) }} aria-label="Pergunta ao Mivvi"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, height: 32, px: 1.25, border: 0, borderRadius: 999, bgcolor: cv.accentSoft, color: '#cfe3ff', font: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', '&:hover': { bgcolor: 'rgba(96,165,250,.26)' } }}>
      <Box component="img" src="/mivvi-logo.svg" alt="" sx={{ width: 20, height: 20, borderRadius: '6px' }} />{narrow ? 'Mivvi' : 'Pergunta ao Mivvi'}
    </Box>
  )

  const page = { minHeight: '100dvh', bgcolor: cv.bg, color: cv.text, textAlign: 'left' as const, fontFamily: cv.font }

  if (phase === 'loading' || (phase === 'quiz' && exState === 'loading')) {
    const steps = isPractice || phase === 'quiz' ? ['A escolher os temas', 'A escrever as perguntas', 'A rever as respostas'] : ['A abrir o programa do teu ano', 'A preparar a explicação', drawingNow ? 'A desenhar as ilustrações' : 'A escolher exemplos']
    return (
      <Box sx={{ ...page, display: 'grid', placeItems: 'center', px: 3 }}>
        <Box sx={{ width: '100%', maxWidth: 440, display: 'grid', justifyItems: 'center', textAlign: 'center', ...fadeUp() }}>
          <MivviLoader color={subjectColor(subject)} outfit={currentOutfit} />
          <Typography sx={{ fontSize: 13, color: cv.muted, mt: 2 }}>{subjectName(subject)}{lessonNumber ? ` · Lição ${lessonNumber}` : ''}</Typography>
          <Typography sx={{ fontFamily: cv.display, fontSize: 21, fontWeight: 700, letterSpacing: '-0.02em', mt: 0.5 }}>{planTopic || (isPractice ? 'Treino de revisão' : 'A preparar a tua aula')}</Typography>
          <Box component="ol" sx={{ listStyle: 'none', p: 0, m: '16px 0 0', display: 'grid', gap: 0.75, justifyItems: 'center' }}>
            {/* The class's steps, then (last) Mivvi's voice for the listening exercises — ticked in order */}
            {[...steps, voicePct === 'failed' ? null : 'A preparar a voz do Mivvi'].filter(Boolean).map((s, i) => {
              const voiceRow = i === steps.length
              const voiceDone = voicePct === 'done'
              // The voice only ticks after the three steps before it.
              const at = Math.min(loadStep, steps.length) + (loadStep >= steps.length && voiceDone ? 1 : 0)
              const done = i < at
              const pct = voiceRow && typeof voicePct === 'number' && voicePct > 0 ? ` · ${Math.round(voicePct * 100)}%` : ''
              return (
                <Box component="li" key={s} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, fontSize: 13.5, color: done ? cv.muted : cv.faint, ...(i === at && shimmer) }}>
                  {done && <Check sx={{ fontSize: 15, color: cv.green }} />}{s}{pct}
                </Box>
              )
            })}
          </Box>
          {waited >= 15 && (
            <Typography sx={{ fontSize: 13, color: cv.muted, mt: 2.5, maxWidth: 340, lineHeight: 1.5, animation: 'lsUp .3s ease both' }}>
              O Mivvi está com muita procura agora, por isso está a demorar mais. Continua a tentar{waited >= 45 ? '… quase lá' : ''}.
            </Typography>
          )}
          <Box component="button" onClick={() => onBack()} sx={{ ...pillGhost, mt: waited >= 15 ? 2.5 : 4 }}>Cancelar</Box>
        </Box>
      </Box>
    )
  }

  if (phase === 'theory' && theory) {
    return (
      <>
        <ExitConfirmDialog open={showExitDialog} language={lang} onConfirm={() => { setShowExitDialog(false); onBack(isTutorial) }} onCancel={() => setShowExitDialog(false)} outfit={currentOutfit} isTutorial={isTutorial} />
        <LessonTheoryView art={art} theory={theory} subject={subject} lessonNumber={lessonNumber} ready={exState === 'ready'} failed={exState === 'failed'}
          onRetry={() => loadExercises(theory)} onStart={() => setPhase('quiz')} onClose={() => setShowExitDialog(true)} rightInset={inset} extra={aiButton} />
        {panel}
      </>
    )
  }

  if (phase === 'review' && theory) {
    return (
      <>
        <LessonTheoryView mode="review" art={art} theory={theory} subject={subject} lessonNumber={lessonNumber} onStart={() => setPhase('quiz')} onClose={() => setPhase('quiz')} rightInset={inset} extra={aiButton} />
        {panel}
      </>
    )
  }

  if (exercises.length === 0) {
    return (
      <Box sx={{ ...page, display: 'grid', placeItems: 'center', px: 3, textAlign: 'center' }}>
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1, maxWidth: 380, ...fadeUp() }}>
          <Mascot size={80} mood="sad" outfit={currentOutfit} />
          <Typography sx={{ fontFamily: cv.display, fontSize: 21, fontWeight: 700, mt: 1.5 }}>Não consegui preparar esta lição</Typography>
          <Typography sx={{ color: cv.muted, fontSize: 14.5 }}>O Mivvi está com muitos pedidos agora. Tenta outra vez daqui a pouco.</Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            <Box component="button" onClick={() => loadExercises(theory)} sx={pillPrimary}>Tentar outra vez</Box>
            <Box component="button" onClick={() => onBack()} sx={pillSecondary}>Voltar</Box>
          </Box>
        </Box>
      </Box>
    )
  }

  if (showRetryInterstitial) {
    return (
      <Box sx={{ ...page, display: 'grid', placeItems: 'center', px: 3, textAlign: 'center' }}>
        <Box sx={{ display: 'grid', justifyItems: 'center', maxWidth: 400 }}>
          <Box sx={fadeUp()}><Mascot size={92} mood="thinking" outfit={currentOutfit} /></Box>
          <Typography sx={{ fontFamily: cv.display, fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em', mt: 2.25, ...fadeUp(0.06) }}>Vamos rever o que falhou</Typography>
          <Typography sx={{ color: cv.muted, mt: 1, fontSize: 14.5, ...fadeUp(0.1) }}>{retryQueue.length} {retryQueue.length === 1 ? 'pergunta volta' : 'perguntas voltam'} agora, para as acertares de vez.</Typography>
          <Box component="button" onClick={startRetryPhase} sx={{ ...pillPrimary, mt: 3, ...fadeUp(0.14) }}><Replay sx={{ fontSize: 18 }} />Rever agora</Box>
        </Box>
      </Box>
    )
  }

  // Safety: no question to show (e.g. the last one was just reported) → an empty page, never a crash.
  if (!exercise) return <Box sx={page} />

  const tone = outcome === 'right' ? cv.green : cv.coral
  const isLast = index === exercises.length - 1 && retryQueue.length === 0

  return (
    <>
      <ExitConfirmDialog open={showExitDialog} language={lang} onConfirm={() => { setShowExitDialog(false); onBack(isTutorial) }} onCancel={() => setShowExitDialog(false)} outfit={currentOutfit} isTutorial={isTutorial} />
      <LessonRewards open={showRewards} xpGained={rewardsData.xp} correctAnswers={rewardsData.correct} totalQuestions={rewardsData.total} gemsEarned={rewardsData.gems} onClose={handleRewardsClose} language={lang} outfit={currentOutfit} />

      {panel}
      <Box sx={{ ...page, display: 'flex', flexDirection: 'column', pb: '200px', pr: `${inset}px`, transition: 'padding-right .3s cubic-bezier(.22,1,.36,1)' }}>
        {/* Top: close, segmented progress, back to the class */}
        <Box sx={{ position: 'sticky', top: 0, zIndex: 5, bgcolor: cv.bg, pt: 'env(safe-area-inset-top, 0px)' }}>
          <Box sx={{ maxWidth: 640, mx: 'auto', display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, px: 1.5, height: 56 }}>
            <IconButton onClick={() => setShowExitDialog(true)} aria-label="Sair" sx={{ width: 34, height: 34 }}><Close sx={{ fontSize: 19 }} /></IconButton>
            {/* Same steps as the class: green or red once answered */}
            <StepDots color={subjectColor(subject)}
              states={exercises.map((_, i) => (i === index ? 'now' : results[i] === 'right' ? 'right' : results[i] === 'wrong' ? 'wrong' : 'next'))} />
            <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: cv.muted, fontVariantNumeric: 'tabular-nums', minWidth: 34, textAlign: 'right' }}>{index + 1}/{exercises.length}</Typography>
            {theory && (
              <IconButton onClick={() => { soundManager.playPage(); setPhase('review') }} aria-label="Rever a aula" title="Rever a aula" sx={{ width: 34, height: 34 }}><AutoStoriesOutlined sx={{ fontSize: 18 }} /></IconButton>
            )}
            <IconButton onClick={(e) => { soundManager.playClick(); setReportAnchor(e.currentTarget) }} aria-label="Reportar pergunta" title="Reportar pergunta" sx={{ width: 34, height: 34, color: cv.muted }}><FlagOutlined sx={{ fontSize: 18 }} /></IconButton>
            <Menu anchorEl={reportAnchor} open={!!reportAnchor} onClose={() => setReportAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{ sx: { mt: 1, borderRadius: '16px', bgcolor: '#222', color: cv.text, minWidth: 260, p: 0.5 } }}>
              <Typography sx={{ px: 1.5, pt: 1, pb: 0.75, fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: cv.muted }}>Reportar pergunta</Typography>
              {REPORT_REASONS.map(([id, label]) => (
                <MenuItem key={id} onClick={() => handleReport(id)} sx={{ borderRadius: '10px', fontSize: 14, py: 1 }}>{label}</MenuItem>
              ))}
            </Menu>
            {aiButton}
          </Box>
        </Box>

        {/* Question */}
        <Box key={`${inRetryPhase}-${index}`} component="main" sx={{ width: '100%', maxWidth: 600, mx: 'auto', px: 2, pt: { xs: 1.5, sm: 3.5 }, boxSizing: 'border-box' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 12.5, fontWeight: 500, color: cv.muted, ...fadeUp() }}>
            <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: KIND[kind].color }} />
            {inRetryPhase ? `Correção · ${KIND[kind].label}` : KIND[kind].label}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, mt: 1.5, ...fadeUp(0.04) }}>
            <Box sx={{ flexShrink: 0, mt: '-2px', animation: answered ? (outcome === 'right' ? 'lsHop .5s ease' : 'lsShake .45s ease') : 'none',
              '@keyframes lsHop': { '40%': { transform: 'translateY(-6px)' } },
              '@keyframes lsShake': { '20%, 60%': { transform: 'translateX(-3px)' }, '40%, 80%': { transform: 'translateX(3px)' } } }}>
              <Mascot size={38} outfit={currentOutfit} mood={answered ? (outcome === 'right' ? 'happy' : 'sad') : checking ? 'thinking' : 'idle'} />
            </Box>
            <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: { xs: 17.5, sm: 20 }, fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.35, pt: 0.25 }}>
              {exercise.question}
            </Typography>
          </Box>

          {/* Mivvi's hint, like a teacher leaning over */}
          {exercise.hint && !answered && (
            <Box sx={{ mt: 1.5, ...fadeUp(0.08) }}>
              {showHint ? (
                <Box sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start', p: '10px 12px', borderRadius: '14px', bgcolor: 'rgba(96,165,250,.07)', boxShadow: 'inset 0 0 0 1px rgba(96,165,250,.18)', animation: 'lsUp .25s ease both' }}>
                  <Mascot size={26} mood="thinking" animated={false} />
                  <Box>
                    <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: cv.accent }}>Pensa um pouco</Typography>
                    <Typography sx={{ fontSize: 14, lineHeight: 1.45, mt: 0.25 }}>{rich(exercise.hint)}</Typography>
                  </Box>
                </Box>
              ) : (
                <Box component="button" onClick={() => { setShowHint(true); soundManager.playClick() }} sx={pillGhost}>
                  Pedir ajuda ao Mivvi
                </Box>
              )}
            </Box>
          )}

          {exercise.visual && (
            <Box sx={{ mt: 2, ...fadeUp(0.08) }}>
              <QuestionVisual visual={exercise.visual} subject={subject} />
            </Box>
          )}

          {/* Listening player */}
          {kind === 'listening' && (
            <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1.5, p: '8px 12px 8px 8px', borderRadius: '16px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}`, ...fadeUp(0.1) }}>
              <Box component="button" onClick={handlePlayAudio} aria-label="Ouvir" sx={{ width: 42, height: 42, flexShrink: 0, border: 0, borderRadius: '50%', background: cv.send, color: '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center', '&:active': { transform: 'scale(.94)' } }}>
                <VolumeUp sx={{ fontSize: 21 }} />
              </Box>
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: '3px', height: 26 }} aria-hidden>
                {Array.from({ length: 26 }).map((_, i) => (
                  <Box key={i} sx={{ flex: 1, borderRadius: 999, bgcolor: isPlayingAudio ? cv.accent : '#3a3a3a', height: `${30 + Math.abs(Math.sin(i * 1.7)) * 70}%`,
                    animation: isPlayingAudio ? `lsWave .9s ease-in-out ${(i % 7) * 0.08}s infinite` : 'none',
                    '@keyframes lsWave': { '0%, 100%': { transform: 'scaleY(.45)' }, '50%': { transform: 'scaleY(1)' } } }} />
                ))}
              </Box>
              <Typography sx={{ fontSize: 12.5, color: cv.muted, minWidth: 56, textAlign: 'right', whiteSpace: 'nowrap' }}>
                {isPlayingAudio ? 'A tocar…' : voiceLoad !== null ? (voiceLoad > 0 && voiceLoad < 1 ? `A preparar a voz… ${Math.round(voiceLoad * 100)}%` : 'A preparar…') : 'Ouvir'}
              </Typography>
            </Box>
          )}

          {/* Options */}
          {hasOptions && (
            <Box sx={{ mt: 2, display: 'grid', gap: 0.75 }}>
              {options.map((option, i) => {
                const picked = selectedOption === option
                const isAnswer = normalizeAnswer(option) === normalizeAnswer(exercise.correctAnswer)
                const state = answered ? (isAnswer ? 'right' : picked ? 'wrong' : 'dim') : picked ? 'picked' : 'idle'
                const ring = { right: cv.green, wrong: cv.coral, picked: '#fff', idle: cv.border, dim: cv.border }[state]
                return (
                  <Box key={option + i} component="button" disabled={answered} onClick={() => { setSelectedOption(option); soundManager.playSelect() }}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', minHeight: 46, p: '7px 12px 7px 8px', border: 0, borderRadius: '14px', textAlign: 'left',
                      font: 'inherit', fontSize: 14.5, lineHeight: 1.35, color: cv.text, cursor: answered ? 'default' : 'pointer',
                      bgcolor: state === 'right' ? 'rgba(125,219,168,.1)' : state === 'wrong' ? 'rgba(255,159,136,.1)' : picked ? cv.surface : 'transparent',
                      boxShadow: `inset 0 0 0 ${state === 'idle' || state === 'dim' ? 1 : 1.5}px ${ring}`,
                      opacity: state === 'dim' ? 0.45 : 1,
                      transition: 'background-color .15s, box-shadow .15s, opacity .25s, transform .15s',
                      '&:hover:not(:disabled)': { bgcolor: picked ? cv.surface : 'rgba(255,255,255,.03)' },
                      '&:active:not(:disabled)': { transform: 'scale(.99)' },
                      ...fadeUp(0.1 + i * 0.04),
                    }}>
                    <Box component="span" sx={{ width: 26, height: 26, flexShrink: 0, borderRadius: '8px', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600,
                      bgcolor: state === 'right' ? cv.green : state === 'wrong' ? cv.coral : picked ? '#fff' : cv.surface, color: state === 'idle' || state === 'dim' ? cv.muted : '#0d0d0d' }}>
                      {state === 'right' ? <Check sx={{ fontSize: 16 }} /> : state === 'wrong' ? <Close sx={{ fontSize: 16 }} /> : String.fromCharCode(65 + i)}
                    </Box>
                    {option}
                  </Box>
                )
              })}
            </Box>
          )}

          {/* Typing */}
          {kind === 'typing' && (
            <Box sx={{ mt: 2, ...fadeUp(0.1) }}>
              <Box component="input" ref={typingRef} value={userAnswer} disabled={answered || checking} placeholder="Escreve aqui…" autoComplete="off" spellCheck={false}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUserAnswer(e.target.value)}
                sx={{ width: '100%', boxSizing: 'border-box', height: 50, px: 2, borderRadius: '14px', border: 0, outline: 'none', font: 'inherit', fontSize: 16, color: cv.text, bgcolor: cv.paper,
                  boxShadow: `inset 0 0 0 ${answered ? 1.5 : 1}px ${answered ? tone : cv.borderStrong}`, transition: 'box-shadow .15s',
                  '&:focus': { boxShadow: `inset 0 0 0 1.5px ${answered ? tone : 'rgba(255,255,255,.5)'}` }, '&::placeholder': { color: cv.faint } }} />
              {!answered && <Typography sx={{ fontSize: 12, color: cv.faint, mt: 0.75 }}>Não precisas de escrever igual: respostas com o mesmo sentido também contam.</Typography>}
            </Box>
          )}
        </Box>

        {reportedNote && (
          <Box sx={{ position: 'fixed', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 30, px: 2, py: 1, borderRadius: 999, bgcolor: '#2a2a2a', boxShadow: `inset 0 0 0 1px ${cv.border}, 0 10px 30px rgba(0,0,0,.4)`, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 1, animation: 'lsUp .25s ease both' }}>
            <Check sx={{ fontSize: 16, color: cv.green }} />Obrigado! Vamos rever esta pergunta.
          </Box>
        )}

        {/* Bottom sheet: check → result */}
        <Box sx={{ position: 'fixed', left: 0, right: `${inset}px`, bottom: 0, zIndex: 10, transition: 'right .3s cubic-bezier(.22,1,.36,1)' }}>
          {answered ? (
            <Box sx={{ maxWidth: 600, mx: 'auto', px: 1.5, pb: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
              <Box sx={{ p: 1.75, borderRadius: '20px', bgcolor: '#1f1f1f',
                boxShadow: `inset 0 0 0 1px ${outcome === 'right' ? 'rgba(125,219,168,.28)' : 'rgba(255,159,136,.28)'}, 0 16px 40px rgba(0,0,0,.55)`,
                animation: 'lsCard .35s cubic-bezier(.22,1,.36,1) both', '@keyframes lsCard': { from: { opacity: 0, transform: 'translateY(20px)' } } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <Mascot size={34} mood={outcome === 'right' ? 'happy' : 'sad'} outfit={currentOutfit} animated={false} />
                  <Typography sx={{ flex: 1, fontFamily: cv.display, fontSize: 17, fontWeight: 700, color: tone }}>
                    {outcome === 'wrong' ? 'Vamos perceber o erro' : aiFeedback?.feedback && aiFeedback.feedback.length < 28 ? aiFeedback.feedback : 'Muito bem!'}
                  </Typography>
                  <Box sx={{ width: 26, height: 26, borderRadius: '50%', bgcolor: tone, color: '#0d0d0d', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    {outcome === 'right' ? <Check sx={{ fontSize: 16 }} /> : <Close sx={{ fontSize: 16 }} />}
                  </Box>
                </Box>

                <Box sx={{ mt: 1.25, minHeight: 20 }}>
                  {aiFeedback ? (
                    <>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: cv.muted, mb: 0.5 }}>
                        {outcome === 'wrong' ? 'O que rever' : 'Porque está certa'}
                      </Typography>
                      <Typography sx={{ fontSize: 14, color: '#d4d4d8', lineHeight: 1.5, animation: 'lsUp .3s ease both' }}>{aiFeedback.explanation}</Typography>
                      {aiFeedback.encouragement && <Typography sx={{ fontSize: 12.5, color: cv.muted, lineHeight: 1.45, mt: 0.75 }}>{aiFeedback.encouragement}</Typography>}
                    </>
                  ) : (
                    <Typography sx={{ fontSize: 13, ...shimmer }}>O Mivvi está a preparar uma explicação…</Typography>
                  )}
                </Box>

                {outcome === 'wrong' && (
                  <Box sx={{ mt: 1.25, display: 'flex', alignItems: 'flex-start', gap: 1, p: '9px 11px', borderRadius: '12px', bgcolor: 'rgba(159,201,255,.08)', boxShadow: 'inset 0 0 0 1px rgba(159,201,255,.14)' }}>
                    <LightbulbOutlined sx={{ fontSize: 17, color: cv.accent, mt: '1px' }} />
                    <Typography sx={{ fontSize: 13.5, lineHeight: 1.45 }}><Box component="span" sx={{ color: cv.muted }}>Resposta certa: </Box><strong>{exercise.correctAnswer}</strong></Typography>
                  </Box>
                )}
                {acceptedSimilar && (
                  <Box sx={{ mt: 1.25, display: 'flex', alignItems: 'flex-start', gap: 1, p: '9px 11px', borderRadius: '12px', bgcolor: 'rgba(125,219,168,.08)' }}>
                    <Check sx={{ fontSize: 16, color: cv.green, mt: '1px' }} />
                    <Typography sx={{ fontSize: 13.5, lineHeight: 1.45 }}>A tua resposta também está certa. A forma habitual é <strong>{exercise.correctAnswer}</strong>.</Typography>
                  </Box>
                )}

                <Box component="button" onClick={handleNext} sx={{ ...pillPrimary, width: '100%', height: 44, mt: 1.5 }}>
                  {isLast ? 'Terminar' : 'Continuar'}<ArrowForward sx={{ fontSize: 17 }} />
                </Box>
              </Box>
            </Box>
          ) : (
            <Box sx={{ bgcolor: cv.bg, borderTop: `1px solid ${cv.border}` }}>
              <Box sx={{ maxWidth: 600, mx: 'auto', px: 2, pt: 1.5, pb: 'calc(12px + env(safe-area-inset-bottom, 0px))', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography sx={{ flex: 1, fontSize: 12, color: cv.faint, display: { xs: 'none', sm: 'block' } }}>{hasOptions ? 'Usa 1–4 e Enter' : 'Enter para verificar'}</Typography>
                <Box component="button" onClick={handleSubmit} disabled={!answer.trim() || checking} sx={{ ...pillPrimary, height: 46, minWidth: { xs: '100%', sm: 170 } }}>
                  {checking ? <><CircularProgress size={15} sx={{ color: cv.muted }} />A verificar…</> : 'Verificar'}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </>
  )
}

const pillBase = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 1, height: 42, px: 2.5, border: 0, borderRadius: 999,
  font: 'inherit', fontSize: 14.5, fontWeight: 600, cursor: 'pointer', transition: 'background-color .15s, opacity .15s, transform .15s',
  '&:active:not(:disabled)': { transform: 'scale(.98)' },
} as const
const pillPrimary = { ...pillBase, bgcolor: '#fff', color: '#0d0d0d', '&:hover:not(:disabled)': { bgcolor: '#e6e6e6' }, '&:disabled': { bgcolor: cv.surface, color: cv.faint, cursor: 'default' } }
const pillSecondary = { ...pillBase, bgcolor: 'transparent', color: cv.text, boxShadow: `inset 0 0 0 1px ${cv.borderStrong}`, '&:hover': { bgcolor: cv.surface } }
const pillGhost = { ...pillBase, height: 30, px: 1.5, fontSize: 13, fontWeight: 500, bgcolor: 'transparent', color: cv.muted, boxShadow: `inset 0 0 0 1px ${cv.border}`, '&:hover': { color: cv.text, bgcolor: 'rgba(255,255,255,.03)' } }
