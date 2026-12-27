import { useEffect } from 'react'
import { Button } from './Button'

type ModalProps = {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  footer?: React.ReactNode
  closeOnOverlay?: boolean
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  closeOnOverlay = true,
}: ModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    if (open) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-navy-950/60"
        onClick={closeOnOverlay ? onClose : undefined}
        aria-hidden
      />
      <div
        className="relative bg-surface rounded-3xl shadow-raised font-body w-full max-w-md max-h-[90vh] overflow-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {title && (
          <div className="flex items-center justify-between p-4 border-b border-ink-200">
            <h2 id="modal-title" className="font-display text-xl font-bold text-ink-950">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="h-10 w-10 rounded-full hover:bg-ink-100 text-ink-700"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        )}
        <div className="p-4">{children}</div>
        <div className="flex justify-end gap-2 p-4 border-t border-ink-200">
          {footer !== undefined ? footer : (
            <Button variant="primary" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
