import { Link } from 'react-router-dom';
import { NAV } from '../content';
import { Container, Wordmark } from '../primitives';

export function LandingFooter() {
  return (
    <footer className="border-t border-lp-border bg-lp-bg">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-md text-sm text-lp-fg-subtle">
            Independent portfolio prototype. All people, courses and records are fictional, and data is stored only in this browser.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm max-md:gap-y-0">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="rounded text-lp-fg-muted transition-colors hover:text-lp-fg max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center">
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link
                to="/dashboard"
                className="rounded font-medium text-lp-fg underline decoration-lp-border-strong underline-offset-4 transition-colors hover:decoration-lp-fg max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center"
              >
                Open the demo
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
