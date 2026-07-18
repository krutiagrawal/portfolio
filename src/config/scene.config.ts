import type { Phase } from '@/state/experienceStore';

/** A prop placed on/around the desk. Scale is derived at runtime from targetSize. */
export interface PropDef {
  key: string;
  url: string;
  /** Largest real-world dimension in meters; runtime normalization scales to this. */
  targetSize: number;
  /** World position of the prop's grounded, centered base. */
  position: [number, number, number];
  rotationY?: number;
  /** If false, keep the model's own vertical centering instead of grounding it. */
  ground?: boolean;
}

const M = '/models';

/**
 * Desk surface height (top of the desk in world Y). Everything sits relative to
 * it. Measured directly off the rendered desk's world-space bounding box once
 * normalized to `DESK.targetSize` (was wrongly hardcoded to 0.94, which floated
 * every prop ~0.21m above the actual surface).
 */
export const DESK_HEIGHT = 0.73;

/**
 * L-shaped adjustable desk. The long edge faces the seated camera (+Z) and the
 * short L-extension runs to the user's right (+X), like a real office desk.
 * `rotationY` orients the model to achieve that — tuned visually against Panel 1.
 */
export const DESK: PropDef = {
  key: 'desk',
  url: `${M}/room/${encodeURIComponent('Adjustable Desk.glb')}`,
  targetSize: 1.55, // ~150cm along the long edge (real-world scale)
  position: [0, 0, 0],
  rotationY: 0,
};

/**
 * Props resting on the desk top (y = DESK_HEIGHT), given in DeskSetup-LOCAL space.
 * The group is rotated -90° on Y, so these local coordinates are chosen such that,
 * from the seated front camera, the layout matches aim.png's top-down: lamp
 * back-LEFT, laptop back-CENTER, mug right of the laptop, book stack back-RIGHT,
 * plant far back-RIGHT corner, open book + pencil front-LEFT (near the chair),
 * earbuds front-RIGHT (on the L-extension). (Local x,z relate to on-screen world
 * X,Z as local = (worldZ, -worldX) under the -90° parent rotation.)
 *
 * IMPORTANT: the desk's real surface is L-shaped, not a plain rectangle — verified
 * by raycasting a fine grid of points at the desk's own height. The solid surface
 * is a full-width back band (world z from about -0.5 up to +0.15) plus a narrower
 * front-RIGHT extension (world x >= ~0.24, z from about +0.15 to +0.45). The
 * front-LEFT quadrant (x < ~0.2, z > ~0.15) is an empty notch — that's where the
 * chair tucks in, not desk surface — so open book/pencil/sticky sit as far
 * forward as the solid band allows (z ~ 0.1-0.15) rather than in aim.png's exact
 * front-left corner, which this desk model doesn't have.
 */
