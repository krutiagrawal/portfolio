import { SkillsWheel } from './SkillsWheel';
import { SKILL_CLUSTERS } from '@/data/profile';

export function Skills() {
  return (
    <section id="skills" className="w-full px-4 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20 lg:px-12 lg:pt-8 lg:pb-24">
      <SkillsWheel clusters={SKILL_CLUSTERS} kicker="Toolkit" title="Skills" />
    </section>
  );
}
