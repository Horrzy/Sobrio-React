// Autor: Jan Raška
// Zpetna vazba pro uzivatele - trvaly chybovy banner a docasna Undo lista po smazani.

import type { UndoNotice } from '../store'

type ErrorBannerProps = {
  message: string | null
  onClose: () => void
}

export function ErrorBanner({ message, onClose }: ErrorBannerProps) {
  if (!message) return null

  return (
    <div className="error-banner" role="alert">
      <span>{message}</span>
      <button type="button" className="icon-close" onClick={onClose} aria-label="Zavřít upozornění">
        ×
      </button>
    </div>
  )
}

type UndoToastProps = {
  notice: UndoNotice | null
  onUndo: () => void
  onDismiss: () => void
}

export function UndoToast({ notice, onUndo, onDismiss }: UndoToastProps) {
  if (!notice) return null

  return (
    <div className="undo-toast" role="status" aria-live="polite">
      <span>{notice.label}</span>
      <div className="undo-toast-actions">
        <button type="button" className="undo-btn" onClick={onUndo}>
          Zpět
        </button>
        <button type="button" className="icon-close" onClick={onDismiss} aria-label="Zavřít">
          ×
        </button>
      </div>
    </div>
  )
}
