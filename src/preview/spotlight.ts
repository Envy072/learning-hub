import type { DemoTarget } from './demos';

/** Finds a demonstration target in the preview document. */
export function findTarget(target: DemoTarget, root: ParentNode = document): HTMLElement | null {
  let element: HTMLElement | null;
  if ('heading' in target) {
    const tags = target.tag ?? 'h1, h2, h3';
    element = [...root.querySelectorAll<HTMLElement>(tags)].find((h) => h.textContent?.trim() === target.heading) ?? null;
  } else if ('textStartsWith' in target) {
    element = [...root.querySelectorAll<HTMLElement>(target.tag)].find((e) => e.textContent?.trim().startsWith(target.textStartsWith)) ?? null;
  } else {
    element = root.querySelector<HTMLElement>(target.selector);
  }
  if (element && 'container' in target && target.container) element = element.closest<HTMLElement>(target.container) ?? element;
  return element;
}

/** Resolves once `find` returns an element, or with null after `timeout` or when `cancelled()` becomes true. */
export function waitFor<T>(find: () => T | null, cancelled: () => boolean, timeout = 4000): Promise<T | null> {
  return new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      if (cancelled()) return resolve(null);
      const found = find();
      if (found) return resolve(found);
      if (performance.now() - started > timeout) return resolve(null);
      window.setTimeout(check, 50);
    };
    check();
  });
}

/**
 * Centres an element in the preview's own window. `scrollIntoView` would also scroll every ancestor
 * frame, moving the Landing Page around the visitor, so it is never used here.
 */
export function scrollToTarget(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  const top = window.scrollY + rect.top - Math.max(0, (window.innerHeight - rect.height) / 2);
  window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A neutral outline that points at part of the interface during a demonstration. It never receives
 * pointer events, so the interface underneath stays fully usable.
 */
export class Spotlight {
  private readonly ring: HTMLDivElement;
  private target: HTMLElement | null = null;
  private frame = 0;
  private settleUntil = 0;
  private readonly doc: Document;

  constructor(doc: Document = document) {
    this.doc = doc;
    const ring = doc.createElement('div');
    ring.setAttribute('aria-hidden', 'true');
    ring.dataset.demoSpotlight = '';
    Object.assign(ring.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: '0',
      height: '0',
      borderRadius: '14px',
      pointerEvents: 'none',
      zIndex: '2147483000',
      opacity: '0',
      boxShadow: '0 0 0 2px rgb(15 23 42 / 0.9), 0 0 0 6px rgb(255 255 255 / 0.85), 0 0 0 100vmax rgb(15 23 42 / 0.16)',
      transition: prefersReducedMotion()
        ? 'none'
        : 'transform 380ms cubic-bezier(0.2, 0.7, 0.2, 1), width 380ms cubic-bezier(0.2, 0.7, 0.2, 1), height 380ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 200ms ease',
    } satisfies Partial<CSSStyleDeclaration>);
    doc.body.append(ring);
    this.ring = ring;
    this.update = this.update.bind(this);
    doc.defaultView?.addEventListener('scroll', this.update, { capture: true, passive: true });
    doc.defaultView?.addEventListener('resize', this.update);
  }

  show(target: HTMLElement) {
    this.target = target;
    // Follow the element while smooth scrolling and layout settle, then only on scroll and resize.
    this.settleUntil = performance.now() + 900;
    this.tick();
  }

  hide() {
    this.target = null;
    this.ring.style.opacity = '0';
    cancelAnimationFrame(this.frame);
  }

  destroy() {
    this.hide();
    this.doc.defaultView?.removeEventListener('scroll', this.update, { capture: true });
    this.doc.defaultView?.removeEventListener('resize', this.update);
    this.ring.remove();
  }

  private tick = () => {
    this.update();
    if (this.target && performance.now() < this.settleUntil) this.frame = requestAnimationFrame(this.tick);
  };

  private update() {
    const target = this.target;
    if (!target || !target.isConnected) {
      this.ring.style.opacity = '0';
      return;
    }
    const r = target.getBoundingClientRect();
    const pad = 6;
    this.ring.style.transform = `translate(${Math.round(r.left - pad)}px, ${Math.round(r.top - pad)}px)`;
    this.ring.style.width = `${Math.round(r.width + pad * 2)}px`;
    this.ring.style.height = `${Math.round(r.height + pad * 2)}px`;
    this.ring.style.opacity = '1';
  }
}
