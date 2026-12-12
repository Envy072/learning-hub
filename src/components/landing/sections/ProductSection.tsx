import { DemoStudio } from '../DemoStudio';
import { Container, SplitHeading } from '../primitives';

/**
 * The product tour: one automatic walkthrough of the working application, chapter by chapter, from the
 * dashboard to the development profile.
 */
export function ProductSection() {
  return (
    <section id="product" aria-labelledby="product-heading" className="scroll-mt-16 bg-lp-bg pt-20 pb-16 sm:pt-28 sm:pb-20">
      <Container>
        <SplitHeading
          id="product-heading"
          eyebrow="Product tour"
          title="One portal for the whole learning journey."
          continuation="Watch it run, start to finish."
          description="Seven chapters of the real application play automatically as you scroll here: the dashboard, My Learning, the catalogue, a course, the learning path, the calendar and the development profile."
        />
        <div className="mt-12 sm:mt-14">
          <DemoStudio />
        </div>
      </Container>
    </section>
  );
}
