import { ArrowRight, LifeBuoy, Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { homeFor, useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/utils'

import { BRAND } from './constants'
import { lpBtnLimeOnDark, lpBtnPrimary } from './cta'

const LINKS = [
  { href: '#story', label: 'Product' },
  { href: '#features', label: 'Features' },
  { href: '#demo', label: 'Demo' },
  { href: '#faq', label: 'FAQ' },
]

/** Which kind of section is under the nav: sections declare it with data-nav="dark" | "light". */
function useNavTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light')
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-nav]'))
    if (!sections.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setTheme((e.target as HTMLElement).dataset.nav === 'light' ? 'light' : 'dark')
      },
      { rootMargin: '-44px 0px -92% 0px' },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])
  return theme
}

export function Nav() {
  const { user } = useAuth()
  const theme = useNavTheme()
  const [open, setOpen] = useState(false)
  const dark = theme === 'dark' || open

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // The pill is always the OPPOSITE of the section under it so it can never melt into the background:
  // ink over light sections, white over dark/saturated ones. Opaque, ringed and heavily shadowed.
  const pill = dark
    ? 'bg-white text-(--lp-ink) ring-black/15 shadow-[0_0_0_4px_rgba(255,255,255,0.18),0_18px_44px_-10px_rgba(0,0,0,0.55),0_4px_10px_rgba(0,0,0,0.2)]'
    : 'bg-(--lp-ink) text-white ring-white/20 shadow-[0_0_0_4px_rgba(11,10,29,0.10),0_18px_44px_-10px_rgba(11,10,29,0.6),0_4px_10px_rgba(11,10,29,0.25)]'
  // Dark nav pill (over light sections): white border/shadow so the offset reads. White nav pill: ink shadow.
  const cta = dark
    ? cn(lpBtnPrimary, 'h-11 gap-1.5 px-5 text-[15px] shadow-[3px_3px_0_0_var(--lp-ink)] hover:shadow-[5px_5px_0_0_var(--lp-ink)]')
    : cn(lpBtnLimeOnDark, 'h-11 gap-1.5 px-5 text-[15px] shadow-[3px_3px_0_0_#ffffff] hover:shadow-[5px_5px_0_0_#ffffff]')
  const link = dark ? 'text-(--lp-ink)/75 hover:bg-black/[0.06] hover:text-(--lp-ink)' : 'text-white/80 hover:bg-white/10 hover:text-white'

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-3 z-50 flex justify-center px-3 sm:top-5"
      >
        <div className={cn('flex h-14 w-full max-w-5xl items-center gap-1 rounded-full pr-2 pl-3 ring-1 transition-[background-color,color,box-shadow] duration-500 sm:h-16 sm:pl-4', pill)}>
          <a href="#top" className="lp-focus flex items-center gap-2 rounded-full pr-2 font-semibold tracking-tight">
            <span className="flex size-10 items-center justify-center rounded-full bg-(--lp-lime) text-(--lp-ink) sm:size-11">
              <LifeBuoy className="size-5" />
            </span>
            <span className="hidden text-lg whitespace-nowrap sm:inline">{BRAND}</span>
          </a>

          <nav className="ml-auto hidden items-center md:flex" aria-label="Sections">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className={cn('lp-focus rounded-full px-3 py-2 text-[15px] font-medium transition-colors lg:px-4', link)}>
                {l.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:ml-2">
            {user ? (
              <Link to={homeFor(user)} className={cn(cta, 'whitespace-nowrap')}>
                Open workspace <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className={cn('lp-focus hidden h-11 items-center rounded-full px-4 text-[15px] font-medium whitespace-nowrap transition-colors lg:flex', link)}>
                  Log in
                </Link>
                <a href="#demo" className={cn(cta, 'whitespace-nowrap')}>
                  Try a demo <ArrowRight className="size-4" />
                </a>
              </>
            )}
            <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)} className={cn('lp-focus flex size-11 items-center justify-center rounded-full md:hidden', link)}>
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Menu"
            initial={{ clipPath: 'circle(0% at calc(100% - 2.4rem) 2.6rem)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 2.4rem) 2.6rem)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 2.4rem) 2.6rem)' }}
            transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-center gap-2 bg-(--lp-ink) px-8 text-white md:hidden"
          >
            {LINKS.map((l, i) => (
              <motion.a
                key={l.label}
                href={l.href}
                onClick={() => setOpen(false)}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 + i * 0.07, duration: 0.5 }}
                className="lp-focus text-5xl font-semibold tracking-tight"
              >
                {l.label}
              </motion.a>
            ))}
            {!user && (
              <Link to="/login" onClick={() => setOpen(false)} className="lp-focus mt-4 text-lg text-white/60">
                Log in →
              </Link>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
