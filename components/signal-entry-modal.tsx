"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { Plus, X } from "lucide-react"
import {
  createSignalEntryAction,
  initialSignalActionState,
  type SignalActionState,
  type SignalLedgerEntry,
} from "@/app/actions"

export function SignalEntryModal({
  onSignalCreated,
}: {
  onSignalCreated?: (entry: SignalLedgerEntry) => void
}) {
  const [open, setOpen] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const lastEntryIdRef = useRef<string | null>(null)

  const handleAction = async (previousState: SignalActionState, formData: FormData) => {
    setShowFeedback(true)
    return createSignalEntryAction(previousState, formData)
  }

  const [state, formAction, pending] = useActionState(handleAction, initialSignalActionState)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (state.ok && showFeedback) {
      if (state.entry && state.entry.id !== lastEntryIdRef.current) {
        lastEntryIdRef.current = state.entry.id
        onSignalCreated?.(state.entry)
      }
      formRef.current?.reset()
      setShowFeedback(false)
      setOpen(false)
    }
  }, [state.ok, state.entry, showFeedback, onSignalCreated])

  const openModal = () => {
    setShowFeedback(false)
    setOpen(true)
  }

  const closeModal = () => {
    setShowFeedback(false)
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        <Plus aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">New Signal Entry</span>
        <span className="sm:hidden">New signal</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="signal-entry-title"
        onCancel={(event) => {
          event.preventDefault()
          closeModal()
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeModal()
          }
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
              Telemetry intake
            </p>
            <h2 id="signal-entry-title" className="mt-2 text-xl font-medium">
              New Signal Entry
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a signal to the protocol ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close new signal entry modal"
            className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <form
          ref={formRef}
          action={formAction}
          className="flex flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6"
        >
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Title</span>
            <input
              name="title"
              required
              maxLength={120}
              className="min-h-11 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/40 placeholder:text-muted-foreground focus:ring-2"
              placeholder="e.g. Edge node handshake"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Category</span>
            <select
              name="category"
              required
              defaultValue=""
              className="min-h-11 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/40 focus:ring-2"
            >
              <option value="" disabled>
                Select a category
              </option>
              <option>Communication</option>
              <option>Security</option>
              <option>Infrastructure</option>
              <option>Verification</option>
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Details</span>
            <textarea
              name="details"
              required
              maxLength={1000}
              rows={4}
              className="resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none ring-primary/40 placeholder:text-muted-foreground focus:ring-2"
              placeholder="Describe the observed telemetry signal..."
            />
          </label>

          {showFeedback && state.message && (
            <p
              role={state.ok ? "status" : "alert"}
              className={`text-sm ${state.ok ? "text-emerald-400" : "text-destructive"}`}
            >
              {state.message}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeModal}
              disabled={pending}
              className="min-h-11 rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-wait disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Logging signal..." : "Log signal"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
