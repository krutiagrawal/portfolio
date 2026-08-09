'use client';

import { ThemeProvider } from './theme/ThemeProvider';
import { ScrollReveal } from './ScrollReveal';
import { PullToRefresh } from './PullToRefresh';
import { TopNav } from './TopNav';
import { Masthead } from './Masthead';
import { About } from './About';
import { ProjectsCarousel } from './ProjectsCarousel';
import { OtherProjects } from './OtherProjects';
import { Experience } from './Experience';
import { Education } from './Education';
import { Skills } from './Skills';
import { Certifications } from './Certifications';
import { Footer } from './Footer';
import { SCROLL_CONTENT_ID } from './scrollAnim';

export function SimplePortfolio() {
  return (
    <ThemeProvider>
      <PullToRefresh />
      {/* Lenis observes this element's size (via ResizeObserver) to recompute
          scroll bounds as content changes — e.g. web fonts finishing load. */}
      <div id={SCROLL_CONTENT_ID}>
        <TopNav />
        <Masthead />
        {/* globals.css sets a global `main { height: 100% }` for the immersive
            canvas; h-auto (higher specificity) stops it clamping this page's
            content height, which was pushing the Footer up to overlap it. */}
        <main className="h-auto">
          <About />
          <ProjectsCarousel />
          <OtherProjects />
          <Experience />
          <Education />
          <Skills />
          <Certifications />
        </main>
        <Footer />
      </div>
      <ScrollReveal />
    </ThemeProvider>
  );
}
