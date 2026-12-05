import { LogoutRounded } from '@mui/icons-material';
import { ConfirmDialog } from './ui';

// Leaving a lesson or exam: the app's standard dialog. Mivvi looks sad, and
// "Continuar" (stay) is the white pill.

interface ExitConfirmDialogProps {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    language?: string;
    outfit?: string;
    isTutorial?: boolean;
    /** Optional custom text (e.g. for the final exam). */
    title?: string;
    message?: string;
    confirmLabel?: string;
}

export default function ExitConfirmDialog({ open, onConfirm, onCancel, outfit = 'default', title, message, confirmLabel }: ExitConfirmDialogProps) {
    return (
        <ConfirmDialog open={open} danger mood="sad" outfit={outfit} zIndex={2100} onConfirm={onConfirm} onClose={onCancel}
            title={title || 'Sair da lição?'}
            message={message || 'O que fizeste nesta lição não fica guardado. Podes voltar a começá-la quando quiseres.'}
            confirmIcon={<LogoutRounded />} confirmLabel={confirmLabel || 'Sair'} cancelLabel="Continuar" />
    );
}
