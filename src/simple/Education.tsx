import { SectionHeading } from './SectionHeading';
import { DoubleRule } from './DoubleRule';
import { EducationRoad, type Milestone } from './EducationRoad';

// Road order, nearest/largest to farthest/smallest: chronological, earliest
// milestone first — the journey starts on the large foreground pin and
// recedes into the distance as it gets more recent.
const STOPS: Milestone[] = [
  {
    degree: 'Bachelor of Computer Applications',
    org: 'MIT World Peace University, Pune',
    dates: 'Jun 2018 – May 2021',
    note: 'CGPA 9.31',
  },
  {
    degree: 'Master Certification in Full Stack Development',
    org: 'ITVedant',
    dates: '2022',
  },
  {
    degree: 'Master of Computer Applications',
    org: 'SRM Institute of Science and Technology, Chennai',
    dates: 'Mar 2023 – Jan 2025',
    note: 'CGPA 9.74 · Awarded scholarship for academic performance',
  },
];

export function Education() {
  return (
    <section id="education" className="w-full px-4 pb-8 sm:px-8 sm:pb-10 lg:px-12 lg:pb-12">
      <SectionHeading kicker="Academics" title="Education" />
      <DoubleRule />
      <EducationRoad stops={STOPS} />
    </section>
  );
}
