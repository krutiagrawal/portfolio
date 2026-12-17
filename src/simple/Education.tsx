import { SectionHeading } from './SectionHeading';
import { DoubleRule } from './DoubleRule';
import { EducationRoad } from './EducationRoad';
import { EDUCATION } from '@/data/profile';


export function Education() {
  return (
    <section id="education" className="w-full px-4 pb-8 sm:px-8 sm:pb-10 lg:px-12 lg:pb-12">
      <SectionHeading kicker="Academics" title="Education" />
      <DoubleRule />
      <EducationRoad stops={EDUCATION} />
    </section>
  );
}
