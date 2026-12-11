import * as THREE from 'three'

/* =====================================================================
   LIQUID
   Rendered double-sided. Fragments above the (world-level) surface plane
   are discarded; back faces seen through the cut are shaded as the
   surface, so the open lathe reads as a filled volume.
===================================================================== */
const liquidVert = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const liquidFrag = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform vec3 uSurface;
  uniform vec3 uCenter;     // world-space point on the liquid axis at the surface height
  uniform float uLevel;     // world-space y of the surface at the axis
  uniform vec2 uWobble;     // surface tilt from motion (x, z)
  uniform float uTime;
  uniform float uHeight;    // world-space height of the vessel (for gradients)
  uniform float uOpacity;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vLocal;

  void main() {
    vec3 d = vWorld - uCenter;
    float ripple = 0.006 * uHeight * (sin(d.x * 18.0 / uHeight + uTime * 2.1) + sin(d.z * 15.0 / uHeight - uTime * 1.7));
    float surface = uLevel + d.x * uWobble.x + d.z * uWobble.y + ripple;
    if (vWorld.y > surface) discard;

    vec3 viewDir = normalize(cameraPosition - vWorld);
    float depth = clamp((surface - vWorld.y) / uHeight, 0.0, 1.0);

    vec3 col;
    if (gl_FrontFacing) {
      col = mix(uTop, uBottom, smoothstep(0.0, 0.9, depth));
      // soft fake subsurface: brighter toward the light side
      float wrap = clamp(dot(vNormalW, normalize(vec3(0.4, 0.8, 0.6))) * 0.5 + 0.5, 0.0, 1.0);
      col *= 0.72 + 0.38 * wrap;
      // fresnel rim glow
      float fr = pow(1.0 - clamp(abs(dot(vNormalW, viewDir)), 0.0, 1.0), 2.5);
      col = mix(col, uSurface, fr * 0.55);
      // meniscus band just under the surface
      float men = smoothstep(0.018, 0.0, (surface - vWorld.y) / uHeight);
      col = mix(col, uSurface, men * 0.6);
    } else {
      // the surface seen from above
      float r = length(d.xz) / (uHeight * 0.3);
      col = mix(uSurface, uTop, smoothstep(0.0, 1.2, r));
      col += 0.08 * sin(r * 14.0 - uTime * 2.0);
    }
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`

export function createLiquidMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: liquidVert,
    fragmentShader: liquidFrag,
    side: THREE.DoubleSide,
    transparent: false,
    uniforms: {
      uTop: { value: new THREE.Color('#ffb54a') },
      uBottom: { value: new THREE.Color('#a85a00') },
      uSurface: { value: new THREE.Color('#ffe2b0') },
      uCenter: { value: new THREE.Vector3() },
      uLevel: { value: 0 },
      uWobble: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uHeight: { value: 2 },
      uOpacity: { value: 1 },
    },
  })
}

/* =====================================================================
   GLASS
   The canvas is transparent over the DOM, so there is nothing to refract.
   Glass is reflection-first: alpha comes from fresnel and reflection
   brightness, so edges and highlights read while the body stays clear.
===================================================================== */
export function createGlassMaterial(tint = '#ffffff', base = 0.025) {
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint).multiplyScalar(0.06),
    metalness: 0,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uBase = { value: base }
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uBase;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
        float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
        float a = clamp(uBase + fres * 0.62 + pow(lum, 1.6) * 0.5, 0.0, 0.92);
        gl_FragColor = vec4(outgoingLight + vec3(fres * 0.18), a);
        `,
      )
  }
  m.customProgramCacheKey = () => `glass-${base}`
  return m
}

/* =====================================================================
   METAL (can lids, jar bands)
===================================================================== */
export function createMetalMaterial(color = '#d9dee4') {
  return new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 })
}

/* =====================================================================
   BUBBLES (points rising inside clear vessels)
===================================================================== */
const bubbleVert = /* glsl */ `
  attribute vec3 seed;
  uniform float uTime;
  uniform float uY0;
  uniform float uY1;
  uniform float uR;
  uniform float uSpeed;
  uniform float uSize;
  varying float vAlpha;
  void main() {
    float range = max(0.001, uY1 - uY0);
    float y = uY0 + mod(seed.y * range + uTime * uSpeed * (0.6 + seed.z), range);
    float a = seed.x * 6.2831;
    float rad = uR * sqrt(fract(seed.z * 7.13)) ;
    vec3 p = vec3(cos(a) * rad + sin(uTime * 2.0 + seed.y * 10.0) * 0.01, y, sin(a) * rad);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.5 + seed.z) * (300.0 / -mv.z);
    vAlpha = smoothstep(uY1, uY1 - range * 0.08, y) * smoothstep(uY0, uY0 + range * 0.05, y);
  }
`
const bubbleFrag = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float ring = smoothstep(0.5, 0.36, d) - smoothstep(0.36, 0.2, d) * 0.65;
    float glint = smoothstep(0.14, 0.0, length(c - vec2(-0.15, -0.15)));
    gl_FragColor = vec4(vec3(1.0), (ring * 0.75 + glint) * vAlpha);
  }
`
export function createBubbleMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: bubbleVert,
    fragmentShader: bubbleFrag,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uY0: { value: -0.9 },
      uY1: { value: 0.5 },
      uR: { value: 0.3 },
      uSpeed: { value: 0.25 },
      uSize: { value: 0.09 },
    },
  })
}

export function bubbleGeometry(count: number) {
  const g = new THREE.BufferGeometry()
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count * 3)
  let s = 1234567
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < count; i++) {
    seed[i * 3] = r()
    seed[i * 3 + 1] = r()
    seed[i * 3 + 2] = r()
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 3))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2)
  return g
}
