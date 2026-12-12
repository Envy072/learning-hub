import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react';
import { Menu, X } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { NAV } from '../content';
import { Container, CtaArrow, CtaLink, Wordmark } from '../primitives';
import { ThemeToggle } from '../ThemeToggle';
import type { LandingTheme } from '../theme';

interface LandingHeaderProps {
  /** Below `md` the header's call to action waits until the hero's own has scrolled away. */
  heroCtaInView: boolean;
  theme: LandingTheme;
  onToggleTheme: () => void;
}

/**
 * The section currently being read: the last section whose top has passed a line 40% down the viewport.
 * Without IntersectionObserver no link is marked.
 */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(' ');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const targets = key
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    const inBand = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        }
        // Several sections can touch the band at once; the one furthest down the page wins.
        const current = targets.filter((el) => inBand.has(el.id)).pop();
        if (current) setActive(current.id);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    for (const target of targets) observer.observe(target);
    return () => observer.disconnect();
  }, [key]);
  return active;
}

const SECTION_IDS = NAV.map((item) => item.href.slice(1));

/**
 * Sticky header. From `lg`: wordmark left, section links and theme toggle centred, demo link right; the
 * link for the section being read is marked. Below `lg`: a menu button opens a panel with the links,
 * the theme toggle and (below `sm`) the demo link.
 */
export function LandingHeader({ heroCtaInView, theme, onToggleTheme }: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const active = useActiveSection(SECTION_IDS);

  const closeMenu = useCallback((returnFocus: boolean) => {
    setMenuOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    panelRef.current?.querySelector<HTMLElement>('a[href], button')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) closeMenu(false);
    };
    const wide = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)') : null;
    const onWide = () => {
      if (wide?.matches) closeMenu(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    wide?.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      wide?.removeEventListener('change', onWide);
    };
  }, [menuOpen, closeMenu]);

  // Tabbing out of the header closes the menu, without moving focus.
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (menuOpen && next && !headerRef.current?.contains(next)) setMenuOpen(false);
  };

  const current = (href: string) => (active === href.slice(1) ? ('location' as const) : undefined);

  return (
    <header ref={headerRef} onBlur={onBlur} className="sticky top-0 z-40 bg-lp-bg/90 backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-lp-bg">
      <Container className="grid h-16 grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[auto_1fr_auto]">
        <a href="#top" className="inline-flex min-h-11 items-center justify-self-start rounded-lg" aria-label="Learning Hub, back to top">
          <Wordmark />
        </a>

        <div className="hidden items-center justify-center lg:flex">
          <nav aria-label="Landing page sections">
            <ul className="flex items-center">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={current(item.href)}
                    className="lp-nav-link inline-flex min-h-11 items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap text-lp-fg-muted transition-colors hover:text-lp-fg aria-[current]:text-lp-fg xl:px-3"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <span className="mx-2 h-5 w-px bg-lp-border-strong" aria-hidden="true" />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <div className="flex items-center justify-end gap-2">
          {/* `invisible` also removes the hidden button from the tab order and accessibility tree. md and up: always shown. */}
          <CtaLink
            to="/dashboard"
            size="md"
            data-state={heroCtaInView ? 'hidden-on-mobile' : 'shown'}
            className={cn(
              'max-sm:hidden max-md:h-11 transition-[opacity,visibility,background-color,transform] duration-200 motion-reduce:transition-none',
              heroCtaInView && 'max-md:invisible max-md:opacity-0',
            )}
          >
            Open the demo
          </CtaLink>
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? 'landing-menu' : undefined}
            onClick={() => setMenuOpen((open) => !open)}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-lp-fg transition-colors hover:bg-lp-surface lg:hidden"
          >
            <span className="sr-only">Menu</span>
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </Container>
      {/* A hairline of the ribbon gradient under the bar. */}
      <div className="lp-header-rule h-px" aria-hidden="true" />

      {/* Mounted only while open, so its links never duplicate the desktop navigation. */}
      {menuOpen && (
        <div
          id="landing-menu"
          ref={panelRef}
          className="lp-menu-panel absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-lp-border bg-lp-bg shadow-[var(--lp-shadow)] lg:hidden"
        >
          <Container className="py-3">
            <nav aria-label="Landing page sections">
              <ul className="grid sm:grid-cols-2 sm:gap-x-4">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      aria-current={current(item.href)}
                      onClick={() => closeMenu(false)}
                      className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-base font-medium text-lp-fg transition-colors hover:bg-lp-surface aria-[current]:bg-lp-surface"
                    >
                      <span
                        className={cn('h-1.5 w-1.5 rounded-full', active === item.href.slice(1) ? 'bg-lp-accent' : 'bg-lp-border-strong')}
                        aria-hidden="true"
                      />
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-2 border-t border-lp-border pt-2">
              <ThemeToggle theme={theme} onToggle={onToggleTheme} variant="row" />
            </div>
            <CtaLink to="/dashboard" className="mt-3 w-full sm:hidden">
              Open the demo
              <CtaArrow />
            </CtaLink>
          </Container>
        </div>
      )}
    </header>
  );
}
