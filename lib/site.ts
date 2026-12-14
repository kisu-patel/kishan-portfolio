/**
 * Static-hosting helpers. The site is a static export (next.config.mjs `output: 'export'`) served
 * from GitHub Pages under a sub-path, set at build time via NEXT_PUBLIC_BASE_PATH ('/kishan-portfolio'
 * in the Pages workflow, empty locally). next/link handles the prefix itself; plain <img>/<a> paths
 * to files in /public must go through asset().
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export const asset = (p: string): string => (p.startsWith('/') && !p.startsWith('//') ? BASE_PATH + p : p)

export const CONTACT_EMAIL = 'kishanpatel4999@gmail.com'

/** No server on a static host: hand the message to the visitor's mail app, pre-filled. */
export function sendViaEmail(form: { name: string; email: string; message: string }): void {
  const subject = `Portfolio enquiry from ${form.name}`
  const body = `${form.message}\n\n— ${form.name} (${form.email})`
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
