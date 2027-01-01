// The ink pass: draws the 3D stage the way the characters are drawn.
//
// The scene is rendered twice. Once normally, and once into a small "what is
// where" buffer holding each surface's direction and how much light it gets.
// A final full-screen step then reads both and adds, in ink:
//   - a line wherever depth jumps (one thing in front of another),
//   - a line wherever a surface turns sharply (a crease, a flute, a step),
//   - diagonal hatching on the sides turned away from the moon.
// The lines wobble slightly, so they look drawn, not plotted.
//
// A material can opt out with material.userData.g:
//   'skip'  not drawn in the buffer at all (glows, outlines, the sky)
//   'flat'  hides what is behind it but gets no ink of its own (clouds)
//   'self'  draws itself into the buffer with its own shader, which reads the
//           shared `bufferPass` uniform to know which pass it is in (the fires)

import * as THREE from '../vendor/three/three.module.min.js';

const VERT = /* glsl */ `
  varying vec3 vN;
  void main() {
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <begin_vertex>
    #include <project_vertex>
    vN = normalize(transformedNormal);
  }`;

const FRAG = /* glsl */ `
  varying vec3 vN;
  uniform vec3 uLight;
  uniform float uInk;
  void main() {
    vec3 n = normalize(vN);
    float lit = dot(n, uLight) * 0.5 + 0.5;
    gl_FragColor = vec4(n * 0.5 + 0.5, uInk > 0.5 ? 0.3 + 0.7 * lit : 0.0);
  }`;

const COMPOSE = /* glsl */ `
  precision highp float;
  uniform sampler2D tColor;
  uniform sampler2D tG;
  uniform highp sampler2D tDepth;
  uniform vec2 uTexel;
  uniform float uNear, uFar, uDpr, uLine, uHatch;
  uniform vec3 uInkCol;
  varying vec2 vUv;

  float toZ(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }

  void main() {
    vec2 fc = gl_FragCoord.xy / uDpr; // CSS pixels, so the look is the same on any screen density
    vec4 col = texture2D(tColor, vUv);
    vec4 gHere = texture2D(tG, vUv);
    float zHere = toZ(texture2D(tDepth, vUv).x);

    // A slow wave in where we look, so straight edges come out slightly unsteady.
    vec2 wob = vec2(sin(fc.y * 0.105 + fc.x * 0.033), cos(fc.x * 0.093 - fc.y * 0.029));
    vec2 uv = vUv + wob * 0.8 * uTexel * uDpr;

    // Near things get a heavier line than far ones.
    float thick = uLine * mix(1.0, 0.45, smoothstep(14.0, 120.0, zHere));
    vec2 o = uTexel * uDpr * thick;

    vec4 g0 = texture2D(tG, uv);
    vec3 n0 = g0.xyz * 2.0 - 1.0;
    float d0 = texture2D(tDepth, uv).x;
    float lap = 0.0;
    float turn = 0.0;
    float inked = g0.a;
    for (int i = 0; i < 8; i++) {
      vec2 k = i == 0 ? vec2(-1.0, -1.0) : i == 1 ? vec2(0.0, -1.0) : i == 2 ? vec2(1.0, -1.0) : i == 3 ? vec2(-1.0, 0.0)
             : i == 4 ? vec2(1.0, 0.0) : i == 5 ? vec2(-1.0, 1.0) : i == 6 ? vec2(0.0, 1.0) : vec2(1.0, 1.0);
      vec2 p = uv + k * o;
      vec4 g = texture2D(tG, p);
      lap += texture2D(tDepth, p).x - d0;
      inked = max(inked, g.a);
      if (g.a > 0.01 && g0.a > 0.01) turn = max(turn, 1.0 - dot(n0, g.xyz * 2.0 - 1.0));
    }
    // The depth buffer is flat across any flat surface, so this is zero on a
    // floor seen edge-on and large only at a real step from near to far.
    float jump = abs(lap) * toZ(d0) * (uFar - uNear) / (uNear * uFar);
    float edge = max(smoothstep(0.025, 0.07, jump) * step(0.01, inked), smoothstep(0.2, 0.34, turn));

    float hatch = 0.0;
    if (gHere.a > 0.01) {
      float lit = (gHere.a - 0.3) / 0.7;
      float a = abs(mod(fc.x + fc.y + wob.x * 1.6, 7.0) - 3.5);
      float b = abs(mod(fc.x - fc.y + wob.y * 1.6, 7.0) - 3.5);
      hatch = (1.0 - smoothstep(0.55, 1.25, a)) * (1.0 - smoothstep(0.3, 0.36, lit));
      hatch = max(hatch, (1.0 - smoothstep(0.55, 1.25, b)) * (1.0 - smoothstep(0.13, 0.19, lit)));
    }

    float haze = 1.0 - 0.75 * smoothstep(90.0, 240.0, zHere);
    float k = max(edge, hatch * uHatch) * haze;
    gl_FragColor = vec4(mix(col.rgb, uInkCol, k), 1.0);
    #include <colorspace_fragment>
  }`;

