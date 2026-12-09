"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react";
import { cn } from "../lib/utils";

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
        "data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className
      )}
      {...props}
    />
  )
}

/** Tipos de input em que a Selection API funciona; nos demais (number, date,
 *  email...) ler `selectionStart` lanca InvalidStateError. */
const SELECTABLE_INPUTS = new Set(["text", "search", "url", "tel", "password"])

function DialogContent({
  className,
  children,
  showCloseButton = true,
  flush = false,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  /** Janela que monta o próprio layout (cabeçalho, corpo e rodapé seus): sem padding nem espaço entre os filhos. */
  flush?: boolean
}) {
  /** Ao abrir, o FocusScope do Radix chama `.select()` no primeiro input, o que
   *  deixa o valor inteiro marcado — digitar apagava o que ja estava la. Aqui o
   *  cursor vai pro fim; quem quiser o comportamento antigo passa o proprio
   *  `onOpenAutoFocus`. */
  const handleOpenAutoFocus = (event: Event) => {
    onOpenAutoFocus?.(event)
    if (event.defaultPrevented) return

    requestAnimationFrame(() => {
      const el = document.activeElement
      if (el instanceof HTMLInputElement && SELECTABLE_INPUTS.has(el.type)) {
        el.setSelectionRange(el.value.length, el.value.length)
      }
    })
  }

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        onOpenAutoFocus={handleOpenAutoFocus}
        data-slot="dialog-content"
        data-flush={flush ? "" : undefined}
        className={cn(
          "[&_.grid>*]:min-w-0 group/dlg bg-card text-card-foreground border-border [--dialog-pad:1.5rem]",
          "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
          "data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed",
          "top-[50%] left-[50%] z-50 grid grid-cols-[minmax(0,1fr)] w-[calc(100vw-2rem)]",
          "max-w-[calc(100vw-2rem)] min-w-0 translate-x-[-50%] translate-y-[-50%] max-h-[calc(100dvh-2rem)]",
          "overflow-y-auto overscroll-contain gap-4 rounded-xl border p-6 shadow-lg duration-200",
          "outline-none sm:w-full sm:max-w-lg",
          "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:max-w-none",
          "max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0",
          "max-sm:border-b-0 max-sm:data-[state=open]:slide-in-from-bottom",
          "max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:zoom-in-100",
          "max-sm:data-[state=closed]:zoom-out-100 max-sm:[--dialog-pad:1rem] max-sm:p-4",
          flush && "gap-0 p-0 [--dialog-pad:0px] max-sm:p-0 max-sm:[--dialog-pad:0px]",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <div data-slot="dialog-close-anchor" className="pointer-events-none sticky top-0 z-20 col-start-1 row-start-1 h-0 self-start">
            <DialogPrimitive.Close
              data-slot="dialog-close"
              className={cn(
                "pointer-events-auto text-muted-foreground hover:text-foreground hover:bg-accent",
                // Centrado na linha do título (1,4rem de altura) e com o X rente à margem do conteúdo.
                "focus-visible:ring-ring absolute top-[-0.675rem] right-[-0.875rem] md:top-[-0.425rem]",
                "md:right-[-0.625rem] group-data-[flush]/dlg:top-3 group-data-[flush]/dlg:right-2",
                "grid size-11 place-items-center rounded-lg",
                "transition-colors focus-visible:ring-2 focus-visible:outline-hidden",
                "disabled:pointer-events-none md:size-9 [&_svg]:pointer-events-none [&_svg]:shrink-0",
                "[&_svg:not([class*='size-'])]:size-4",
              )}
            >
              <XIcon />
              <span className="sr-only">Fechar</span>
            </DialogPrimitive.Close>
          </div>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        // Mesma célula do botão de fechar (row-start-1): o X fica na linha do título sem empurrar o cabeçalho.
        "bg-card border-border sticky top-[calc(-1*var(--dialog-pad))] z-10 col-start-1 row-start-1 -mx-[var(--dialog-pad)]",
        "-mt-[var(--dialog-pad)] flex flex-col gap-1 border-b px-[var(--dialog-pad)] pt-[var(--dialog-pad)]",
        "pr-[calc(var(--dialog-pad)+2rem)] pb-4 text-left",
        className
      )}
      {...props}
    />
  )
}

/** Corpo para janelas que montam o próprio layout (flex coluna, p-0): rola sozinho entre cabeçalho e rodapé. */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "bg-muted/40 border-border sticky bottom-[calc(-1*var(--dialog-pad))] z-10 -mx-[var(--dialog-pad)]",
        "-mb-[var(--dialog-pad)] flex flex-col-reverse gap-2 border-t px-[var(--dialog-pad)] pt-4",
        "pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-display text-lg leading-tight font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
