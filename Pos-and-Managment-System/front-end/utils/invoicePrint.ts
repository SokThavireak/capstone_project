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
  options: { newTab?: boolean; from?: 'pos' | 'sales' } = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!import.meta.client) {
      resolve(false)
      return
    }

    const queryParams = new URLSearchParams()
    if (invoiceId) queryParams.set('id', String(invoiceId))
    if (options.from) queryParams.set('from', options.from)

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

    let hasPrinted = false

    const doPrint = () => {
      if (hasPrinted) return
      hasPrinted = true

      try {
        const frameWindow = frame?.contentWindow
        if (!frameWindow) {
          window.open(url, '_blank')
          resolve(true)
          return
        }

        frameWindow.focus()
        setTimeout(() => {
          frameWindow.print()
          resolve(true)
        }, 250)
      } catch (err) {
        console.warn('Iframe printing encountered an issue, opening dedicated print tab:', err)
        window.open(url, '_blank')
        resolve(true)
      }
    }

    frame.onload = () => {
      doPrint()
    }

    document.body.appendChild(frame)
    frame.src = url

    // Fallback timer if onload does not fire within 3 seconds
    setTimeout(() => {
      if (!hasPrinted) {
        doPrint()
      }
    }, 3000)
  })
}
