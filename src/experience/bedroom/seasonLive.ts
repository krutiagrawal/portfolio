/** Per-frame values shared by the lights and the outdoor scene (not React state). */
export const seasonLive = {
  /** 0..1 lightning flash, decays every frame. */
  flash: 0,
  /** Eased sunbeam strength multiplier for the current season. */
  shafts: 1,
};