export const DESK_PROPS: PropDef[] = [
  {
    key: 'lamp',
    url: `${M}/props/${encodeURIComponent('Desk Lamp.glb')}`,
    targetSize: 0.55, // slightly smaller
    position: [-0.46, DESK_HEIGHT, 0.5], // world back-LEFT, pushed further back
    rotationY: 2.5, // head turned in toward the laptop (tuned)
  },
  {
    key: 'mug',
    url: `${M}/props/${encodeURIComponent('Mug.glb')}`,
    targetSize: 0.14,
    // Left of the laptop, diagonally under the lamp head, pushed back further
    // (keeps clear of both the laptop and the lamp's new position).
    position: [-0.4, DESK_HEIGHT, 0.32], // world (-0.32, -0.4)
    rotationY: -0.4 - Math.PI / 2,
  },
  {
    key: 'books',
    url: `${M}/props/${encodeURIComponent('Book Stack.glb')}`,
    targetSize: 0.28,
    position: [-0.35, DESK_HEIGHT, -0.55], // world back-RIGHT
    rotationY: 0.22 + Math.PI / 4, // turned 45° anticlockwise
  },
  {
    key: 'openbook',
    url: `${M}/props/${encodeURIComponent('open book.glb')}`,
    targetSize: 0.3,
    position: [0.1, DESK_HEIGHT, 0.45], // world front-LEFT, pushed further left
    rotationY: 0.25 + Math.PI / 2, // turned 90° right from its prior orientation
  },
  {
    key: 'pencil',
    url: `${M}/props/${encodeURIComponent('Pencil.glb')}`,
    targetSize: 0.2,
    // Resting ON TOP of the open notebook's pages, offset away from the spine
    // crease with vertical clearance.
    position: [0.15, DESK_HEIGHT + 0.06, 0.48],
    rotationY: Math.PI / 3.2 + Math.PI / 4, // turned another 45° anticlockwise (still clipped the pages)
  },
  {
    key: 'plant',
    url: `${M}/props/${encodeURIComponent('Plant Decor.glb')}`,
    // The cactus is the tallest element in this cluster, so targetSize (the
    // cluster's largest dimension) was making it read taller than the book
    // stack and mug — an oversized cactus for a small desk decor piece.
    targetSize: 0.2,
    // Pushed further back, off the L-extension and onto the back band (still
    // clear of the books).
    position: [-0.05, DESK_HEIGHT, -0.55], // world (0.55, -0.05)
  },
  {
    key: 'earbuds',
    url: `${M}/props/${encodeURIComponent('Earbuds.glb')}`,
    targetSize: 0.08,
    position: [0.38, DESK_HEIGHT, -0.32], // world front-RIGHT (on the L-extension)
    rotationY: 0.5,
  },
];

/**
 * The desk lamp's light, in DeskSetup-local coordinates (so it rotates with the
 * lamp model). `position` sits at the bulb inside the shade; `target` is the spot
 * aim point on the desk near the laptop. Kept in sync with the `lamp` prop above.
 */
export const LAMP_LIGHT = {
  color: '#ffa869',
  position: [-0.46, DESK_HEIGHT + 0.38, 0.5] as [number, number, number],
  target: [-0.15, DESK_HEIGHT, 0.03] as [number, number, number],
};

/**
 * The corkboard hangs on the back wall, centered above the desk (aligned with
 * the laptop's world x=0), matching aim.png's centered placement.
 */
export const CORKBOARD: PropDef = {
  key: 'corkboard',
  url: `${M}/props/${encodeURIComponent('Wall Corkboard.glb')}`,
  targetSize: 0.95,
  position: [0, DESK_HEIGHT + 0.55, -0.92],
  ground: false,
};

/**
 * A small sticky note resting on the desk (a DeskSetup child), beside the
 * plant/cacti. Was sitting at world x=0.22 — just short of the L-extension's
 * solid surface (which starts at x≈0.24) — so it rendered hanging off the
 * front-right corner of the desk. Now placed well inside the back band
 * (full-width solid surface) next to the plant's new position.
 */
export const STICKY: PropDef = {
  key: 'sticky',
  url: `${M}/props/${encodeURIComponent('Sticky notes.glb')}`,
  targetSize: 0.11,
  position: [-0.05, DESK_HEIGHT, -0.38], // world (0.38, -0.05), beside the plant
  rotationY: -0.15,
};

/**
 * Scripted camera keyframes per phase (position + lookAt target, world space).
 * The CameraRig eases between the current phase's pose using GSAP, then layers a
 * tiny handheld/breathing offset on top every frame.
 */
export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  /** Optional field-of-view for the pose. */
  fov?: number;
  /** Seconds to ease into this pose. */
  duration: number;
}

/**
 * Static Scene-1 camera: a seated developer's eye-line looking down at the closed
 * laptop, framed like Panel 1. Set once — no animation. `fov` is vertical; ~33°
 * on 16:9 reads as roughly a 50mm lens (no exaggerated perspective).
 */
export const SCENE1_CAMERA = {
  position: [0, DESK_HEIGHT + 0.4, 1.05] as [number, number, number],
  target: [0, DESK_HEIGHT + 0.14, -0.05] as [number, number, number],
  fov: 42,
} as const;

