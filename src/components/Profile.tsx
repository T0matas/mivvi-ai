import { Box, Typography } from '@mui/material'
import { EditOutlined, SchoolRounded, PersonAddAlt1Outlined, TuneRounded, QrCode2Rounded, AdminPanelSettingsRounded, NotificationsActiveRounded } from '@mui/icons-material'
import { Card, SettingsRow, Switch, Pill, ConfirmDialog, TextInput } from './ui'
import { useNavigate } from 'react-router-dom'
import { useIsAdmin } from '../services/admin'
import { remindersAvailable, enableReminders, disableReminders, useRemindersOn } from '../services/reminders'
import { SubjectTile } from './SubjectDoodle'
import { subjectName, yearLabel as ptYearLabel, courseInfo } from '../data/ptCurriculum'
import SubjectPicker from './SubjectPicker'
import { cv } from '../theme'
import { useState } from 'react'
import { UserProfile, UserProgress } from '../types'
import BeardMascot from './BeardMascot';
import { soundManager } from '../utils/soundEffects'
import { t } from '../utils/translations'

import SchoolYearDialog from './SchoolYearDialog'
import NameClaimDialog from './NameClaimDialog'
import { FriendsPanel } from './Friends'
import { FriendView } from '../services/useSocial'
import { PublicProfile, nameProblem, isNameFree, toHandle } from '../services/social'
import SocialSetup from './SocialSetup'
import { useAuthUser } from '../services/useSocial'

interface ProfileProps {
    userProfile: UserProfile
    userProgress: UserProgress
    onUpdateProfile?: (updates: Partial<UserProfile>) => void
    onClaimReward?: (amount: number) => void
    /** The signed-in student's public card (null without an account). */
    me?: PublicProfile | null
    social?: { friends: FriendView[]; incoming: FriendView[]; outgoing: FriendView[] }
    onAddFriend?: () => void
    onMessage?: (f: FriendView) => void
}