export function createInk(renderer, scene, camera, { light, inkColor = 0x0b0920, samples = 2, bufferScale = 1.25, bufferPass = { value: 0 } }) {
  if (!renderer.capabilities.isWebGL2) return null;

  const colorRT = new THREE.WebGLRenderTarget(2, 2, { samples });
  colorRT.texture.colorSpace = THREE.SRGBColorSpace; // keeps the dark blues from banding
  const gRT = new THREE.WebGLRenderTarget(2, 2, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(2, 2),
  });

  const uLight = { value: new THREE.Vector3(0, 1, 0) };
  const gMat = (ink) => new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uLight, uInk: { value: ink } },
    fog: false,
  });
  const gInk = gMat(1);
  const gFlat = gMat(0);

  const quad = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: COMPOSE,
      uniforms: {
        tColor: { value: colorRT.texture },
        tG: { value: gRT.texture },
        tDepth: { value: gRT.depthTexture },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uDpr: { value: 1 },
        uLine: { value: 1.5 },
        uHatch: { value: 0.5 },
        uInkCol: { value: new THREE.Color(inkColor) },
      },
      depthTest: false,
      depthWrite: false,
    }),
  );
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCam = new THREE.Camera();

  const size = new THREE.Vector2();
  const clear = new THREE.Color();
  const swapped = [];
  const hidden = [];

  const kind = (o) => {
    if (!o.isMesh) return 'skip'; // points and lines
    const m = o.material;
    if (m.userData.g) return m.userData.g;
    if (m.transparent || m.depthWrite === false) return 'skip';
    return m.isMeshToonMaterial ? 'ink' : 'flat';
  };

  const render = () => {
    renderer.getDrawingBufferSize(size);
    if (colorRT.width !== size.x || colorRT.height !== size.y) {
      colorRT.setSize(size.x, size.y);
      // The lines are a CSS pixel or two wide, so the buffer they are found in
      // does not need every device pixel. This is most of the pass's cost.
      const k = Math.min(1, bufferScale / renderer.getPixelRatio());
      gRT.setSize(Math.ceil(size.x * k), Math.ceil(size.y * k));
      quad.material.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
    }
    quad.material.uniforms.uDpr.value = renderer.getPixelRatio();
    quad.material.uniforms.uNear.value = camera.near;
    quad.material.uniforms.uFar.value = camera.far;

    renderer.setRenderTarget(colorRT);
    renderer.render(scene, camera);

    // Second look at the scene, with every surface swapped for its buffer material.
    uLight.value.copy(light.position).normalize().transformDirection(camera.matrixWorldInverse);
    scene.traverseVisible((o) => {
      if (!o.isMesh && !o.isPoints && !o.isLine) return;
      const k = kind(o);
      if (k === 'skip') hidden.push(o);
      else if (k !== 'self') {
        swapped.push(o, o.material);
        o.material = k === 'ink' ? gInk : gFlat;
      }
    });
    for (const o of hidden) o.visible = false;
    renderer.getClearColor(clear);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x8080ff, 0);
    renderer.setRenderTarget(gRT);
    bufferPass.value = 1;
    renderer.render(scene, camera);
    bufferPass.value = 0;
    renderer.setClearColor(clear, alpha);
    for (const o of hidden) o.visible = true;
    for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
    hidden.length = 0;
    swapped.length = 0;

    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  };

  return { render, uniforms: quad.material.uniforms };
}
