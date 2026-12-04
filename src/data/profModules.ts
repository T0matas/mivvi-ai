import { PROF_PROGRAMMES, ProfModule, ProfProgramme } from './profModulesData'
import { courseInfo, yearNumber } from './ptCurriculum'

// Modules of the professional courses. Each subject follows an official
// programme split into modules over the three years (10.º, 11.º, 12.º): the
// mandatory ones are the course's core and the student picks the optional ones.
// The year's lesson plan is then built only from the student's modules.

export type { ProfModule, ProfProgramme }

/** Which programme a subject follows in a professional course (same table as the server's curriculum). */
const SUBJECT_PROGRAMME: Record<string, string> = {
  portugues: 'socio_portugues', ingles: 'socio_ingles', tic: 'socio_tic',
  matematica: 'cien_matematica', fisica_quimica_prof: 'cien_fisica_quimica', geografia: 'cien_geografia', economia_prof: 'cien_economia',
  psicologia_prof: 'cien_psicologia', estudo_movimento: 'cien_estudo_movimento', biologia: 'cien_biologia',
  psi: 'psi_psi', redes: 'psi_redes', sistemas_operativos: 'psi_so', arquitetura_computadores: 'psi_arq',
  eletronica: 'gei_eletronica', sistemas_digitais: 'gei_sdac',
  turismo_info: 'tur_info', operacoes_tecnicas: 'tur_operacoes',
  tecnologia_alimentar: 'coz_cozinha', servicos_cozinha: 'coz_cozinha',
  contabilidade: 'ges_contabilidade', organizar_gerir: 'ges_gestao',
}

export const isProfCourse = (course?: string | null) => courseInfo(course)?.type === 'prof'

function programmeId(subject: string, course: string): string | null {
  if (course === 'gei' && subject === 'redes') return 'gei_dados'
  if (course === 'gei' && subject === 'arquitetura_computadores') return 'gei_sdac'
  if (subject === 'gestao_controlo') return course === 'ges' ? 'ges_calculo' : 'coz_cozinha'
  return SUBJECT_PROGRAMME[subject] || null
}

export interface YearModules {
  programme: string
  mandatory: ProfModule[]
  optional: ProfModule[]
  /** How many optional modules to choose, when the programme says so. */
  pick?: number
}

/** This year's modules of a subject (a third of the programme per year, in order), or null if it has none. */
export function yearModules(subject: string, course?: string | null, year?: string | null): YearModules | null {
  if (!course || !isProfCourse(course)) return null
  const id = programmeId(subject, course)
  const prog = id ? PROF_PROGRAMMES[id] : null
  const n = yearNumber(year)
  if (!prog || n < 10) return null
  const size = Math.ceil(prog.modules.length / 3)
  const part = Math.min(2, n - 10)
  const mine = prog.modules.slice(part * size, part * size + size)
  if (!mine.length) return null
  const optional = mine.filter((m) => m.optional)
  return { programme: prog.title, mandatory: mine.filter((m) => !m.optional), optional, pick: prog.pick ? Math.min(prog.pick, optional.length) : undefined }
}

/** The modules a student follows: the year's mandatory ones plus the optional ones they chose. */
export function chosenModules(subject: string, course: string | null | undefined, year: string | null | undefined, picked: string[] | undefined): ProfModule[] | null {
  const ym = yearModules(subject, course, year)
  if (!ym) return null
  return [...ym.mandatory, ...ym.optional.filter((m) => picked?.includes(m.n))]
}