export const CAMERA_POSES: Partial<Record<Phase, CameraPose>> = {
  // Seated developer eye-line, laptop closed on the desk in front.
  S1_FADEIN: {
    position: [0, DESK_HEIGHT + 0.36, 0.86],
    target: [0, DESK_HEIGHT + 0.12, -0.1],
    fov: 42,
    duration: 3.2,
  },
  // Lean in slightly as the lid opens.
  S2_LID_OPEN: {
    position: [0, DESK_HEIGHT + 0.34, 0.7],
    target: [0, DESK_HEIGHT + 0.14, -0.05],
    fov: 40,
    duration: 2.6,
  },
  // Settle to a head-on read of the screen for boot + typing.
  S3_BOOT: {
    position: [0, DESK_HEIGHT + 0.28, 0.52],
    target: [0, DESK_HEIGHT + 0.2, -0.08],
    fov: 34,
    duration: 2.2,
  },
  S4_OS_READY: {
    position: [0, DESK_HEIGHT + 0.26, 0.46],
    target: [0, DESK_HEIGHT + 0.21, -0.08],
    fov: 31,
    duration: 1.6,
  },
  // Hold steady while typing (breathing is heavily damped in these phases).
  S5_TYPING: {
    position: [0, DESK_HEIGHT + 0.26, 0.46],
    target: [0, DESK_HEIGHT + 0.21, -0.08],
    fov: 31,
    duration: 1.0,
  },
  S6_SEARCHING: {
    position: [0, DESK_HEIGHT + 0.25, 0.44],
    target: [0, DESK_HEIGHT + 0.21, -0.08],
    fov: 30,
    duration: 1.0,
  },
  S7_IDENTITY: {
    position: [0, DESK_HEIGHT + 0.24, 0.4],
    target: [0, DESK_HEIGHT + 0.21, -0.08],
    fov: 29,
    duration: 1.4,
  },
  // Push toward the screen as the portal forms.
  S8_PORTAL_FORM: {
    position: [0, DESK_HEIGHT + 0.22, 0.14],
    target: [0, DESK_HEIGHT + 0.21, -0.1],
    fov: 40,
    duration: 2.6,
  },
};

/** Approximate world-space position + size of the laptop screen (for portal + glow). */
export const SCREEN_ANCHOR = {
  position: [0, DESK_HEIGHT + 0.2, -0.08] as [number, number, number],
  width: 0.3,
  height: 0.19,
};

/**
 * The portal tunnel's coordinate frame: its streaming glyphs/sparks/shards sit
 * on a tube of this Y axis and wrap back to -DEPTH once they pass `NEAR` (just
 * behind the viewer). Anchored to `SCREEN_ANCHOR` — the tunnel is the space
 * behind/through the laptop screen, not an unrelated patch of world space — so
 * diving toward `TUNNEL_CAMERA` genuinely pushes the camera through the screen
 * instead of just widening the FOV in place. Shared by PortalTunnel (what
 * streams) and CameraRig (where the viewer sits) so they can't drift apart.
 */
export const TUNNEL_AXIS_Y = SCREEN_ANCHOR.position[1];
export const TUNNEL_NEAR = SCREEN_ANCHOR.position[2] + 0.08; // just past the screen plane
export const TUNNEL_DEPTH = 34;

/**
 * Where the camera ends up once `camDive` reaches 1 (S8 tail -> held through
 * S9/S10): parked just through the screen, on the tunnel's axis, wide FOV for
 * an immersive flight. CameraRig lerps here from the S8_PORTAL_FORM pose as
 * `camDive` rises.
 */
export const TUNNEL_CAMERA = {
  position: [0, TUNNEL_AXIS_Y, TUNNEL_NEAR - 0.15] as [number, number, number],
  target: [0, TUNNEL_AXIS_Y, TUNNEL_NEAR - 1] as [number, number, number],
  fov: 62,
} as const;

/** Phase timing (seconds) for automatic advances driven by the master timeline. */
export const PHASE_DURATION: Partial<Record<Phase, number>> = {
  S1_FADEIN: 2.6,
  S2_LID_OPEN: 3.4,
  S3_BOOT: 2.4,
  S6_SEARCHING: 2.4,
  S7_IDENTITY: 2.0,
  S8_PORTAL_FORM: 5.2, // zoom (2.6s) then portal-form (2.6s) — see useSceneTimeline
  S9_TUNNEL: 5.0,
};