export default function Profile({ userProfile, userProgress, onUpdateProfile, me, social, onAddFriend, onMessage }: ProfileProps) {
    const user = useAuthUser()
    const admin = useIsAdmin()
    const [remindersOn, setRemindersOn] = useRemindersOn()
    const [reminderMsg, setReminderMsg] = useState('')
    const toggleReminders = async () => {
        soundManager.playClick()
        if (remindersOn) { await disableReminders(); setRemindersOn(false); return }
        const ok = await enableReminders().catch(() => false)
        setRemindersOn(ok)
        setReminderMsg(ok ? '' : 'Não foi possível ligar: permite as notificações do Mivvi nas definições do browser.')
    }
    const navigate = useNavigate()
    const [yearOpen, setYearOpen] = useState(false)
    const [claimOpen, setClaimOpen] = useState(false)

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [editName, setEditName] = useState('')
    const [nameError, setNameError] = useState('')

    // Restriction Dialog State
    const [isRestrictionDialogOpen, setIsRestrictionDialogOpen] = useState(false)
    const [restrictionMessage, setRestrictionMessage] = useState('')

    const lang = userProfile.language || 'pt-BR'


    const handleNameEditClick = () => {
        if (userProfile.lastNameChangeDate) {
            const lastChange = new Date(userProfile.lastNameChangeDate)
            const now = new Date()
            const diffTime = Math.abs(now.getTime() - lastChange.getTime())
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

            if (diffDays <= 15) {
                const daysRemaining = 15 - diffDays
                if (diffDays < 15) {
                    setRestrictionMessage(t('profile_name_restriction_error', lang).replace('{days}', daysRemaining.toString()))
                    setIsRestrictionDialogOpen(true)
                    return
                }
            }
        }
        if (me) { setClaimOpen(true); return }
        setEditName(userProfile.name || '')
        setIsEditDialogOpen(true)
    }

    const handleSaveName = async () => {
        const problem = nameProblem(editName)
        if (problem) { setNameError(problem); return }
        try {
            if (!(await isNameFree(editName))) { setNameError('Esse nome já existe. Escolhe outro.'); return }
        } catch { /* offline: checked again when an account is linked */ }

        onUpdateProfile?.({
            name: editName.trim(),
            lastNameChangeDate: new Date().toISOString()
        })
        soundManager.playSuccess()
        setIsEditDialogOpen(false)
        setNameError('')
    }

    const [pickerOpen, setPickerOpen] = useState(false)
    const [allSubjects, setAllSubjects] = useState(false)
    const SUBJECTS_SHOWN = 6
    const pt = lang.startsWith('pt')
    const heading = { fontSize: 15, fontWeight: 600 }
    const rise = (d: number) => ({ animation: `pfIn .45s cubic-bezier(.22,1,.36,1) ${d}s both`, '@keyframes pfIn': { from: { opacity: 0, transform: 'translateY(10px)' } } })
    const showReminders = !!user && remindersAvailable() && remindersOn !== null

    return (
        <Box component="div" sx={{ maxWidth: 760, mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2.5, sm: 4 }, pb: 4, boxSizing: 'border-box', textAlign: 'left', color: cv.text }}>
            {/* Identity: who, which year and course, lessons done */}
            <Card sx={rise(0)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, p: { xs: 2, sm: 2.5 } }}>
                    <Box sx={{ width: 60, height: 60, borderRadius: '18px', bgcolor: cv.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <BeardMascot size={46} variant="happy" outfit={userProgress.currentOutfit} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
                            <Typography component="h1" sx={{ fontFamily: cv.display, fontSize: { xs: 21, sm: 24 }, fontWeight: 700, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {userProfile.name || 'Estudante'}
                            </Typography>
                            <Box component="button" aria-label="Mudar o nome" onClick={handleNameEditClick} sx={{ width: 28, height: 28, border: 0, borderRadius: '50%', bgcolor: 'transparent', color: cv.faint, cursor: 'pointer', display: 'grid', placeItems: 'center', flexShrink: 0, '&:hover': { bgcolor: cv.surface, color: cv.text } }}>
                                <EditOutlined sx={{ fontSize: 15 }} />
                            </Box>
                        </Box>
                        <Typography sx={{ fontSize: 13.5, color: cv.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {[me?.handle && `@${me.handle}`, ptYearLabel(userProfile.schoolYear), courseInfo(userProfile.course)?.short, `${userProgress.completedLessons.length} ${userProgress.completedLessons.length === 1 ? 'lição' : 'lições'}`].filter(Boolean).join(' · ')}
                        </Typography>
                    </Box>
                    <Pill size="sm" icon={<SchoolRounded />} aria-label="Mudar ano" onClick={() => { soundManager.playClick(); setYearOpen(true) }}>
                        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Mudar ano</Box>
                    </Pill>
                </Box>
            </Card>

            {/* Settings: reminders and (for the administrator) the admin tools, as one list */}
            {(showReminders || admin) && (
                <Card sx={{ mt: 1.5, ...rise(0.08) }}>
                    {showReminders && (
                        <SettingsRow first icon={<NotificationsActiveRounded />} title="Lembretes" role="switch" ariaChecked={!!remindersOn} onClick={toggleReminders}
                            detail={reminderMsg ? <Box component="span" sx={{ color: cv.coral }}>{reminderMsg}</Box> : remindersOn ? 'Ligados: avisamos-te se passares 3 dias sem estudar.' : 'Recebe um aviso se passares 3 dias sem estudar.'}>
                            <Switch on={!!remindersOn} />
                        </SettingsRow>
                    )}
                    {admin && (
                        <SettingsRow first={!showReminders} icon={<AdminPanelSettingsRounded />} title="Administração" onClick={() => { soundManager.playClick(); navigate('/admin') }}
                            detail="Aulas, reports, estatísticas, moderação e erros. Só tu vês isto." />
                    )}
                </Card>
            )}

            {/* Subjects */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 4, mb: 1.5, ...rise(0.2) }}>
                <Typography sx={heading}>As tuas disciplinas <Box component="span" sx={{ color: cv.muted, fontWeight: 500 }}>· {userProfile.selectedSubjects.length}</Box></Typography>
                <Pill size="sm" icon={<TuneRounded />} onClick={() => { soundManager.playClick(); setPickerOpen(true) }}>{pt ? 'Editar' : 'Edit'}</Pill>
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, ...rise(0.24) }}>
                {(allSubjects ? userProfile.selectedSubjects : userProfile.selectedSubjects.slice(0, SUBJECTS_SHOWN)).map((s) => (
                    <Box key={s} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, p: 1, pr: 1.75, borderRadius: '16px', bgcolor: cv.paper, boxShadow: `inset 0 0 0 1px ${cv.border}` }}>
                        <SubjectTile subject={s} size={38} />
                        <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{subjectName(s)}</Typography>
                    </Box>
                ))}
                {userProfile.selectedSubjects.length > SUBJECTS_SHOWN && (
                    <Box component="button" onClick={() => { soundManager.playClick(); setAllSubjects((v) => !v) }}
                        sx={{ display: 'inline-flex', alignItems: 'center', height: 54, px: 1.75, border: 0, borderRadius: '16px', bgcolor: 'transparent', boxShadow: `inset 0 0 0 1px ${cv.borderStrong}`, color: cv.text, font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', '&:hover': { bgcolor: 'rgba(255,255,255,.04)' } }}>
                        {allSubjects ? 'Mostrar menos' : `+${userProfile.selectedSubjects.length - SUBJECTS_SHOWN} mais`}
                    </Box>
                )}
            </Box>

            {/* Friends */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 4, mb: 1.5, ...rise(0.28) }}>
                <Typography sx={heading}>Amigos{social ? <Box component="span" sx={{ color: cv.muted, fontWeight: 500 }}> · {social.friends.length}</Box> : null}</Typography>
                {me && <Pill size="sm" icon={<PersonAddAlt1Outlined />} onClick={onAddFriend}>Adicionar<QrCode2Rounded sx={{ color: cv.muted }} /></Pill>}
            </Box>
            <Box sx={rise(0.32)}>
                {me && social ? (
                    <FriendsPanel me={me} friends={social.friends} incoming={social.incoming} outgoing={social.outgoing} onAdd={() => onAddFriend?.()} onMessage={onMessage} />
                ) : (
                    <Card sx={{ p: 2.25 }}>
                        <SocialSetup user={user} userProfile={userProfile} xp={userProgress.xp} onUpdateProfile={onUpdateProfile} />
                    </Card>
                )}
            </Box>

            <SchoolYearDialog open={yearOpen} profile={userProfile} onClose={() => setYearOpen(false)} onSave={(u) => { onUpdateProfile?.(u); setYearOpen(false) }} />
            {me && (
                <NameClaimDialog open={claimOpen} uid={me.uid} currentName={userProfile.name || ''} title="Mudar o teu nome" text="O teu nome é o teu ID no Mivvi: tem de ser único. Só o podes mudar de 15 em 15 dias."
                    extra={{ year: userProfile.schoolYear, xp: userProgress.xp }} onClose={() => setClaimOpen(false)}
                    onDone={(name) => { onUpdateProfile?.({ name, handle: toHandle(name), lastNameChangeDate: new Date().toISOString() }); setClaimOpen(false) }} />
            )}

            <SubjectPicker open={pickerOpen} selected={userProfile.selectedSubjects} language={lang} schoolYear={userProfile.schoolYear} course={userProfile.course} onClose={() => setPickerOpen(false)}
                onSave={(subjects, course) => { onUpdateProfile?.({ selectedSubjects: subjects, ...(course && { course }) }); setPickerOpen(false) }} />

            {/* Edit name */}
            <ConfirmDialog open={isEditDialogOpen} mood="happy" outfit={userProgress.currentOutfit} title={t('profile_name_edit_title', lang)}
                confirmLabel={t('save', lang)} cancelLabel={t('cancel', lang)} onConfirm={handleSaveName} onClose={() => { setIsEditDialogOpen(false); setNameError('') }}>
                <TextInput autoFocus value={editName} placeholder={t('profile_name_placeholder', lang)} error={nameError} aria-label={t('profile_name_edit_title', lang)}
                    onChange={(e) => { setEditName(e.target.value); setNameError('') }} onKeyDown={(e) => { if (e.key === 'Enter') handleSaveName() }} />
            </ConfirmDialog>

            {/* Name change limit */}
            <ConfirmDialog open={isRestrictionDialogOpen} single mood="thinking" title="Ainda não podes mudar o nome" message={restrictionMessage}
                confirmLabel={t('profile_understood', lang)} onConfirm={() => setIsRestrictionDialogOpen(false)} onClose={() => setIsRestrictionDialogOpen(false)} />

        </Box>
    )
}
