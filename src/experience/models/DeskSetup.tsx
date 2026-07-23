'use client';

import { Prop } from './Prop';
import { Laptop } from './Laptop';
import { LampLight } from '../LampLight';
import { NotebookPages } from './NotebookPages';
import { DESK, DESK_PROPS, OPENBOOK, STICKY } from '@/config/scene.config';

/**
 * The complete workstation as a single object. Every desk-related item (desk,
 * chair, laptop, lamp + its light, and all resting props) is a child of this one
 * group, so the whole workstation can be oriented by rotating ONLY the parent.
 *
 * The group is rotated -90° on Y so the long edge of the L-shaped desk faces the
 * seated camera and the L-extension falls to the user's right (Panel 1 seating).
 * Children keep their positions relative to the desk; nothing is rotated
 * individually except the lamp head (which points at the laptop).
 *
 * NOT included here (they don't belong to the workstation): walls, floor,
 * corkboard, the chair, and the global ambient/hemisphere fills.
 */
export function DeskSetup() {
  return (
    <group rotation={[0, -Math.PI / 2, 0]}>
      <Prop def={DESK} />
      <Laptop />
      <Prop def={STICKY} />
      <Prop def={OPENBOOK} />
      <NotebookPages />
      {DESK_PROPS.map((def) => (
        <Prop key={def.key} def={def} />
      ))}
      <LampLight />
    </group>
  );
}
