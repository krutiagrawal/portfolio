import * as THREE from 'three';

/** Code-ish tokens drawn into a horizontal atlas for the streaming glyphs. */
const TOKENS = [
  '{', '}', '<', '>', '/', ';', '=', '(', ')', '[', ']', '+', '*', '#',
  'fn', 'AI', '01', '=>', 'λ', '∑', 'const', 'if', '·', '~',
];

/** Builds a 1-row atlas texture; returns the texture and its column count. */
export function buildGlyphAtlas(): { texture: THREE.CanvasTexture; cols: number } {
  const cell = 128;
  const cols = TOKENS.length;
  const canvas = document.createElement('canvas');
  canvas.width = cell * cols;
  canvas.height = cell;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  TOKENS.forEach((tok, i) => {
    const size = tok.length > 2 ? 40 : 74;
    ctx.font = `600 ${size}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(tok, i * cell + cell / 2, cell / 2 + 2);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, cols };
}

/**
 * The laptop screen surface. A single quad whose look sweeps from "off" to a
 * flat boot-glow rectangle (`uGlow`) to a swirling liquid-glass portal disc
 * (`uPortal`) — the same shader carries the screen through boot, the OS/search
 * UI (a DOM overlay sits in front of it), and the portal-formation beat.
 */
export function createScreenPortalMaterial(color: THREE.ColorRepresentation): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uGlow: { value: 0 },
      uPortal: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uPortalColor: { value: new THREE.Color('#8fb0ff') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlow;
      uniform float uPortal;
      uniform vec3 uColor;
      uniform vec3 uPortalColor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }

      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0; // ~1 at the screen edge
        float ang = atan(c.y, c.x);

        // Liquid swirl: angle warps more with radius + time as the portal forms.
        float swirl = ang + sin(r * 3.0 - uTime * 0.6) * 0.6 * uPortal + uTime * 0.15 * uPortal;
        vec2 swirlUv = vec2(cos(swirl), sin(swirl)) * r;
        float n = noise(swirlUv * 3.0 + uTime * 0.25) * 0.6 + noise(swirlUv * 6.0 - uTime * 0.4) * 0.4;

        // Flat boot-glow rectangle, softly vignetted.
        float rectMask = smoothstep(1.05, 0.15, max(abs(c.x) * 1.9, abs(c.y) * 2.6));
        // Circular portal aperture, edges lit brighter than the core.
        float circMask = smoothstep(1.0, 0.0, r) * (0.6 + 0.4 * smoothstep(0.5, 1.0, r));

        float shapeMask = mix(rectMask, circMask, uPortal);
        float energy = mix(0.35, 1.2, n) * mix(1.0, 1.6, uPortal);

        vec3 color = mix(uColor, uPortalColor, clamp(uPortal * (0.5 + n * 0.5), 0.0, 1.0));
        float alpha = shapeMask * clamp(uGlow + uPortal, 0.0, 1.0) * energy;

        gl_FragColor = vec4(color * energy, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/** Additive, instanced glyph material that samples one atlas cell per instance. */
export function createGlyphMaterial(atlas: THREE.Texture, cols: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uAtlas: { value: atlas },
      uCols: { value: cols },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#a9cbff') },
    },
    vertexShader: /* glsl */ `
      attribute float aCell;
      attribute float aFade;
      varying vec2 vUv;
      varying float vFade;
      uniform float uCols;
      void main() {
        vUv = vec2((aCell + uv.x) / uCols, uv.y);
        vFade = aFade;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vFade;
      void main() {
        vec4 tex = texture2D(uAtlas, vUv);
        gl_FragColor = vec4(uColor, tex.a * uOpacity * vFade);
      }
    `,
  });
}
