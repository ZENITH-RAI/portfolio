import { useEffect, useRef, type KeyboardEvent } from 'react'
import { Download, ExternalLink, X } from 'lucide-react'
import type { InternshipDocument } from '../portfolio'

type DocumentPreviewModalProps = {
  documents: InternshipDocument[]
  activeDoc: InternshipDocument | null
  onSelectDoc: (doc: InternshipDocument) => void
  onClose: () => void
}

export function DocumentPreviewModal({
  documents,
  activeDoc,
  onSelectDoc,
  onClose,
}: DocumentPreviewModalProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!activeDoc) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus({ preventScroll: true }))

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && documents.length > 1) {
        const currentIndex = documents.findIndex((doc) => doc.id === activeDoc.id)
        if (currentIndex === -1) return
        const delta = event.key === 'ArrowRight' ? 1 : -1
        const nextIndex = (currentIndex + delta + documents.length) % documents.length
        onSelectDoc(documents[nextIndex])
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [activeDoc, documents, onClose, onSelectDoc])

  if (!activeDoc) return null

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) return
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-preview-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDialogKeyDown}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="doc-preview-title" className="text-lg font-semibold text-slate-900">
              {activeDoc.title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{activeDoc.subtitle}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-3 sm:p-5">
          <img
            src={activeDoc.src}
            alt={activeDoc.title}
            className="max-h-[calc(100dvh-14rem)] w-auto max-w-full rounded-xl bg-white object-contain shadow-md"
          />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {documents.map((doc) => {
              const selected = doc.id === activeDoc.id
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onSelectDoc(doc)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                    selected
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {doc.label}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={activeDoc.src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <ExternalLink className="size-3.5" />
              Open in new tab
            </a>
            <a
              href={activeDoc.src}
              download={activeDoc.fileName}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Download className="size-3.5" />
              Download
            </a>
          </div>
        </footer>
      </section>
    </div>
  )
}
