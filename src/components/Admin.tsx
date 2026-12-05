import { useEffect, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { DeleteOutlineRounded, RefreshRounded, BlockRounded, CheckRounded, FlagRounded } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useIsAdmin } from '../services/admin'
import { questionId } from '../services/sharedLessons'
import { subjectName } from '../data/ptCurriculum'
import { Exercise } from '../types'
import PrepareLessons from './PrepareLessons'
import { cv } from '../theme'
import { Loading } from './ui'

// The administrator's panel (/admin): prepare lessons ahead, review reported
// questions, see how the app is used, moderate the chat and read the errors
// students hit. Only the administrator gets in; the Firestore rules also only
// let the administrator change or delete things (admins/{uid}).

type Tab = 'prepare' | 'reports' | 'stats' | 'moderation' | 'errors'
const TABS: [Tab, string][] = [['prepare', 'Preparar aulas'], ['reports', 'Reports'], ['stats', 'Estatísticas'], ['moderation', 'Moderação'], ['errors', 'Erros']]

const card = { p: 2, borderRadius: '18px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }
const small = { display: 'inline-flex', alignItems: 'center', gap: 0.5, height: 32, px: 1.5, border: 0, borderRadius: 999, font: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', bgcolor: cv.surface, color: cv.text, '&:hover': { bgcolor: '#3a3a3a' }, '&:disabled': { opacity: 0.5, cursor: 'default' } } as const
const when = (ms: number) => new Date(ms).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** "v2_matematica_7ano_-_pt-PT_medium_L3_x" → "Matemática · 7ano · Lição 3" */
function lessonLabel(key: string) {
  if (key === 'practice') return 'Treino / revisão'
  const m = key.match(/^v\d+_(.+?)_(\d+ano|\d+medio)_.*_L(\d+)_/)
  return m ? `${subjectName(m[1])} · ${m[2].replace('ano', '.º ano').replace('medio', '.º sec.')} · Lição ${m[3]}` : key
}
const REASONS: Record<string, string> = { 'wrong-answer': 'resposta errada', confusing: 'confusa', 'wrong-image': 'imagem errada', other: 'outro', insult: 'insulto', bullying: 'bullying', inappropriate: 'impróprio', spam: 'spam' }

export default function Admin() {
  const admin = useIsAdmin()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('prepare')
  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: cv.bg, color: cv.text, textAlign: 'left' }}>
      <Box sx={{ maxWidth: 860, mx: 'auto', px: { xs: 2, sm: 3 }, py: 4 }}>
        <Box component="button" onClick={() => navigate('/dashboard')} sx={{ ...small, bgcolor: 'transparent', boxShadow: `inset 0 0 0 1px ${cv.border}`, mb: 2 }}>← Voltar</Box>
        <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>Administração</Typography>
        {admin === null ? <Typography sx={{ mt: 3, color: cv.muted }}>A verificar a tua conta…</Typography>
          : !admin ? <Typography sx={{ mt: 3, color: cv.coral }}>Esta página é só para o administrador do Mivvi.</Typography>
            : (
              <>
                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 2, mb: 3 }}>
                  {TABS.map(([id, label]) => (
                    <Box key={id} component="button" onClick={() => setTab(id)} sx={{ ...small, height: 36, px: 2, fontSize: 13.5, bgcolor: tab === id ? '#fff' : 'transparent', color: tab === id ? '#0d0d0d' : cv.muted, boxShadow: tab === id ? 'none' : `inset 0 0 0 1px ${cv.border}`, '&:hover': {} }}>{label}</Box>
                  ))}
                </Box>
                {tab === 'prepare' && <PrepareLessons embedded />}
                {tab === 'reports' && <Reports />}
                {tab === 'stats' && <Stats />}
                {tab === 'moderation' && <Moderation />}
                {tab === 'errors' && <Errors />}
              </>
            )}
      </Box>
    </Box>
  )
}

// ── Reported questions ──────────────────────────────────────────────────────

interface ReportGroup { lessonKey: string; qid: string; question: string; answer: string; count: number; reasons: Record<string, number>; ids: string[] }

