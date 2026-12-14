/**
 * Isolated A5 Invoice Printing Utility
 * 
 * Solves the critical issue where window.print() prints the entire parent page
 * along with modal popups and backgrounds.
 * 
 * Uses a dedicated, sandboxed hidden iframe pointing to `/print/invoice`, which
 * renders with `definePageMeta({ layout: false })`.
 * Calling print on the iframe isolates the print tree 100% to the A5 document.
 */

export function printA5InvoiceIsolated(
  invoiceId?: string | number,
  options: { newTab?: boolean; from?: 'pos' | 'sales'; format?: 'a5' | '80mm' } = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!import.meta.client) {
      resolve(false)
      return
    }

    const queryParams = new URLSearchParams()
    if (invoiceId) queryParams.set('id', String(invoiceId))
    if (options.from) queryParams.set('from', options.from)
    if (options.format) queryParams.set('format', options.format)

    const url = `/print/invoice?${queryParams.toString()}`

    // If user requests a new tab or if popup window is preferred
    if (options.newTab) {
      window.open(url, '_blank')
      resolve(true)
      return
    }

    // Reuse or create hidden isolated print iframe
    const IFRAME_ID = 'atelier-isolated-print-frame'
    let frame = document.getElementById(IFRAME_ID) as HTMLIFrameElement | null

    if (frame) {
      frame.remove() // Clean previous frame
    }

    frame = document.createElement('iframe')
    frame.id = IFRAME_ID
    frame.setAttribute('aria-hidden', 'true')
    frame.style.position = 'fixed'
    frame.style.right = '0'
    frame.style.bottom = '0'
    frame.style.width = '0'
    frame.style.height = '0'
    frame.style.border = '0'
    frame.style.opacity = '0'
    frame.style.pointerEvents = 'none'

    let observer: MutationObserver | undefined
    let finished = false
    const finish = (printed: boolean) => {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      observer?.disconnect()
      if (!printed) frame.remove()
      resolve(printed)
    }
    const timeout = setTimeout(() => finish(false), 10000)

    frame.onload = () => {
      const document = frame.contentDocument
      const frameWindow = frame.contentWindow
      if (!document || !frameWindow) {
        finish(false)
        return
      }

      const ready = () => document.querySelector('[data-invoice-ready]')
      const print = async () => {
        try {
          await document.fonts.ready
          if (finished) return
          frameWindow.focus()
          frameWindow.print()
          finish(true)
        } catch {
          finish(false)
        }
      }

      if (ready()) {
        void print()
        return
      }

      observer = new MutationObserver(() => {
        if (!ready()) return
        observer?.disconnect()
        void print()
      })
      observer.observe(document.body, { childList: true, subtree: true })
    }

    frame.src = url
    document.body.appendChild(frame)
  })
}
