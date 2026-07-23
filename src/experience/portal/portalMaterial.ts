import * as THREE from 'three';

/**
 * AI/ML-themed tokens drawn into a horizontal atlas for the streaming
 * glyphs — tensor shapes, math/ML notation, hex/binary, CLI commands, and
 * model/ML vocabulary, matching the portfolio's subject matter instead of
 * generic code punctuation.
 */
const TOKENS = [
  // Tensor shapes
  '[768]', '[1024]', '[4096]', '(32,768)', '[1×512]', '[B,T,D]', 'n×m', 'd_model', 'x_i', 'ŷ',
  // Math / ML notation
  'argmax', 'softmax', 'f(x)', 'y = Wx + b', 'softmax(x)', 'σ(x)', 'L(θ)', 'argmax()',
  '∇L', '∂L/∂W', 'P(y|x)', 'Q,K,V', 'x̂', 'μ', 'σ²',
  // Binary / hex
  '01010110', '101001001', '0x7FF', '0xFF', '0xDEADBEEF', '0b101101', '0xC0FFEE',
  // CLI
  '$', '>', '_', 'npm install', 'git push', 'python', 'pip install', 'uv sync',
  'docker run', 'git commit', 'sudo', 'curl', 'ssh', 'localhost', '127.0.0.1', 'fn', 'const',
  // ML acronyms
  'LLM', 'GPT', 'CNN', 'RNN', 'GAN', 'VAE', 'ML', 'AI', 'DL', 'RL', 'NLP', 'CV', 'OCR', 'ASR', 'AGI',
  // ML vocabulary
  'Transformer', 'Attention', 'Embedding', 'Tokenizer', 'Inference', 'Training', 'Weights',
  'Gradient', 'Backprop', 'Dataset', 'Epoch', 'Batch', 'Loss', 'Optimizer', 'Adam', 'SGD',
  'Prompt', 'Reasoning', 'Agent', 'Vector', 'RAG', 'Memory', 'Context', 'Token', 'Similarity',
  'Cosine', 'Fine-tune', 'Quantization', 'MoE', 'Distillation',
];

/** Exported so PortalTunnel can pick a random valid token index without duplicating this count. */
export const GLYPH_TOKEN_COUNT = TOKENS.length;

/** Builds a 1-row atlas texture; returns the texture and its column count. */
export function buildGlyphAtlas(): { texture: THREE.CanvasTexture; cols: number } {
  // Smaller cell than the original 128px — with ~94 tokens (vs. the original
  // 24 single characters/short symbols), 128px cells would make the atlas
  // ~12000px wide, close to or past the 8192px texture-size ceiling some
  // GPUs enforce. 80px keeps the whole atlas a safe ~7500px.
  const cell = 80;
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
    // Longer strings (CLI commands, "Quantization", "y = Wx + b", ...) need
    // a smaller size to fit the cell at all; short symbols/acronyms can stay
    // large and readable at typical glyph scale in the scene.
    const len = tok.length;
    const size = len <= 2 ? 44 : len <= 4 ? 34 : len <= 7 ? 24 : len <= 11 ? 16 : 12;
    ctx.font = `600 ${size}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(tok, i * cell + cell / 2, cell / 2 + 2, cell - 6);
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
 * flat boot-glow rectangle (`uGlow`) to a plain fade-to-black (`uPortal`) —
 * the same shader carries the screen through boot, the OS/search UI (a DOM
 * overlay sits in front of it), and the portal-formation beat. `uPortal`
 * deliberately does nothing fancy (no swirl/color shift) — just a clean fade
 * to opaque black as the portal takes over. `PortalTunnel`'s flying glyphs
 * are driven independently (`sceneAnim.objectsReveal`, see
 * `useSceneTimeline.ts`) and now start appearing during the zoom-in itself,
 * overlapping this blackout rather than waiting for it to finish.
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

        // Boot-glow shimmer only — static UVs, no portal-driven warp/rotation.
        float n = noise(c * 3.0 + uTime * 0.25) * 0.6 + noise(c * 6.0 - uTime * 0.4) * 0.4;

        // Flat boot-glow rectangle, softly vignetted.
        float rectMask = smoothstep(1.05, 0.15, max(abs(c.x) * 1.9, abs(c.y) * 2.6));
        float glowEnergy = mix(0.35, 1.2, n);

        vec3 color = uColor * glowEnergy;
        float alpha = rectMask * clamp(uGlow, 0.0, 1.0) * glowEnergy;

        // Portal forming: plain fade to opaque black, nothing else.
        color = mix(color, vec3(0.0), uPortal);
        alpha = mix(alpha, 1.0, uPortal);

        gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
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