function Reports() {
  const [groups, setGroups] = useState<ReportGroup[] | null>(null)
  const [busy, setBusy] = useState('')
  const load = async () => {
    const snap = await getDocs(collection(db, 'reports'))
    const map = new Map<string, ReportGroup>()
    snap.forEach((d) => {
      const r = d.data() as any
      const k = `${r.lessonKey}|${r.questionId}`
      const g: ReportGroup = map.get(k) || { lessonKey: r.lessonKey, qid: r.questionId, question: r.question, answer: r.correctAnswer, count: 0, reasons: {}, ids: [] }
      g.count++; g.reasons[r.reason] = (g.reasons[r.reason] || 0) + 1; g.ids.push(d.id)
      map.set(k, g)
    })
    setGroups([...map.values()].sort((a, b) => b.count - a.count))
  }
  useEffect(() => { load() }, [])
  const clear = (g: ReportGroup) => Promise.all(g.ids.map((id) => deleteDoc(doc(db, 'reports', id))))
  const act = async (g: ReportGroup, what: 'remove' | 'redo' | 'ignore') => {
    setBusy(`${g.lessonKey}|${g.qid}`)
    try {
      if (what === 'remove' && g.lessonKey !== 'practice') {
        const ref = doc(db, 'lessons', g.lessonKey)
        const snap = await getDoc(ref)
        if (snap.exists()) {
          const left = ((snap.data().exercises || []) as Exercise[]).filter((ex) => questionId(ex) !== g.qid)
          if (left.length >= 4) await updateDoc(ref, { exercises: left })
          else await deleteDoc(ref) // too few left: the lesson is made again next time
        }
      }
      if (what === 'redo' && g.lessonKey !== 'practice') {
        await deleteDoc(doc(db, 'lessons', g.lessonKey))
        await Promise.all(['a2', 'a3', 'a4'].map((v) => deleteDoc(doc(db, 'lessonArt', `${g.lessonKey}_${v}`)).catch(() => {})))
      }
      await clear(g)
      await load()
    } finally { setBusy('') }
  }
  if (!groups) return <Loading label="A carregar aulas…" />
  if (!groups.length) return <Typography sx={{ color: cv.muted }}>Não há perguntas reportadas. 🎉</Typography>
  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      {groups.map((g) => {
        const k = `${g.lessonKey}|${g.qid}`
        return (
          <Box key={k} sx={card}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 12.5, color: cv.muted }}>
              <FlagRounded sx={{ fontSize: 16, color: cv.coral }} />{g.count} {g.count === 1 ? 'report' : 'reports'} · {lessonLabel(g.lessonKey)}
            </Box>
            <Typography sx={{ fontWeight: 600, mt: 1 }}>{g.question}</Typography>
            <Typography sx={{ fontSize: 13.5, color: cv.muted, mt: 0.5 }}>Resposta certa: <b style={{ color: '#fff' }}>{g.answer}</b> · Motivos: {Object.entries(g.reasons).map(([r, n]) => `${REASONS[r] || r} (${n})`).join(', ')}</Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 1.5 }}>
              {g.lessonKey !== 'practice' && <Box component="button" disabled={busy === k} onClick={() => act(g, 'remove')} sx={small}><DeleteOutlineRounded sx={{ fontSize: 16 }} />Apagar a pergunta</Box>}
              {g.lessonKey !== 'practice' && <Box component="button" disabled={busy === k} onClick={() => act(g, 'redo')} sx={small}><RefreshRounded sx={{ fontSize: 16 }} />Refazer a aula toda</Box>}
              <Box component="button" disabled={busy === k} onClick={() => act(g, 'ignore')} sx={small}><CheckRounded sx={{ fontSize: 16 }} />Está bem, ignorar</Box>
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

// ── Numbers ─────────────────────────────────────────────────────────────────

const STAT_ITEMS: [string, string][] = [['users', 'Alunos com conta'], ['lessons', 'Aulas partilhadas'], ['lessonArt', 'Aulas com desenhos'], ['plans', 'Planos de disciplinas'], ['groups', 'Grupos de estudo'], ['reports', 'Perguntas reportadas'], ['chatReports', 'Reports do chat'], ['bans', 'Contas bloqueadas'], ['errors', 'Erros registados']]

function Stats() {
  const [n, setN] = useState<Record<string, number | null>>({})
  useEffect(() => {
    STAT_ITEMS.forEach(([c]) => getCountFromServer(collection(db, c)).then((s) => setN((p) => ({ ...p, [c]: s.data().count })), () => setN((p) => ({ ...p, [c]: null }))))
  }, [])
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 1.25 }}>
      {STAT_ITEMS.map(([c, label]) => (
        <Box key={c} sx={card}>
          <Typography sx={{ fontFamily: cv.display, fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em' }}>{n[c] === undefined ? '…' : n[c] === null ? '—' : n[c]}</Typography>
          <Typography sx={{ fontSize: 13, color: cv.muted }}>{label}</Typography>
        </Box>
      ))}
    </Box>
  )
}

// ── Chat moderation ─────────────────────────────────────────────────────────

