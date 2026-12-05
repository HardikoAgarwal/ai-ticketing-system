import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE = 'https://helpdeskai.hardikagarwal.in'
const BRAND = 'Helpdesk AI'
const HOME_TITLE = `${BRAND} | AI triage and cited replies for support teams`
const HOME_DESCRIPTION =
  'A multi-workspace support desk where AI triages every ticket, spots duplicates and sentiment, and drafts replies grounded in your knowledge base, with citations.'
const PRIVATE_DESCRIPTION = 'Helpdesk AI: a support desk where AI triages tickets and drafts replies with citations.'

export interface PageMeta {
  title: string
  description: string
  /** Only the public landing page belongs in search results; the app and sign-in pages do not. */
  index: boolean
}

/** Page names inside the app, matched in order against the path. */
const APP_PAGES: [RegExp, string][] = [
  [/^\/w\/[^/]+\/agent\/?$/, 'Home'],
  [/^\/w\/[^/]+\/agent\/tickets\/history\/?$/, 'Ticket history'],
  [/^\/w\/[^/]+\/agent\/tickets\/[^/]+\/?$/, 'Ticket'],
  [/^\/w\/[^/]+\/agent\/tickets\/?$/, 'Active tickets'],
  [/^\/w\/[^/]+\/agent\/knowledge\/(new|[^/]+)\/?$/, 'Article editor'],
  [/^\/w\/[^/]+\/agent\/knowledge\/?$/, 'Knowledge base'],
  [/^\/w\/[^/]+\/agent\/settings(\/[^/]+)?\/?$/, 'Settings'],
  [/^\/w\/[^/]+\/agent\/users\/?$/, 'Manage users'],
  [/^\/w\/[^/]+\/help\/tickets\/new\/?$/, 'New ticket'],
  [/^\/w\/[^/]+\/help\/tickets\/[^/]+\/?$/, 'Your ticket'],
  [/^\/w\/[^/]+\/help\/?$/, 'Your tickets'],
]

const KNOWN_PRIVATE: [RegExp, string][] = [
  [/^\/login\/?$/, 'Sign in'],
  [/^\/invite\/[^/]+\/?$/, 'Accept your invite'],
  [/^\/_(design|setup-preview)\/?$/, 'Preview'],
]

export function metaFor(pathname: string): PageMeta {
  if (pathname === '/' || pathname === '') return { title: HOME_TITLE, description: HOME_DESCRIPTION, index: true }
  const name = [...APP_PAGES, ...KNOWN_PRIVATE].find(([re]) => re.test(pathname))?.[1] ?? 'Page not found'
  return { title: `${name} · ${BRAND}`, description: PRIVATE_DESCRIPTION, index: false }
}

function upsert(selector: string, create: () => HTMLElement, set: (el: HTMLElement) => void) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  set(el)
}
const metaTag = (name: string, content: string) =>
  upsert(
    `meta[name="${name}"]`,
    () => Object.assign(document.createElement('meta'), { name }),
    (el) => el.setAttribute('content', content),
  )

/**
 * Keeps the page title, description, canonical address and robots rule in step with the route. The first paint comes from index.html
 * (good for crawlers that do not run scripts); this covers every client-side navigation after it.
 */
export function RouteMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const meta = metaFor(pathname)
    // The notification bell puts "(3) " in front of the title while tickets wait. Keep it across page changes.
    const unread = document.title.match(/^\(\d+\+?\)\s*/)?.[0] ?? ''
    document.title = unread + meta.title
    metaTag('description', meta.description)
    metaTag('robots', meta.index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, nofollow')
    upsert(
      'link[rel="canonical"]',
      () => Object.assign(document.createElement('link'), { rel: 'canonical' }),
      (el) => el.setAttribute('href', meta.index ? `${SITE}/` : `${SITE}${pathname}`),
    )
  }, [pathname])
  return null
}
