import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        variant="surface"
        headingLevel="h2"
        icon={Compass}
        title="We couldn’t find that page"
        description="The link may be out of date, or the page may have moved. Try the dashboard or search the course catalogue."
        action={
          <>
            <ButtonLink to="/dashboard">Go to dashboard</ButtonLink>
            <ButtonLink to="/catalogue" variant="secondary">
              Browse courses
            </ButtonLink>
          </>
        }
      />
    </div>
  );
}