function Moderation() {
  const [reports, setReports] = useState<any[] | null>(null)
  const [bans, setBans] = useState<any[]>([])
  const load = async () => {
    const r = await getDocs(query(collection(db, 'chatReports'), orderBy('at', 'desc'), limit(100)))
    setReports(r.docs.map((d) => ({ id: d.id, ...d.data() })))
    const b = await getDocs(collection(db, 'bans'))
    setBans(b.docs.map((d) => ({ uid: d.id, ...d.data() })))
  }
  useEffect(() => { load() }, [])
  const ban = async (uid: string, name: string, reason: string) => { await setDoc(doc(db, 'bans', uid), { name, reason, at: Date.now() }); await load() }
  const unban = async (uid: string) => { await deleteDoc(doc(db, 'bans', uid)); await load() }
  const ignore = async (id: string) => { await deleteDoc(doc(db, 'chatReports', id)); await load() }
  if (!reports) return <Loading label="A carregar reports…" />
  const banned = new Set(bans.map((b) => b.uid))
  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      {!reports.length && <Typography sx={{ color: cv.muted }}>Não há mensagens reportadas.</Typography>}
      {reports.map((r) => (
        <Box key={r.id} sx={card}>
          <Typography sx={{ fontSize: 12.5, color: cv.muted }}><FlagRounded sx={{ fontSize: 14, color: cv.coral, verticalAlign: '-2px', mr: 0.5 }} />{REASONS[r.reason] || r.reason} · sobre <b style={{ color: '#fff' }}>{r.aboutName || r.about}</b> · {when(r.at)}</Typography>
          {(r.text || (r.kind && r.kind !== 'text')) && <Typography sx={{ mt: 1, p: 1.25, borderRadius: '12px', bgcolor: cv.bg, fontSize: 14 }}>{r.text ? `“${r.text}”` : `(${r.kind})`}</Typography>}
          <Box sx={{ display: 'flex', gap: 0.75, mt: 1.5 }}>
            {banned.has(r.about)
              ? <Box component="button" onClick={() => unban(r.about)} sx={small}>Desbloquear</Box>
              : <Box component="button" onClick={() => ban(r.about, r.aboutName || '', r.reason)} sx={{ ...small, bgcolor: 'rgba(255,159,136,.15)', color: cv.coral }}><BlockRounded sx={{ fontSize: 16 }} />Bloquear no chat</Box>}
            <Box component="button" onClick={() => ignore(r.id)} sx={small}><CheckRounded sx={{ fontSize: 16 }} />Ignorar</Box>
          </Box>
        </Box>
      ))}
      {bans.length > 0 && (
        <Box sx={{ ...card, mt: 1 }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>Contas bloqueadas</Typography>
          {bans.map((b) => (
            <Box key={b.uid} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.75 }}>
              <Typography sx={{ flex: 1, fontSize: 14 }}>{b.name || b.uid} <span style={{ color: cv.faint }}>· {REASONS[b.reason] || b.reason || ''}</span></Typography>
              <Box component="button" onClick={() => unban(b.uid)} sx={small}>Desbloquear</Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}

// ── Errors students hit ─────────────────────────────────────────────────────

function Errors() {
  const [list, setList] = useState<any[] | null>(null)
  const load = async () => {
    const r = await getDocs(query(collection(db, 'errors'), orderBy('at', 'desc'), limit(80)))
    setList(r.docs.map((d) => ({ id: d.id, ...d.data() })))
  }
  useEffect(() => { load() }, [])
  const clearAll = async () => { if (!list) return; await Promise.all(list.map((e) => deleteDoc(doc(db, 'errors', e.id)))); await load() }
  if (!list) return <Loading label="A carregar…" />
  if (!list.length) return <Typography sx={{ color: cv.muted }}>Nenhum erro registado. 🎉</Typography>
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box component="button" onClick={clearAll} sx={{ ...small, justifySelf: 'start' }}><DeleteOutlineRounded sx={{ fontSize: 16 }} />Limpar todos</Box>
      {list.map((e) => (
        <Box key={e.id} sx={{ ...card, p: 1.5 }}>
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: cv.coral, wordBreak: 'break-word' }}>{e.message}</Typography>
          <Typography sx={{ fontSize: 12, color: cv.muted, mt: 0.5 }}>{when(e.at)} · {e.url}</Typography>
          {e.stack && <Box component="pre" sx={{ m: 0, mt: 1, fontSize: 11, color: cv.faint, whiteSpace: 'pre-wrap', maxHeight: 120, overflow: 'auto' }}>{e.stack}</Box>}
        </Box>
      ))}
    </Box>
  )
}

