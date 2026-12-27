import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Toast = { id: number; message: string; type?: 'success' | 'error' | 'info' }
type ToastContextValue = { show: (message: string, type?: Toast['type']) => void }

const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within Toaster')
  return ctx
}

export function Toaster({ children }: { children?: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 6000)
  }, [])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[80] space-y-2 font-body" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="eg-enter flex items-center gap-3 rounded-2xl bg-navy-950 px-4 py-3.5 text-[15px] font-semibold text-white shadow-raised">
            <span
              className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${
                t.type === 'success' ? 'bg-sun-500' : t.type === 'error' ? 'bg-clay-700' : 'bg-current-300'
              }`}
              aria-hidden="true"
            />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
