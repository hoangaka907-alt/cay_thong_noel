import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const BOX_PALETTE = [
  0x8c2338, // burgundy wine
  0x13423b, // deep pine
  0x142c49, // midnight navy
  0xd8cfc2, // warm ivory
  0xe6c88a, // warm gold foil
  0x6b1d30  // dark merlot
];

const RIBBON_PALETTE = [
  0xe6c88a, // champagne gold
  0xf7eedb, // snow ivory
  0xc93b56, // berry crimson
  0xd7b26d, // antique gold
  0xb9d8ea  // ice silver-blue
];

const UP_VEC = new THREE.Vector3(0, 1, 0);
const _matDummy = new THREE.Object3D();

function composeMatrix(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _matDummy.position.set(x, y, z);
  _matDummy.rotation.set(rx, ry, rz);
  _matDummy.scale.set(sx, sy, sz);
  _matDummy.updateMatrix();
  return _matDummy.matrix.clone();
}

function createSoftCircleTexture(innerColor, outerColor, size = 64) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, outerColor);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural alpha-feathered conifer frond texture with multi-tone evergreen needles
 * and optional natural frosted snow accumulation on outer tips.
 */
function createPineFrondTexture({ frosted = true } = {}) {
  const size = 384;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = "#2b1d14";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.96);
  ctx.lineTo(size * 0.5, size * 0.11);
  ctx.stroke();

  const drawNeedleCluster = (cx, cy, angle, length, count, spread, snowChance = 0) => {
    for (let i = 0; i < count; i += 1) {
      const ratio = i / Math.max(1, count - 1);
      const a = angle + (ratio - 0.5) * spread + (Math.random() - 0.5) * 0.15;
      const len = length * (0.68 + Math.random() * 0.44);
      const x2 = cx + Math.cos(a) * len;
      const y2 = cy + Math.sin(a) * len;

      const shade = Math.random();
      if (!frosted) {
        if (shade < 0.3) ctx.strokeStyle = "rgba(7, 35, 24, 0.97)";
        else if (shade < 0.62) ctx.strokeStyle = "rgba(15, 56, 40, 0.95)";
        else if (shade < 0.88) ctx.strokeStyle = "rgba(24, 78, 54, 0.92)";
        else ctx.strokeStyle = "rgba(36, 102, 68, 0.88)";
      } else {
        if (shade < 0.24) ctx.strokeStyle = "rgba(16, 58, 40, 0.96)";
        else if (shade < 0.56) ctx.strokeStyle = "rgba(27, 86, 58, 0.94)";
        else if (shade < 0.84) ctx.strokeStyle = "rgba(40, 112, 74, 0.92)";
        else ctx.strokeStyle = "rgba(58, 138, 92, 0.88)";
      }

      ctx.lineWidth = 1.5 + Math.random() * 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (frosted && Math.random() < snowChance) {
        const startRatio = 0.68 + Math.random() * 0.14;
        const sx = cx + (x2 - cx) * startRatio;
        const sy = cy + (y2 - cy) * startRatio;
        ctx.strokeStyle = "rgba(236, 246, 255, 0.76)";
        ctx.lineWidth = 1.6 + Math.random() * 0.7;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
  };

  const steps = 19;
  for (let s = 0; s < steps; s += 1) {
    const t = s / (steps - 1);
    const y = THREE.MathUtils.lerp(size * 0.92, size * 0.13, t);
    const widthScale = Math.sin(Math.pow(1 - t * 0.72, 0.85) * Math.PI * 0.5);
    const branchLen = 108 * (0.34 + 0.66 * widthScale);
    const snowProb = frosted && t > 0.52 ? THREE.MathUtils.lerp(0.08, 0.34, (t - 0.52) / 0.48) : 0;

    drawNeedleCluster(size * 0.5, y, -Math.PI * 0.8, branchLen, 14, 0.84, snowProb);
    drawNeedleCluster(size * 0.5, y, -Math.PI * 0.2, branchLen, 14, 0.84, snowProb);
  }
  drawNeedleCluster(size * 0.5, size * 0.13, -Math.PI * 0.5, 68, 20, 1.28, frosted ? 0.38 : 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCandyCaneTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#fcf8f2";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "#c91d32";
  ctx.lineWidth = 24;
  for (let i = -size; i < size * 2; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  ctx.strokeStyle = "#9b1224";
  ctx.lineWidth = 5;
  for (let i = -size + 26; i < size * 2; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.needsUpdate = true;
  return tex;
}

function createPineconeTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#4e2d18";
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 6;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c += 1) {
      const cx = c * colW + offset;
      const cy = r * rowH + rowH * 0.55;

      ctx.fillStyle = r % 2 === 0 ? "#6d4124" : "#8a5734";
      ctx.beginPath();
      ctx.ellipse(cx, cy, colW * 0.54, rowH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#3a2010";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (r <= 3) {
        ctx.strokeStyle = "rgba(240, 246, 252, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, colW * 0.44, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSnowGrainTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = 108 + Math.floor(Math.random() * 44);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

function createSnowEdgeAlphaTexture(size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.24, "#ffffff");
  grad.addColorStop(0.36, "rgba(220, 220, 220, 1)");
  grad.addColorStop(0.50, "rgba(115, 115, 115, 1)");
  grad.addColorStop(0.68, "rgba(26, 26, 26, 1)");
  grad.addColorStop(0.84, "#000000");
  grad.addColorStop(1, "#000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Merges static BufferGeometries with optional transforms into a single BufferGeometry.
 * Reverses triangle winding when a transform has a negative determinant (mirrored mesh).
 */
export function mergeStaticGeometries(parts) {
  let totalVerts = 0;
  let totalIndices = 0;
  const prepared = [];

  for (const part of parts) {
    const g = part.geometry.clone();
    const flipWinding = Boolean(part.matrix && part.matrix.determinant() < 0);
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    const vertCount = g.attributes.position.count;
    const idxCount = g.index ? g.index.count : vertCount;
    prepared.push({ g, vertCount, idxCount, flipWinding });
    totalVerts += vertCount;
    totalIndices += idxCount;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const IndexArray = totalVerts > 65535 ? Uint32Array : Uint16Array;
  const indices = new IndexArray(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (const { g, vertCount, idxCount, flipWinding } of prepared) {
    positions.set(g.attributes.position.array, vOffset * 3);
    normals.set(g.attributes.normal.array, vOffset * 3);
    if (g.attributes.uv) {
      uvs.set(g.attributes.uv.array, vOffset * 2);
    }

    if (g.index) {
      const src = g.index.array;
      for (let i = 0; i < idxCount; i += 3) {
        indices[iOffset + i] = src[i] + vOffset;
        indices[iOffset + i + 1] = src[flipWinding ? i + 2 : i + 1] + vOffset;
        indices[iOffset + i + 2] = src[flipWinding ? i + 1 : i + 2] + vOffset;
      }
    } else {
      for (let i = 0; i < vertCount; i += 3) {
        indices[iOffset + i] = i + vOffset;
        indices[iOffset + i + 1] = (flipWinding ? i + 2 : i + 1) + vOffset;
        indices[iOffset + i + 2] = (flipWinding ? i + 1 : i + 2) + vOffset;
      }
    }

    vOffset += vertCount;
    iOffset += idxCount;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function easeOutBack(t) {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class ChristmasTree3D {
  constructor(mountEl, { onGiftOpen, stageEl } = {}) {
    this.mountEl = mountEl;
    this.stageEl = stageEl || null;
    this.onGiftOpen = typeof onGiftOpen === "function" ? onGiftOpen : () => {};
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.finePointer = window.matchMedia("(hover: hover)").matches;
    this.isMobile =
      !this.finePointer ||
      window.innerWidth <= 768 ||
      window.matchMedia("(max-width: 768px)").matches;

    this.gifts = [];
    this.giftMeshes = [];
    this.snowmen = [];
    this.bursts = [];
    this.burstPool = [];
    this.burstTexture = null;
    this.ribbonTex = null;
    this.hoveredGift = null;
    this.pointerDownPos = null;
    this.isDragging = false;
    this.clock = new THREE.Clock();
    this.rafId = null;

    this.isPageHidden = document.hidden;
    this.isStageVisible = !this.stageEl;

    this.scrollProgress = 0;
    this.smoothScroll = 0;
    this.orbitEngaged = false;
    this.pointerOffset = new THREE.Vector2(0, 0);
    this.smoothPointer = new THREE.Vector2(0, 0);
    this._tmpVec = new THREE.Vector3();

    this.skyCamPos = new THREE.Vector3(0, 6.8, 10.6);
    this.skyTarget = new THREE.Vector3(0, 11.2, -3.0);
    this.treeCamPos = new THREE.Vector3(0, 2.45, 7.8);
    this.treeTarget = new THREE.Vector3(0, 2.05, 0);
    this.desiredCamPos = new THREE.Vector3().copy(this.skyCamPos);
    this.desiredTarget = new THREE.Vector3().copy(this.skyTarget);

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-99, -99);

    this.initScene();
    this.buildStarrySky();
    this.buildShootingStar();
    this.buildSnowGround();
    this.buildSnowmen();
    this.buildTree();
    this.buildGoldRibbons();
    this.buildPoinsettias();
    this.buildBaublesAndBeads();
    this.buildOrnamentAccents();
    this.buildFairyLights();
    this.buildTopper();
    this.buildGifts();
    this.buildSnowfall();
    this.buildAmbientBokeh();
    this.bindEvents();
    this.handleResize();
    this.syncAnimationState();
  }

  getSnowHeight(x, z) {
    const r = Math.hypot(x, z);
    const dome = 0.26 * Math.exp(-(r * r) / 5.4);
    const ripple =
      (Math.sin(x * 0.72 + 0.4) * Math.cos(z * 0.65 - 0.3) * 0.085 +
        Math.sin(x * 1.4 - z * 1.15) * 0.03) *
      Math.min(1, r / 1.6);
    const falloff = -Math.max(0, (r - 6.5) * 0.075);
    return dome + ripple + falloff;
  }

  buildEnvironment() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    const bgGrad = ctx.createLinearGradient(0, 0, 0, 128);
    bgGrad.addColorStop(0, "#0e1d36");
    bgGrad.addColorStop(0.46, "#1d2e4c");
    bgGrad.addColorStop(0.74, "#4b3a34");
    bgGrad.addColorStop(1, "#7b624c");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 256, 128);

    const spots = [
      { x: 48, y: 42, r: 22, c: "rgba(255, 224, 150, 0.85)" },
      { x: 132, y: 34, r: 26, c: "rgba(255, 240, 198, 0.9)" },
      { x: 208, y: 48, r: 20, c: "rgba(255, 206, 120, 0.8)" },
      { x: 86, y: 62, r: 16, c: "rgba(232, 74, 98, 0.55)" },
      { x: 176, y: 66, r: 18, c: "rgba(255, 215, 138, 0.75)" },
      { x: 26, y: 78, r: 16, c: "rgba(155, 214, 255, 0.55)" },
      { x: 96, y: 92, r: 24, c: "rgba(255, 186, 92, 0.72)" },
      { x: 196, y: 90, r: 22, c: "rgba(255, 204, 120, 0.68)" }
    ];
    for (const s of spots) {
      const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      grad.addColorStop(0, s.c);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }

    const equirectTex = new THREE.CanvasTexture(canvas);
    equirectTex.mapping = THREE.EquirectangularReflectionMapping;
    equirectTex.colorSpace = THREE.SRGBColorSpace;
    equirectTex.needsUpdate = true;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.envRT = pmrem.fromEquirectangular(equirectTex);
    this.scene.environment = this.envRT.texture;
    equirectTex.dispose();
    pmrem.dispose();
  }

  initScene() {
    const width = Math.max(this.mountEl.clientWidth, 300);
    const height = Math.max(this.mountEl.clientHeight, 360);

    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(0x1b2236, 0.017);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 90);
    this.camera.position.copy(this.skyCamPos);
    this.camera.lookAt(this.skyTarget);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    this.renderer.setClearColor(0x000000, 0);
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.touchAction = "pan-y";
    this.mountEl.prepend(this.renderer.domElement);

    this.sharedUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uScale: { value: height * this.pixelRatio * 0.5 }
    };

    this.buildEnvironment();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.skyTarget);
    this.controls.enabled = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minDistance = 4.0;
    this.controls.maxDistance = 11.8;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.36;

    const ambientWarm = new THREE.AmbientLight(0xffd494, 0.36);
    const hemi = new THREE.HemisphereLight(0xb8d4f4, 0x6b4829, 0.84);
    const keyLight = new THREE.DirectionalLight(0xffe0a6, 1.55);
    keyLight.position.set(4.8, 7.5, 5.6);

    const rimLight = new THREE.DirectionalLight(0x8ab8ec, 0.78);
    rimLight.position.set(-5.5, 4.8, -5.2);

    const marketFill = new THREE.DirectionalLight(0xffbe73, 0.48);
    marketFill.position.set(-6.0, 2.8, 3.2);

    const innerGlowLow = new THREE.PointLight(0xffc46b, 3.6, 7.5, 1.5);
    innerGlowLow.position.set(0, 1.15, 0);

    const innerGlowMid = new THREE.PointLight(0xffd284, 3.2, 6.8, 1.5);
    innerGlowMid.position.set(0, 2.35, 0);

    const innerGlowUpper = new THREE.PointLight(0xffe0a3, 2.4, 5.5, 1.55);
    innerGlowUpper.position.set(0, 3.55, 0);

    const frontWarmFill = new THREE.PointLight(0xffe1ae, 2.0, 10.5, 1.35);
    frontWarmFill.position.set(0.35, 1.9, 3.8);

    const backWarmFill = new THREE.PointLight(0xffc97a, 1.35, 8.5, 1.4);
    backWarmFill.position.set(0, 2.0, -3.2);

    this.scene.add(
      ambientWarm,
      hemi,
      keyLight,
      rimLight,
      marketFill,
      innerGlowLow,
      innerGlowMid,
      innerGlowUpper,
      frontWarmFill,
      backWarmFill
    );
  }

  buildStarrySky() {
    const count = this.isMobile ? 1000 : 1800;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xd6ebff),
      new THREE.Color(0xffe7b3)
    ];

    for (let i = 0; i < count; i += 1) {
      const radius = 16 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;

      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = 5.0 + Math.cos(phi) * radius * 0.85;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.8 + Math.random() * 2.1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uScale: this.sharedUniforms.uScale,
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uScale;
        uniform float uReducedMotion;
        varying vec3 vColor;

        void main() {
          float b = uReducedMotion > 0.5 ? 0.82 : (0.62 + 0.35 * sin(uTime * aSpeed + aPhase));
          vColor = aColor * b;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 0.24 * uScale / max(-mvPosition.z, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5)) * 2.0;
          if (dist > 1.0) discard;
          float core = mix(1.0, 0.35, smoothstep(0.0, 0.45, dist));
          float alpha = core * (1.0 - smoothstep(0.45, 1.0, dist)) * 0.95;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });

    this.starField = new THREE.Points(geo, mat);
    this.scene.add(this.starField);
  }

  buildShootingStar() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xfff0c9,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    this.shootingStar = {
      line: new THREE.Line(geo, mat),
      geo,
      mat,
      active: false,
      timer: 2.5,
      elapsed: 0,
      duration: 1.05,
      start: new THREE.Vector3(),
      dir: new THREE.Vector3()
    };
    this.scene.add(this.shootingStar.line);
  }

  buildTree() {
    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.25, 0.72, 12),
      new THREE.MeshStandardMaterial({ color: 0x332016, roughness: 0.95 })
    );
    trunk.position.y = 0.48;

    const core = new THREE.Mesh(
      new THREE.ConeGeometry(1.3, 3.92, 16),
      new THREE.MeshStandardMaterial({
        color: 0x09241a,
        emissive: 0x101c12,
        emissiveIntensity: 0.22,
        roughness: 0.9
      })
    );
    core.position.y = 2.48;
    this.treeGroup.add(trunk, core);

    const frondGeo = new THREE.PlaneGeometry(0.88, 0.98, 3, 4);
    const pos = frondGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const tTip = THREE.MathUtils.clamp((py + 0.49) / 0.98, 0, 1);
      const cup = px * px * 0.14;
      const arch = -Math.pow(tTip, 1.65) * 0.16 + Math.sin(tTip * Math.PI) * 0.04;
      pos.setZ(i, arch - cup);
    }
    frondGeo.computeVertexNormals();

    const innerFrondMat = new THREE.MeshStandardMaterial({
      map: createPineFrondTexture({ frosted: false }),
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      emissive: 0x142616,
      emissiveIntensity: 0.34,
      roughness: 0.78,
      metalness: 0.03
    });

    const outerFrondMat = new THREE.MeshStandardMaterial({
      map: createPineFrondTexture({ frosted: true }),
      alphaTest: 0.28,
      side: THREE.DoubleSide,
      emissive: 0x0a2216,
      emissiveIntensity: 0.22,
      roughness: 0.72,
      metalness: 0.05
    });

    const innerTransforms = [];
    const innerColors = [];
    const outerTransforms = [];
    const outerColors = [];
    const tiers = 24;
    const dummy = new THREE.Object3D();

    for (let tier = 0; tier < tiers; tier += 1) {
      const t = tier / (tiers - 1);
      const y = THREE.MathUtils.lerp(0.5, 4.36, t);
      const baseRadius = THREE.MathUtils.lerp(1.42, 0.14, Math.pow(t, 0.92));

      const rings =
        t > 0.88
          ? [{ rMult: 0.91, count: Math.max(6, Math.round(THREE.MathUtils.lerp(24, 7, t))), depth: "outer" }]
          : [
              { rMult: 0.54, count: Math.max(5, Math.round(THREE.MathUtils.lerp(14, 5, t))), depth: "inner" },
              { rMult: 0.74, count: Math.max(6, Math.round(THREE.MathUtils.lerp(18, 6, t))), depth: "mid" },
              { rMult: 0.91, count: Math.max(7, Math.round(THREE.MathUtils.lerp(24, 7, t))), depth: "outer" }
            ];

      for (const ring of rings) {
        const ringOffset = ring.depth === "inner" ? 0.42 : ring.depth === "mid" ? 0.18 : 0;
        for (let i = 0; i < ring.count; i += 1) {
          const baseAngle = (i / ring.count) * Math.PI * 2 + tier * 2.39996 * 0.25 + ringOffset;
          const angle = baseAngle + (Math.random() - 0.5) * 0.22;
          const whorl = 1 + Math.sin(angle * 5 + tier * 0.9) * 0.06;
          const r = baseRadius * ring.rMult * whorl * (0.87 + Math.random() * 0.19);
          const scaleMult = ring.depth === "outer" ? 0.95 : ring.depth === "mid" ? 0.88 : 0.78;
          const scale = THREE.MathUtils.lerp(1.06, 0.34, t) * scaleMult * (0.86 + Math.random() * 0.24);

          dummy.position.set(
            Math.cos(angle) * r,
            y + (Math.random() - 0.5) * 0.11 + (ring.depth === "outer" ? 0 : 0.04),
            Math.sin(angle) * r
          );
          dummy.rotation.order = "YXZ";
          dummy.rotation.y = -angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.18;
          const pitchBase = ring.depth === "outer" ? 1.08 : ring.depth === "mid" ? 0.98 : 0.86;
          dummy.rotation.x = THREE.MathUtils.lerp(pitchBase, 0.62, t) + (Math.random() - 0.5) * 0.2;
          dummy.rotation.z = (Math.random() - 0.5) * 0.36;
          dummy.scale.set(scale, scale * 1.08, scale);
          dummy.updateMatrix();

          if (ring.depth === "outer") {
            outerTransforms.push(dummy.matrix.clone());
            outerColors.push(new THREE.Color().setHSL(0.41, 0.18, 0.76 + Math.random() * 0.14));
          } else if (ring.depth === "mid") {
            innerTransforms.push(dummy.matrix.clone());
            innerColors.push(new THREE.Color().setHSL(0.42, 0.28, 0.46 + Math.random() * 0.12));
          } else {
            innerTransforms.push(dummy.matrix.clone());
            innerColors.push(new THREE.Color().setHSL(0.43, 0.36, 0.26 + Math.random() * 0.1));
          }
        }
      }
    }

    const innerFrondInstanced = new THREE.InstancedMesh(frondGeo, innerFrondMat, innerTransforms.length);
    const outerFrondInstanced = new THREE.InstancedMesh(frondGeo, outerFrondMat, outerTransforms.length);
    innerTransforms.forEach((mat, idx) => {
      innerFrondInstanced.setMatrixAt(idx, mat);
      innerFrondInstanced.setColorAt(idx, innerColors[idx]);
    });
    outerTransforms.forEach((mat, idx) => {
      outerFrondInstanced.setMatrixAt(idx, mat);
      outerFrondInstanced.setColorAt(idx, outerColors[idx]);
    });
    innerFrondInstanced.instanceMatrix.needsUpdate = true;
    innerFrondInstanced.instanceColor.needsUpdate = true;
    outerFrondInstanced.instanceMatrix.needsUpdate = true;
    outerFrondInstanced.instanceColor.needsUpdate = true;
    this.treeGroup.add(innerFrondInstanced, outerFrondInstanced);
  }

  buildGoldRibbons() {
    const loader = new THREE.TextureLoader();
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xf7df9c,
      emissive: 0x4f350d,
      emissiveIntensity: 0.34,
      metalness: 0.75,
      roughness: 0.25,
      envMapIntensity: 1.45,
      side: THREE.DoubleSide
    });

    loader.load("./assets/gold-ribbon-tex.png", (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(18, 1);
      this.ribbonTex = tex;
      ribbonMat.map = tex;
      ribbonMat.needsUpdate = true;
      if (!this.rafId) this.renderFrame();
    });

    // Merge both spiral ribbons into one BufferGeometry (1 draw call)
    const ribbonCount = 2;
    const segments = 280;
    const halfWidth = 0.042;
    const positions = [];
    const uvs = [];
    const indices = [];

    const p = new THREE.Vector3();
    const pPrev = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const radialOut = new THREE.Vector3();
    const binormal = new THREE.Vector3();

    const sampleRibbonPoint = (startAngle, t, out) => {
      const yBase = THREE.MathUtils.lerp(4.15, 0.56, t);
      const wave = Math.sin(t * Math.PI * 10) * 0.07;
      const rad = THREE.MathUtils.lerp(0.27, 1.68, Math.pow(t, 0.91)) + 0.04;
      const angle = startAngle + t * Math.PI * 3.4;
      return out.set(Math.cos(angle) * rad, yBase + wave, Math.sin(angle) * rad);
    };

    for (let r = 0; r < ribbonCount; r += 1) {
      const startAngle = (r / ribbonCount) * Math.PI * 2;
      const vertBase = r * (segments + 1) * 2;

      for (let i = 0; i <= segments; i += 1) {
        const t = i / segments;
        sampleRibbonPoint(startAngle, t, p);
        sampleRibbonPoint(startAngle, Math.max(0, t - 0.002), pPrev);
        sampleRibbonPoint(startAngle, Math.min(1, t + 0.002), pNext);
        tangent.subVectors(pNext, pPrev).normalize();

        radialOut.set(p.x, 0, p.z).normalize();
        binormal.crossVectors(tangent, radialOut).normalize();
        binormal.lerp(UP_VEC, 0.35).normalize();

        const hw = halfWidth * THREE.MathUtils.lerp(0.68, 1.22, t);
        positions.push(
          p.x + binormal.x * hw + radialOut.x * 0.006,
          p.y + binormal.y * hw,
          p.z + binormal.z * hw + radialOut.z * 0.006,
          p.x - binormal.x * hw - radialOut.x * 0.006,
          p.y - binormal.y * hw,
          p.z - binormal.z * hw - radialOut.z * 0.006
        );
        uvs.push(t, 0, t, 1);

        if (i < segments) {
          const base = vertBase + i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    ribbonGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    ribbonGeo.setIndex(indices);
    ribbonGeo.computeVertexNormals();
    this.treeGroup.add(new THREE.Mesh(ribbonGeo, ribbonMat));

    const pearlGeo = new THREE.SphereGeometry(0.021, 8, 8);
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xf8ebd0,
      emissive: 0x3b2a10,
      emissiveIntensity: 0.22,
      metalness: 0.9,
      roughness: 0.14
    });

    const strandCount = 2;
    const beadsPerStrand = 78;
    const pearlGarland = new THREE.InstancedMesh(pearlGeo, pearlMat, strandCount * beadsPerStrand);
    const dummy = new THREE.Object3D();
    let idx = 0;

    for (let s = 0; s < strandCount; s += 1) {
      const startAngle = (s / strandCount) * Math.PI * 2 + Math.PI * 0.5;
      for (let b = 0; b < beadsPerStrand; b += 1) {
        const t = b / (beadsPerStrand - 1);
        const yBase = THREE.MathUtils.lerp(4.06, 0.62, t);
        const swag = Math.abs(Math.sin(t * Math.PI * 7)) * -0.065;
        const rad = THREE.MathUtils.lerp(0.28, 1.69, Math.pow(t, 0.91)) + 0.04;
        const angle = startAngle + t * Math.PI * 3.4;

        dummy.position.set(Math.cos(angle) * rad, yBase + swag, Math.sin(angle) * rad);
        dummy.scale.setScalar(THREE.MathUtils.lerp(0.75, 1.15, t));
        dummy.updateMatrix();
        pearlGarland.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    pearlGarland.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(pearlGarland);
  }

  buildPoinsettias() {
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.06, 0.06, 0, 0.16);
    petalShape.quadraticCurveTo(-0.06, 0.06, 0, 0);

    const petalGeo = new THREE.ShapeGeometry(petalShape);
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0x9b182f,
      emissive: 0x2b050b,
      emissiveIntensity: 0.35,
      roughness: 0.65,
      side: THREE.DoubleSide
    });
    const centerMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf76,
      emissive: 0x805a12,
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.25
    });
    const centerGeo = new THREE.SphereGeometry(0.025, 8, 8);

    const spots = [
      { t: 0.22, angle: 0.6 },
      { t: 0.28, angle: 2.35 },
      { t: 0.24, angle: 4.1 },
      { t: 0.44, angle: 1.45 },
      { t: 0.48, angle: 3.3 },
      { t: 0.45, angle: 5.25 },
      { t: 0.64, angle: 0.25 },
      { t: 0.68, angle: 2.1 },
      { t: 0.65, angle: 4.45 },
      { t: 0.82, angle: 1.15 },
      { t: 0.84, angle: 3.65 },
      { t: 0.86, angle: 5.5 }
    ];

    const petalsInstanced = new THREE.InstancedMesh(petalGeo, petalMat, spots.length * 6);
    const centersInstanced = new THREE.InstancedMesh(centerGeo, centerMat, spots.length);

    const flowerDummy = new THREE.Object3D();
    const localDummy = new THREE.Object3D();
    const combined = new THREE.Matrix4();
    let petalIdx = 0;

    spots.forEach((spot, sIdx) => {
      const y = THREE.MathUtils.lerp(0.65, 4.1, spot.t);
      const rad = THREE.MathUtils.lerp(1.66, 0.28, Math.pow(spot.t, 0.91)) + 0.04;
      const cosA = Math.cos(spot.angle);
      const sinA = Math.sin(spot.angle);

      flowerDummy.position.set(cosA * rad, y, sinA * rad);
      flowerDummy.lookAt(cosA * (rad + 2), y + 0.45, sinA * (rad + 2));
      flowerDummy.updateMatrix();

      for (let p = 0; p < 6; p += 1) {
        localDummy.position.set(0, 0, 0);
        localDummy.rotation.set(0.25, 0, (p / 6) * Math.PI * 2);
        localDummy.updateMatrix();
        combined.multiplyMatrices(flowerDummy.matrix, localDummy.matrix);
        petalsInstanced.setMatrixAt(petalIdx, combined);
        petalIdx += 1;
      }

      localDummy.position.set(0, 0, 0.012);
      localDummy.rotation.set(0, 0, 0);
      localDummy.updateMatrix();
      combined.multiplyMatrices(flowerDummy.matrix, localDummy.matrix);
      centersInstanced.setMatrixAt(sIdx, combined);
    });

    petalsInstanced.instanceMatrix.needsUpdate = true;
    centersInstanced.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(petalsInstanced, centersInstanced);
  }

  buildBaublesAndBeads() {
    const baubleGeo = new THREE.SphereGeometry(0.078, 20, 18);
    const baubleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0x2a1406,
      emissiveIntensity: 0.16,
      metalness: 0.88,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 1.0,
      envMapIntensity: 1.75
    });

    const baubleCount = 84;
    const baubles = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);
    const baublePalette = [
      new THREE.Color(0xd41c38),
      new THREE.Color(0xd99e43),
      new THREE.Color(0xdce4ee),
      new THREE.Color(0x9e152c),
      new THREE.Color(0xf2cf7e),
      new THREE.Color(0xc8d4e3)
    ];

    const hookMat = new THREE.MeshStandardMaterial({
      color: 0xf4d88c,
      metalness: 0.92,
      roughness: 0.18
    });
    const capGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.024, 10);
    const hookGeo = new THREE.TorusGeometry(0.014, 0.0032, 6, 12);
    const caps = new THREE.InstancedMesh(capGeo, hookMat, baubleCount);
    const hooks = new THREE.InstancedMesh(hookGeo, hookMat, baubleCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < baubleCount; i += 1) {
      const t = 0.07 + (i / baubleCount) * 0.85;
      const angle = i * 2.39996;
      const y = THREE.MathUtils.lerp(0.56, 4.14, t);
      const rad = THREE.MathUtils.lerp(1.66, 0.28, Math.pow(t, 0.91)) * (0.97 + Math.random() * 0.06);
      const s = THREE.MathUtils.lerp(1.16, 0.62, t);
      const bx = Math.cos(angle) * rad;
      const bz = Math.sin(angle) * rad;

      dummy.position.set(bx, y, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      baubles.setMatrixAt(i, dummy.matrix);
      baubles.setColorAt(i, baublePalette[i % baublePalette.length]);

      dummy.position.set(bx, y + 0.081 * s, bz);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, y + 0.102 * s, bz);
      dummy.rotation.set(0, -angle + Math.PI * 0.5, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      hooks.setMatrixAt(i, dummy.matrix);
    }
    baubles.instanceMatrix.needsUpdate = true;
    baubles.instanceColor.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    hooks.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(baubles, caps, hooks);

    const beadGeo = new THREE.SphereGeometry(0.015, 6, 6);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xf4dc9c,
      emissive: 0x4f3910,
      emissiveIntensity: 0.28,
      metalness: 0.9,
      roughness: 0.15
    });

    const strands = 18;
    const beadsPerStrand = 6;
    const beadsInstanced = new THREE.InstancedMesh(beadGeo, beadMat, strands * beadsPerStrand);
    let idx = 0;
    for (let s = 0; s < strands; s += 1) {
      const t = 0.12 + (s / strands) * 0.72;
      const angle = s * 1.85 + 0.5;
      const topY = THREE.MathUtils.lerp(0.75, 3.85, t);
      const rad = THREE.MathUtils.lerp(1.64, 0.36, Math.pow(t, 0.91)) + 0.05;
      const bx = Math.cos(angle) * rad;
      const bz = Math.sin(angle) * rad;

      for (let b = 0; b < beadsPerStrand; b += 1) {
        dummy.position.set(bx, topY - b * 0.046, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(b === beadsPerStrand - 1 ? 1.55 : 1);
        dummy.updateMatrix();
        beadsInstanced.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    beadsInstanced.instanceMatrix.needsUpdate = true;
    this.treeGroup.add(beadsInstanced);
  }

  buildOrnamentAccents() {
    const dummy = new THREE.Object3D();

    // 1. Sculpted Brown Pinecones
    const conePts = [];
    const coneSteps = 18;
    for (let i = 0; i <= coneSteps; i += 1) {
      const t = i / coneSteps;
      const y = (t - 0.5) * 0.14;
      const envelope = Math.sin(t * Math.PI) * (0.72 + 0.28 * (1 - t));
      const ridge = 0.86 + 0.14 * Math.abs(Math.sin(t * Math.PI * 6));
      const r = i === 0 || i === coneSteps ? 0.002 : 0.052 * envelope * ridge;
      conePts.push(new THREE.Vector2(r, y));
    }
    const pinecones = new THREE.InstancedMesh(
      new THREE.LatheGeometry(conePts, 12),
      new THREE.MeshStandardMaterial({
        map: createPineconeTexture(),
        roughness: 0.82,
        metalness: 0.04
      }),
      26
    );

    for (let i = 0; i < 26; i += 1) {
      const t = 0.08 + (i / 26) * 0.66;
      const angle = i * 2.39996 + 0.72;
      const y = THREE.MathUtils.lerp(0.6, 3.45, t);
      const rad = THREE.MathUtils.lerp(1.64, 0.48, Math.pow(t, 0.91)) * (0.98 + Math.random() * 0.05);
      const s = THREE.MathUtils.lerp(1.12, 0.78, t);

      dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      dummy.rotation.order = "YXZ";
      dummy.rotation.y = -angle + Math.PI * 0.5;
      dummy.rotation.x = 0.28 + (Math.random() - 0.5) * 0.18;
      dummy.rotation.z = (Math.random() - 0.5) * 0.3;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      pinecones.setMatrixAt(i, dummy.matrix);
    }
    pinecones.instanceMatrix.needsUpdate = true;

    // 2. Glossy Red-and-White Candy Canes
    const canePath = new THREE.CurvePath();
    canePath.add(new THREE.LineCurve3(new THREE.Vector3(0, -0.11, 0), new THREE.Vector3(0, 0.07, 0)));
    const hookPts = [];
    for (let i = 0; i <= 10; i += 1) {
      const a = (i / 10) * Math.PI;
      hookPts.push(new THREE.Vector3(0.042 - Math.cos(a) * 0.042, 0.07 + Math.sin(a) * 0.042, 0));
    }
    canePath.add(new THREE.CatmullRomCurve3(hookPts));

    const candyCanes = new THREE.InstancedMesh(
      new THREE.TubeGeometry(canePath, 26, 0.019, 10, false),
      new THREE.MeshPhysicalMaterial({
        map: createCandyCaneTexture(),
        roughness: 0.18,
        metalness: 0.04,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12
      }),
      20
    );

    for (let i = 0; i < 20; i += 1) {
      const t = 0.12 + (i / 20) * 0.7;
      const angle = i * 2.39996 + 1.45;
      const y = THREE.MathUtils.lerp(0.72, 3.62, t);
      const rad = THREE.MathUtils.lerp(1.65, 0.46, Math.pow(t, 0.91)) * (0.99 + Math.random() * 0.05);
      const s = THREE.MathUtils.lerp(1.06, 0.76, t);

      dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      dummy.rotation.order = "YXZ";
      dummy.rotation.y = -angle + (i % 2 === 0 ? 0.35 : -0.35);
      dummy.rotation.x = (Math.random() - 0.5) * 0.16;
      dummy.rotation.z = (Math.random() - 0.5) * 0.22;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      candyCanes.setMatrixAt(i, dummy.matrix);
    }
    candyCanes.instanceMatrix.needsUpdate = true;

    // 3. Mini Hanging Golden Stars
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 0.072 : 0.03;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const sx = Math.cos(a) * r;
      const sy = -Math.sin(a) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();

    const miniStarGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2
    });
    miniStarGeo.center();

    const miniStars = new THREE.InstancedMesh(
      miniStarGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffe092,
        emissive: 0x7d5814,
        emissiveIntensity: 0.42,
        metalness: 0.88,
        roughness: 0.16,
        envMapIntensity: 1.5
      }),
      24
    );

    for (let i = 0; i < 24; i += 1) {
      const t = 0.1 + (i / 24) * 0.8;
      const angle = i * 2.39996 + 2.15;
      const y = THREE.MathUtils.lerp(0.68, 4.02, t);
      const rad = THREE.MathUtils.lerp(1.66, 0.32, Math.pow(t, 0.91)) * (0.99 + Math.random() * 0.05);
      const s = THREE.MathUtils.lerp(1.08, 0.72, t);

      dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
      dummy.rotation.order = "YXZ";
      dummy.rotation.y = -angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.45;
      dummy.rotation.x = (Math.random() - 0.5) * 0.15;
      dummy.rotation.z = (Math.random() - 0.5) * 0.2;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      miniStars.setMatrixAt(i, dummy.matrix);
    }
    miniStars.instanceMatrix.needsUpdate = true;

    this.treeGroup.add(pinecones, candyCanes, miniStars);
  }

  buildFairyLights() {
    const total = 360;
    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const speeds = new Float32Array(total);

    const warmGold = new THREE.Color(0xffe092);
    const warmWhite = new THREE.Color(0xfff7df);
    const rubyGlow = new THREE.Color(0xff5a6b);
    const iceGlow = new THREE.Color(0x7ce8ff);

    const bulbInstanced = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.016, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      total
    );
    const dummy = new THREE.Object3D();

    for (let i = 0; i < total; i += 1) {
      const t = i / (total - 1);
      const y = THREE.MathUtils.lerp(0.5, 4.32, t);
      const baseRad = THREE.MathUtils.lerp(1.69, 0.25, Math.pow(t, 0.91));
      const rad = i % 3 === 0 ? baseRad * 0.88 : baseRad + (Math.random() - 0.5) * 0.07;
      const angle = i * 2.39996 + Math.random() * 0.3;

      const lx = Math.cos(angle) * rad;
      const lz = Math.sin(angle) * rad;
      positions[i * 3] = lx;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = lz;

      let c = warmGold;
      if (i % 9 === 0) c = rubyGlow;
      else if (i % 13 === 0) c = iceGlow;
      else if (i % 2 === 0) c = warmWhite;

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = THREE.MathUtils.lerp(52, 34, t) * (0.85 + Math.random() * 0.35);
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 1.6 + Math.random() * 2.8;

      dummy.position.set(lx, y, lz);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1.35, 1);
      dummy.updateMatrix();
      bulbInstanced.setMatrixAt(i, dummy.matrix);
      bulbInstanced.setColorAt(i, c);
    }

    bulbInstanced.instanceMatrix.needsUpdate = true;
    bulbInstanced.instanceColor.needsUpdate = true;
    this.treeGroup.add(bulbInstanced);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uPixelRatio: this.sharedUniforms.uPixelRatio
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vPulse;

        void main() {
          vColor = aColor;
          vPulse = 0.55 + 0.45 * sin(uTime * aSpeed + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (0.85 + 0.45 * vPulse) * (7.2 / max(-mvPosition.z, 1.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vPulse;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float dist = length(uv);
          if (dist > 0.5) discard;
          float core = smoothstep(0.18, 0.0, dist);
          float halo = pow(max(0.0, 1.0 - dist * 2.0), 1.75);
          float rayX = exp(-abs(uv.y) * 28.0) * max(0.0, 1.0 - abs(uv.x) * 2.2);
          float rayY = exp(-abs(uv.x) * 28.0) * max(0.0, 1.0 - abs(uv.y) * 2.2);
          float glint = (rayX + rayY) * 0.42 * pow(vPulse, 2.0);
          vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), clamp(core * 0.8 + glint * 0.5, 0.0, 1.0));
          float alpha = (halo * 0.9 + core * 0.7 + glint) * vPulse;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.treeGroup.add(new THREE.Points(geo, mat));
  }

  buildTopper() {
    const topperGroup = new THREE.Group();
    topperGroup.position.set(0, 4.52, 0);

    const starShape = new THREE.Shape();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? (i % 4 === 0 ? 0.32 : 0.22) : 0.085;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    starGeo.center();

    this.starMesh = new THREE.Mesh(
      starGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffe4a3,
        emissive: 0xe6c88a,
        emissiveIntensity: 1.25,
        metalness: 0.85,
        roughness: 0.16
      })
    );
    topperGroup.add(this.starMesh);

    this.starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSoftCircleTexture(
          "rgba(255, 244, 208, 0.95)",
          "rgba(230, 200, 138, 0.3)",
          128
        ),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.starHalo.scale.set(1.55, 1.55, 1);
    topperGroup.add(this.starHalo);

    this.starLight = new THREE.PointLight(0xffe19c, 2.2, 6.5);
    topperGroup.add(this.starLight);

    this.treeGroup.add(topperGroup);
  }

  buildSnowGround() {
    const hillGeo = new THREE.PlaneGeometry(24, 24, 56, 56);
    hillGeo.rotateX(-Math.PI / 2);

    const pos = hillGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const centerSnow = new THREE.Color(0xf5f4f0);
    const midIce = new THREE.Color(0xc2cadc);
    const edgeNight = new THREE.Color(0x36364a);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, this.getSnowHeight(x, z));

      const r = Math.hypot(x, z);
      if (r < 3.0) {
        tmpColor.copy(centerSnow);
      } else if (r < 5.5) {
        tmpColor.lerpColors(centerSnow, midIce, (r - 3.0) / 2.5);
      } else {
        tmpColor.lerpColors(midIce, edgeNight, Math.min(1, (r - 5.5) / 4.0));
      }
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    hillGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    hillGeo.computeVertexNormals();

    const hill = new THREE.Mesh(
      hillGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        bumpMap: createSnowGrainTexture(),
        bumpScale: 0.025,
        alphaMap: createSnowEdgeAlphaTexture(),
        transparent: true,
        alphaTest: 0.008,
        depthWrite: true,
        roughness: 0.72,
        metalness: 0.06
      })
    );
    this.scene.add(hill);

    // 5 snowdrifts combined into 1 InstancedMesh
    const drifts = [
      { x: -1.9, z: -0.9, rx: 0.85, ry: 0.22, rz: 0.65, ryRot: 0.4 },
      { x: 2.05, z: -0.85, rx: 0.9, ry: 0.24, rz: 0.7, ryRot: -0.5 },
      { x: -0.2, z: 2.15, rx: 0.95, ry: 0.18, rz: 0.6, ryRot: 0.15 },
      { x: 1.4, z: -2.1, rx: 0.82, ry: 0.21, rz: 0.68, ryRot: 0.9 },
      { x: -2.4, z: 0.85, rx: 0.78, ry: 0.19, rz: 0.62, ryRot: -0.35 }
    ];
    const driftsInstanced = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 18, 12),
      new THREE.MeshStandardMaterial({ color: 0xf0f3f8, roughness: 0.78, metalness: 0.04 }),
      drifts.length
    );
    const dummy = new THREE.Object3D();
    drifts.forEach((d, idx) => {
      dummy.position.set(d.x, this.getSnowHeight(d.x, d.z) - d.ry * 0.35, d.z);
      dummy.rotation.set(0, d.ryRot, 0);
      dummy.scale.set(d.rx, d.ry, d.rz);
      dummy.updateMatrix();
      driftsInstanced.setMatrixAt(idx, dummy.matrix);
    });
    driftsInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(driftsInstanced);

    // 4 decorative wrapped base presents rendered via 2 InstancedMeshes
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const decorBodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.24
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe9cb88,
      emissive: 0x3b2a0c,
      emissiveIntensity: 0.22,
      metalness: 0.75,
      roughness: 0.22
    });
    const decorBoxes = [
      { x: -0.85, z: 0.82, w: 0.38, h: 0.2, d: 0.32, ry: 0.35, color: 0xcab072 },
      { x: 0.82, z: 0.88, w: 0.34, h: 0.23, d: 0.34, ry: -0.45, color: 0x8c2338 },
      { x: 0.35, z: -1.08, w: 0.42, h: 0.21, d: 0.32, ry: 0.18, color: 0xd7cfc2 },
      { x: -0.94, z: -0.76, w: 0.32, h: 0.24, d: 0.3, ry: 0.7, color: 0x163d34 }
    ];
    const decorBodies = new THREE.InstancedMesh(unitBoxGeo, decorBodyMat, decorBoxes.length);
    const decorRibbons = new THREE.InstancedMesh(unitBoxGeo, ribbonMat, decorBoxes.length * 2);

    decorBoxes.forEach((b, idx) => {
      const y = this.getSnowHeight(b.x, b.z) + b.h * 0.44;
      dummy.position.set(b.x, y, b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      decorBodies.setMatrixAt(idx, dummy.matrix);
      decorBodies.setColorAt(idx, tmpColor.setHex(b.color));

      dummy.scale.set(b.w + 0.014, b.h + 0.012, 0.045);
      dummy.updateMatrix();
      decorRibbons.setMatrixAt(idx * 2, dummy.matrix);

      dummy.scale.set(0.045, b.h + 0.012, b.d + 0.014);
      dummy.updateMatrix();
      decorRibbons.setMatrixAt(idx * 2 + 1, dummy.matrix);
    });
    decorBodies.instanceMatrix.needsUpdate = true;
    decorBodies.instanceColor.needsUpdate = true;
    decorRibbons.instanceMatrix.needsUpdate = true;
    this.scene.add(decorBodies, decorRibbons);

    // Sparkling settled snow crystals on the hill (single GPU shader draw call)
    const count = this.isMobile ? 150 : 260;
    const positions = new Float32Array(count * 3);
    const sparkleColors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const iceWhite = new THREE.Color(0xffffff);
    const iceBlue = new THREE.Color(0xbce2ff);
    const warmTint = new THREE.Color(0xffe9bd);

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const r = 0.55 + Math.sqrt(Math.random()) * 3.55;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      positions[i * 3] = x;
      positions[i * 3 + 1] = this.getSnowHeight(x, z) + 0.028;
      positions[i * 3 + 2] = z;

      const c = r < 2.2 && i % 3 === 0 ? warmTint : i % 2 === 0 ? iceWhite : iceBlue;
      sparkleColors[i * 3] = c.r;
      sparkleColors[i * 3 + 1] = c.g;
      sparkleColors[i * 3 + 2] = c.b;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const sparkleGeo = new THREE.BufferGeometry();
    sparkleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    sparkleGeo.setAttribute("aColor", new THREE.BufferAttribute(sparkleColors, 3));
    sparkleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const sparkleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uPixelRatio: this.sharedUniforms.uPixelRatio
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          vColor = aColor;
          vTwinkle = pow(max(0.0, sin(uTime * 2.2 + aPhase)), 4.0);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (6.0 + 10.0 * vTwinkle) * uPixelRatio * (4.8 / max(-mvPosition.z, 1.0));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor, glow * (0.25 + 0.75 * vTwinkle));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.scene.add(new THREE.Points(sparkleGeo, sparkleMat));
  }

  buildSnowmen() {
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.74, metalness: 0.04 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.35, metalness: 0.2 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf2741f, roughness: 0.55 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf6efe6, roughness: 0.85 });
    const twigMat = new THREE.MeshStandardMaterial({ color: 0x4a3122, roughness: 0.92 });

    const knitMaterials = new Map();
    const getKnitMat = (hex) => {
      if (!knitMaterials.has(hex)) {
        knitMaterials.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 }));
      }
      return knitMaterials.get(hex);
    };

    const baseGeo = new THREE.SphereGeometry(0.3, 18, 14);
    const torsoGeo = new THREE.SphereGeometry(0.22, 16, 12);
    const headGeo = new THREE.SphereGeometry(0.155, 16, 12);
    const buttonGeo = new THREE.SphereGeometry(0.019, 8, 8);
    const noseGeo = new THREE.ConeGeometry(0.024, 0.13, 8);
    const cuffGeo = new THREE.TorusGeometry(0.132, 0.028, 8, 18);
    const crownGeo = new THREE.SphereGeometry(0.136, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const pomGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const scarfRingGeo = new THREE.TorusGeometry(0.145, 0.032, 8, 18);
    const scarfTailGeo = new THREE.BoxGeometry(0.06, 0.19, 0.025);
    const armGeo = new THREE.CylinderGeometry(0.011, 0.016, 0.28, 6);

    const mergedBodyGeo = mergeStaticGeometries([
      { geometry: baseGeo, matrix: composeMatrix(0, 0.24, 0, 0, 0, 0, 1, 0.88, 1) },
      { geometry: torsoGeo, matrix: composeMatrix(0, 0.62, 0, 0, 0, 0, 1, 0.9, 1) },
      { geometry: headGeo, matrix: composeMatrix(0, 0.92, 0) }
    ]);

    const mergedCoalGeo = mergeStaticGeometries([
      { geometry: buttonGeo, matrix: composeMatrix(0, 0.7, 0.195) },
      { geometry: buttonGeo, matrix: composeMatrix(0, 0.62, 0.215) },
      { geometry: buttonGeo, matrix: composeMatrix(0, 0.54, 0.195) },
      { geometry: buttonGeo, matrix: composeMatrix(-0.052, 0.96, 0.138, 0, 0, 0, 0.82, 0.82, 0.82) },
      { geometry: buttonGeo, matrix: composeMatrix(0.052, 0.96, 0.138, 0, 0, 0, 0.82, 0.82, 0.82) }
    ]);

    const mergedArmsGeo = mergeStaticGeometries(
      [-1, 1].map((side) => ({
        geometry: armGeo,
        matrix: composeMatrix(side * 0.28, 0.67, 0.02, 0, side * 0.18, side * -0.82)
      }))
    );

    const mergedScarfGeo = mergeStaticGeometries([
      { geometry: scarfRingGeo, matrix: composeMatrix(0, 0.79, 0, Math.PI * 0.5, 0, 0) },
      { geometry: scarfTailGeo, matrix: composeMatrix(0.09, 0.7, 0.145, -0.18, 0, -0.26) }
    ]);

    const mergedHatTrimGeo = mergeStaticGeometries([
      { geometry: cuffGeo, matrix: composeMatrix(0, 0, 0, Math.PI * 0.5, 0, 0) },
      { geometry: pomGeo, matrix: composeMatrix(0, 0.155, 0) }
    ]);

    [baseGeo, torsoGeo, headGeo, buttonGeo, cuffGeo, pomGeo, scarfRingGeo, scarfTailGeo, armGeo].forEach((g) =>
      g.dispose()
    );

    const configs = [
      { x: -1.42, z: 1.46, scale: 1.0, rotY: 0.54, hatColor: 0xc6243b, scarfColor: 0xc6243b, tilt: 0.05 },
      { x: 1.44, z: 1.28, scale: 0.85, rotY: -0.62, hatColor: 0x2274b8, scarfColor: 0x2274b8, tilt: -0.07 },
      { x: -0.35, z: -2.0, scale: 0.92, rotY: 2.95, hatColor: 0xc6243b, scarfColor: 0x2274b8, tilt: 0.04 }
    ];

    configs.forEach((cfg, idx) => {
      const group = new THREE.Group();

      const nose = new THREE.Mesh(noseGeo, carrotMat);
      nose.rotation.x = Math.PI * 0.5;
      nose.position.set(0, 0.915, 0.2);

      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 1.03, -0.01);
      hatGroup.rotation.set(-0.14, 0, cfg.tilt);
      const crown = new THREE.Mesh(crownGeo, getKnitMat(cfg.hatColor));
      crown.position.y = 0.005;
      hatGroup.add(new THREE.Mesh(mergedHatTrimGeo, cuffMat), crown);

      group.add(
        new THREE.Mesh(mergedBodyGeo, snowMat),
        new THREE.Mesh(mergedCoalGeo, coalMat),
        new THREE.Mesh(mergedArmsGeo, twigMat),
        new THREE.Mesh(mergedScarfGeo, getKnitMat(cfg.scarfColor)),
        nose,
        hatGroup
      );

      const groundY = this.getSnowHeight(cfg.x, cfg.z);
      group.position.set(cfg.x, groundY - 0.03, cfg.z);
      group.rotation.y = cfg.rotY;
      group.scale.setScalar(cfg.scale);
      this.scene.add(group);

      this.snowmen.push({ group, phase: idx * 2.1 });
    });
  }

  createGiftMesh(boxColor, ribbonColor, sharedGeos) {
    const group = new THREE.Group();

    const boxMat = new THREE.MeshStandardMaterial({
      color: boxColor,
      emissive: boxColor,
      emissiveIntensity: 0.12,
      roughness: 0.36,
      metalness: 0.24
    });

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: ribbonColor,
      emissive: ribbonColor,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.72
    });

    const boxMesh = new THREE.Mesh(sharedGeos.box, boxMat);
    const ribbonMesh = new THREE.Mesh(sharedGeos.ribbon, ribbonMat);
    const cordMesh = new THREE.Mesh(sharedGeos.cord, sharedGeos.cordMat);
    group.add(boxMesh, ribbonMesh, cordMesh);

    return { group, boxMat, ribbonMat, hitMeshes: [boxMesh, ribbonMesh] };
  }

  buildGifts() {
    const bowLoopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.036, 0.038, 0.018),
      new THREE.Vector3(0.072, 0.026, 0),
      new THREE.Vector3(0.056, -0.004, -0.016),
      new THREE.Vector3(0.012, 0, 0)
    ]);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.006, 0, 0.006),
      new THREE.Vector3(0.044, -0.016, 0.042),
      new THREE.Vector3(0.068, -0.052, 0.062)
    ]);

    const rawBox = new THREE.BoxGeometry(0.245, 0.2, 0.245);
    const rawLid = new THREE.BoxGeometry(0.26, 0.04, 0.26);
    const rawBandA = new THREE.BoxGeometry(0.268, 0.224, 0.046);
    const rawBandB = new THREE.BoxGeometry(0.046, 0.224, 0.268);
    const rawBowLoop = new THREE.TubeGeometry(bowLoopCurve, 22, 0.013, 8, false);
    const rawKnot = new THREE.SphereGeometry(0.02, 10, 8);
    const rawTail = new THREE.TubeGeometry(tailCurve, 14, 0.011, 7, false);
    const rawCord = new THREE.CylinderGeometry(0.0032, 0.0032, 0.105, 6);
    const rawHookRing = new THREE.TorusGeometry(0.014, 0.0032, 6, 12);

    const sharedGeos = {
      box: mergeStaticGeometries([
        { geometry: rawBox },
        { geometry: rawLid, matrix: composeMatrix(0, 0.095, 0) }
      ]),
      ribbon: mergeStaticGeometries([
        { geometry: rawBandA, matrix: composeMatrix(0, 0.004, 0) },
        { geometry: rawBandB, matrix: composeMatrix(0, 0.004, 0) },
        { geometry: rawBowLoop, matrix: composeMatrix(0, 0.12, 0, 0.18, 0.24, 0.06, -1, 1, 1) },
        { geometry: rawBowLoop, matrix: composeMatrix(0, 0.12, 0, -0.18, -0.24, -0.06, 1, 1, 1) },
        { geometry: rawKnot, matrix: composeMatrix(0, 0.12, 0, 0, 0, 0, 1.15, 0.85, 1.0) },
        { geometry: rawTail, matrix: composeMatrix(0, 0.12, 0, 0, 0.28, 0, -1, 1, 1) },
        { geometry: rawTail, matrix: composeMatrix(0, 0.12, 0, 0, -0.28, 0, 1, 1, 1) }
      ]),
      cord: mergeStaticGeometries([
        { geometry: rawCord, matrix: composeMatrix(0, 0.175, 0) },
        { geometry: rawHookRing, matrix: composeMatrix(0, 0.228, 0) }
      ]),
      cordMat: new THREE.MeshStandardMaterial({
        color: 0xf4d88c,
        metalness: 0.9,
        roughness: 0.2
      })
    };

    [rawBox, rawLid, rawBandA, rawBandB, rawBowLoop, rawKnot, rawTail, rawCord, rawHookRing].forEach((g) =>
      g.dispose()
    );

    const placements = [
      { y: 0.78, radius: 1.63, angle: 0.2, tiltX: 0.08, tiltZ: -0.11 },
      { y: 0.88, radius: 1.59, angle: 1.55, tiltX: -0.07, tiltZ: 0.12 },
      { y: 0.84, radius: 1.61, angle: 2.95, tiltX: 0.1, tiltZ: 0.09 },
      { y: 0.86, radius: 1.6, angle: 4.45, tiltX: -0.09, tiltZ: -0.13 },
      { y: 1.58, radius: 1.31, angle: 0.88, tiltX: 0.11, tiltZ: 0.1 },
      { y: 1.66, radius: 1.27, angle: 2.4, tiltX: -0.1, tiltZ: -0.08 },
      { y: 1.62, radius: 1.29, angle: 3.95, tiltX: 0.06, tiltZ: -0.14 },
      { y: 1.64, radius: 1.28, angle: 5.45, tiltX: -0.12, tiltZ: 0.09 },
      { y: 2.38, radius: 1.01, angle: 0.45, tiltX: 0.09, tiltZ: 0.13 },
      { y: 2.44, radius: 0.99, angle: 2.1, tiltX: -0.08, tiltZ: -0.11 },
      { y: 2.4, radius: 1.0, angle: 3.7, tiltX: 0.11, tiltZ: -0.07 },
      { y: 3.04, radius: 0.75, angle: 5.05, tiltX: -0.06, tiltZ: 0.14 }
    ];

    placements.forEach((slot, idx) => {
      const boxColor = BOX_PALETTE[idx % BOX_PALETTE.length];
      const ribbonColor = RIBBON_PALETTE[idx % RIBBON_PALETTE.length];
      const { group, boxMat, ribbonMat, hitMeshes } = this.createGiftMesh(boxColor, ribbonColor, sharedGeos);

      group.position.set(Math.cos(slot.angle) * slot.radius, slot.y, Math.sin(slot.angle) * slot.radius);
      group.rotation.order = "YXZ";
      group.rotation.y = -slot.angle + Math.PI * 0.25;
      group.rotation.x = slot.tiltX;
      group.rotation.z = slot.tiltZ;
      group.userData.giftId = idx;

      for (const mesh of hitMeshes) {
        mesh.userData.giftId = idx;
        this.giftMeshes.push(mesh);
      }

      this.treeGroup.add(group);

      this.gifts.push({
        id: idx,
        group,
        boxMat,
        ribbonMat,
        baseY: slot.y,
        baseRotZ: slot.tiltZ,
        ribbonColorIndex: idx % RIBBON_PALETTE.length,
        state: "idle",
        spawnElapsed: 0
      });
    });
  }

  buildSnowfall() {
    const count = this.isMobile ? 220 : 480;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const swayFreqs = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = Math.random() * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

      speeds[i] = 0.45 + Math.random() * 0.7;
      swayFreqs[i] = 0.6 + Math.random() * 0.9;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aSwayFreq", new THREE.BufferAttribute(swayFreqs, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uScale: this.sharedUniforms.uScale,
        uReducedMotion: { value: this.reducedMotion ? 1.0 : 0.0 }
      },
      vertexShader: `
        attribute float aSpeed;
        attribute float aSwayFreq;
        attribute float aPhase;
        uniform float uTime;
        uniform float uScale;
        uniform float uReducedMotion;
        varying float vFog;

        void main() {
          vec3 p = position;
          if (uReducedMotion < 0.5) {
            p.y = mod(position.y - uTime * aSpeed + 0.5, 16.0) - 0.5;
            p.x += sin(uTime * aSwayFreq + aPhase) * 0.28;
          }
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = -mvPosition.z;
          vFog = exp(-0.000289 * dist * dist);
          gl_PointSize = 0.11 * uScale / max(dist, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vFog;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5)) * 2.0;
          if (dist > 1.0) discard;
          float flake = mix(0.96, 0.32, smoothstep(0.0, 0.45, dist)) * (1.0 - smoothstep(0.45, 1.0, dist));
          gl_FragColor = vec4(0.92, 0.96, 1.0, flake * 0.82 * vFog);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false
    });

    this.scene.add(new THREE.Points(geo, mat));
  }

  buildAmbientBokeh() {
    const count = this.isMobile ? 34 : 72;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);

    const palette = [
      new THREE.Color(0xffe296),
      new THREE.Color(0xffbd59),
      new THREE.Color(0xfff0c6),
      new THREE.Color(0xffcb7a)
    ];

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.1 + Math.random() * 7.1;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.4 + Math.random() * 6.2;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 14 + Math.random() * 24;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.12 + Math.random() * 0.2;
      drifts[i] = 0.22 + Math.random() * 0.43;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aDrift", new THREE.BufferAttribute(drifts, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uPixelRatio: this.sharedUniforms.uPixelRatio
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        attribute float aDrift;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vPulse;

        void main() {
          vColor = aColor;
          vPulse = 0.45 + 0.55 * sin(uTime * (0.9 + aSpeed * 1.4) + aPhase);
          vec3 p = position;
          p.y = mod(position.y + uTime * aSpeed, 6.8) + 0.35;
          p.x += sin(uTime * 0.45 + aPhase) * aDrift;
          p.z += cos(uTime * 0.38 + aPhase * 1.3) * aDrift;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (0.9 + 0.2 * vPulse) * (6.8 / max(-mvPosition.z, 1.5));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vPulse;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float disc = smoothstep(0.5, 0.24, dist);
          float softCore = smoothstep(0.32, 0.0, dist);
          float alpha = mix(0.25, 0.68, vPulse) * (disc * 0.65 + softCore * 0.35);
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });

    this.scene.add(new THREE.Points(geo, mat));
  }

  setScrollProgress(progress) {
    this.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
    this.syncAnimationState();
  }

  spawnSparkleBurst(worldPos) {
    const count = 30;
    if (!this.burstTexture) {
      this.burstTexture = createSoftCircleTexture(
        "rgba(255, 245, 210, 1)",
        "rgba(230, 200, 138, 0.35)",
        32
      );
    }

    let burst = this.burstPool.pop();
    if (!burst) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const mat = new THREE.PointsMaterial({
        map: this.burstTexture,
        size: 0.15,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      burst = {
        points: new THREE.Points(geo, mat),
        geo,
        mat,
        velocities: new Float32Array(count * 3),
        elapsed: 0,
        duration: 0.85
      };
    }

    const posAttr = burst.geo.getAttribute("position");
    const positions = posAttr.array;
    const vels = burst.velocities;

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = worldPos.x;
      positions[i * 3 + 1] = worldPos.y;
      positions[i * 3 + 2] = worldPos.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.9 + Math.random() * 1.5;
      vels[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vels[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed + 0.4;
      vels[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }

    posAttr.needsUpdate = true;
    burst.elapsed = 0;
    burst.mat.opacity = 1;
    burst.points.visible = true;
    if (!burst.points.parent) {
      this.scene.add(burst.points);
    }

    this.bursts.push(burst);
    this.syncAnimationState();
  }

  respawnGift(giftId) {
    const gift = this.gifts[giftId];
    if (!gift) return;

    gift.ribbonColorIndex = (gift.ribbonColorIndex + 1 + Math.floor(Math.random() * 2)) % RIBBON_PALETTE.length;
    const nextColor = RIBBON_PALETTE[gift.ribbonColorIndex];
    gift.ribbonMat.color.setHex(nextColor);
    gift.ribbonMat.emissive.setHex(nextColor);

    gift.state = "spawning";
    gift.spawnElapsed = 0;
    gift.group.scale.setScalar(0.01);
    gift.group.visible = true;
    this.syncAnimationState();
  }

  updatePointerNDC(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  pickGiftAtPointer() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.giftMeshes, false);
    for (const hit of hits) {
      const gift = this.gifts[hit.object.userData.giftId];
      if (gift && gift.state === "idle" && gift.group.visible) {
        return gift;
      }
    }
    return null;
  }

  bindEvents() {
    const canvas = this.renderer.domElement;

    this.onWindowPointerMove = (e) => {
      if (!this.finePointer || !this.rafId) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      this.pointerOffset.set(nx * 0.45, -ny * 0.35);
    };
    window.addEventListener("pointermove", this.onWindowPointerMove, { passive: true });

    this.onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.isDragging = false;
    };

    this.onPointerMove = (e) => {
      if (this.pointerDownPos) {
        const dx = e.clientX - this.pointerDownPos.x;
        const dy = e.clientY - this.pointerDownPos.y;
        if (Math.hypot(dx, dy) > 8) {
          this.isDragging = true;
        }
      }

      if (!this.finePointer || !this.orbitEngaged) {
        this.hoveredGift = null;
        canvas.style.cursor = "default";
        return;
      }

      this.updatePointerNDC(e);
      const hitGift = this.pickGiftAtPointer();
      this.hoveredGift = hitGift;
      canvas.style.cursor = hitGift ? "pointer" : "grab";
    };

    this.onPointerUp = (e) => {
      const wasDrag = this.isDragging;
      const downPos = this.pointerDownPos;
      this.pointerDownPos = null;
      this.isDragging = false;

      if (wasDrag || !downPos || !this.orbitEngaged) return;
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) >= 8) return;

      this.updatePointerNDC(e);
      const hitGift = this.pickGiftAtPointer();
      if (!hitGift) return;

      hitGift.group.getWorldPosition(this._tmpVec);
      this.spawnSparkleBurst(this._tmpVec);

      hitGift.state = "hidden";
      hitGift.group.visible = false;
      if (this.hoveredGift === hitGift) {
        this.hoveredGift = null;
        canvas.style.cursor = "grab";
      }

      this.onGiftOpen(hitGift.id);
    };

    this.onPointerLeave = () => {
      this.hoveredGift = null;
      this.pointerDownPos = null;
      this.isDragging = false;
      canvas.style.cursor = this.orbitEngaged ? "grab" : "default";
    };

    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointerleave", this.onPointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mountEl);

    if (this.stageEl && typeof IntersectionObserver === "function") {
      this.stageObserver = new IntersectionObserver(
        (entries) => {
          this.isStageVisible = entries.some((entry) => entry.isIntersecting);
          this.syncAnimationState();
        },
        { threshold: 0.01, rootMargin: "120px 0px 0px 0px" }
      );
      this.stageObserver.observe(this.stageEl);
    }

    this.onVisibilityChange = () => {
      this.isPageHidden = document.hidden;
      this.syncAnimationState();
    };
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  updateCameraPreset() {
    if (!this.camera || !this.controls) return;
    const aspect = this.camera.aspect || 1;
    if (aspect < 0.78) {
      const t = THREE.MathUtils.clamp((0.78 - aspect) / 0.34, 0, 1);
      this.treeCamPos.set(
        0,
        THREE.MathUtils.lerp(2.55, 2.85, t),
        THREE.MathUtils.lerp(8.6, 12.0, t)
      );
      this.treeTarget.set(0, THREE.MathUtils.lerp(2.42, 2.56, t), 0);
      this.controls.maxDistance = 14.5;
    } else {
      this.treeCamPos.set(0, 2.95, 10.1);
      this.treeTarget.set(0, 2.68, 0);
      this.controls.maxDistance = 12.8;
    }
  }

  handleResize() {
    if (!this.mountEl || !this.renderer || !this.camera) return;
    const width = Math.max(this.mountEl.clientWidth, 280);
    const height = Math.max(this.mountEl.clientHeight, 360);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.updateCameraPreset();
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height);
    if (this.sharedUniforms) {
      this.sharedUniforms.uPixelRatio.value = this.pixelRatio;
      this.sharedUniforms.uScale.value = height * this.pixelRatio * 0.5;
    }
    if (!this.rafId && !this.isPageHidden) {
      this.renderFrame();
    }
  }

  updateCameraAndMode(delta) {
    const lerpRate = this.reducedMotion ? 1 : 1 - Math.exp(-5.5 * delta);
    this.smoothScroll += (this.scrollProgress - this.smoothScroll) * lerpRate;
    if (Math.abs(this.scrollProgress - this.smoothScroll) < 0.0005) {
      this.smoothScroll = this.scrollProgress;
    }
    this.smoothPointer.lerp(this.pointerOffset, lerpRate);

    if (this.smoothScroll >= 0.88 && (this.orbitEngaged || this.camera.position.distanceTo(this.treeCamPos) < 0.22)) {
      if (!this.orbitEngaged) {
        this.orbitEngaged = true;
        this.controls.target.copy(this.treeTarget);
        this.controls.enabled = true;
        this.controls.update();
        this.renderer.domElement.style.touchAction = "none";
        this.renderer.domElement.style.cursor = "grab";
      }

      this.controls.autoRotate = !this.reducedMotion && !this.hoveredGift;
      this.controls.update();
      return;
    }

    if (this.orbitEngaged && this.smoothScroll < 0.85) {
      this.orbitEngaged = false;
      this.controls.enabled = false;
      this.controls.autoRotate = false;
      this.hoveredGift = null;
      this.renderer.domElement.style.touchAction = "pan-y";
      this.renderer.domElement.style.cursor = "default";
    }

    if (!this.orbitEngaged) {
      const eased = easeInOutCubic(THREE.MathUtils.clamp(this.smoothScroll / 0.88, 0, 1));
      this.desiredCamPos.lerpVectors(this.skyCamPos, this.treeCamPos, eased);
      const skyWeight = 1 - eased;
      this.desiredCamPos.x += Math.sin(eased * Math.PI) * 1.15 + this.smoothPointer.x * skyWeight;
      this.desiredCamPos.y += this.smoothPointer.y * skyWeight;

      this.desiredTarget.lerpVectors(this.skyTarget, this.treeTarget, eased);
      this.camera.position.lerp(this.desiredCamPos, lerpRate * 1.4);
      this.controls.target.lerp(this.desiredTarget, lerpRate * 1.4);
      this.camera.lookAt(this.controls.target);
    } else {
      this.controls.update();
    }
  }

  updateShootingStar(delta, elapsed) {
    if (this.reducedMotion) return;
    if (this.starField) {
      this.starField.rotation.y = elapsed * 0.006;
    }

    const ss = this.shootingStar;
    if (!ss.active) {
      ss.timer -= delta;
      if (ss.timer <= 0) {
        ss.active = true;
        ss.elapsed = 0;
        ss.timer = 6 + Math.random() * 3.5;
        ss.start.set((Math.random() - 0.5) * 18, 12 + Math.random() * 9, -14 - Math.random() * 8);
        ss.dir.set(14 + Math.random() * 6, -4.5 - Math.random() * 2.5, 1.5);
      }
      return;
    }

    ss.elapsed += delta;
    const t = ss.elapsed / ss.duration;
    if (t >= 1) {
      ss.active = false;
      ss.mat.opacity = 0;
      return;
    }

    const headT = t;
    const tailT = Math.max(0, t - 0.18);
    const pos = ss.geo.getAttribute("position").array;
    pos[0] = ss.start.x + ss.dir.x * tailT;
    pos[1] = ss.start.y + ss.dir.y * tailT;
    pos[2] = ss.start.z + ss.dir.z * tailT;
    pos[3] = ss.start.x + ss.dir.x * headT;
    pos[4] = ss.start.y + ss.dir.y * headT;
    pos[5] = ss.start.z + ss.dir.z * headT;
    ss.geo.getAttribute("position").needsUpdate = true;
    ss.mat.opacity = Math.sin(t * Math.PI) * 0.9;
  }

  updateGifts(delta, elapsed) {
    for (const gift of this.gifts) {
      if (gift.state === "hidden") continue;

      if (gift.state === "spawning") {
        gift.spawnElapsed += delta;
        const progress = Math.min(gift.spawnElapsed / 0.65, 1);
        const s = Math.max(0.01, easeOutBack(progress));
        gift.group.scale.setScalar(s);
        if (progress >= 1) {
          gift.state = "idle";
          gift.group.scale.setScalar(1);
        }
      }

      const isHovered = this.hoveredGift === gift;
      const targetBoxEmissive = isHovered ? 0.48 : 0.12;
      const targetRibbonEmissive = isHovered ? 0.58 : 0.2;

      gift.boxMat.emissiveIntensity += (targetBoxEmissive - gift.boxMat.emissiveIntensity) * 0.15;
      gift.ribbonMat.emissiveIntensity += (targetRibbonEmissive - gift.ribbonMat.emissiveIntensity) * 0.15;

      if (isHovered && !this.reducedMotion) {
        gift.group.rotation.z = gift.baseRotZ + Math.sin(elapsed * 14) * 0.09;
        gift.group.position.y = gift.baseY + Math.abs(Math.sin(elapsed * 8)) * 0.045;
      } else {
        const idleSway = this.reducedMotion ? 0 : Math.sin(elapsed * 1.2 + gift.id) * 0.024;
        gift.group.rotation.z += (gift.baseRotZ + idleSway - gift.group.rotation.z) * 0.12;
        const idleBob = this.reducedMotion ? 0 : Math.sin(elapsed * 1.4 + gift.id) * 0.012;
        gift.group.position.y = gift.baseY + idleBob;
      }
    }
  }

  updateBursts(delta) {
    for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
      const burst = this.bursts[i];
      burst.elapsed += delta;
      const t = burst.elapsed / burst.duration;

      if (t >= 1) {
        burst.points.visible = false;
        this.bursts.splice(i, 1);
        this.burstPool.push(burst);
        continue;
      }

      const posAttr = burst.geo.getAttribute("position");
      const arr = posAttr.array;
      const vels = burst.velocities;
      for (let p = 0; p < vels.length; p += 3) {
        arr[p] += vels[p] * delta;
        arr[p + 1] += vels[p + 1] * delta;
        arr[p + 2] += vels[p + 2] * delta;
        vels[p + 1] -= 1.6 * delta;
      }
      posAttr.needsUpdate = true;
      burst.mat.opacity = 1 - t;
    }
  }

  shouldAnimate() {
    if (this.isPageHidden) return false;
    return (
      this.isStageVisible ||
      this.scrollProgress > 0.005 ||
      this.smoothScroll > 0.005 ||
      this.bursts.length > 0
    );
  }

  renderFrame() {
    this.renderer.render(this.scene, this.camera);
  }

  syncAnimationState() {
    if (this.shouldAnimate()) {
      if (!this.rafId) {
        this.clock.getDelta();
        this.start();
      }
      return;
    }
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (!this.isPageHidden && this.renderer && this.scene && this.camera) {
      this.renderFrame();
    }
  }

  start() {
    const loop = () => {
      if (!this.shouldAnimate()) {
        this.rafId = null;
        if (!this.isPageHidden) {
          this.renderFrame();
        }
        return;
      }

      this.rafId = window.requestAnimationFrame(loop);

      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateCameraAndMode(delta);
      this.updateShootingStar(delta, elapsed);

      if (!this.reducedMotion) {
        this.starMesh.rotation.y = elapsed * 0.45;
        const pulse = 1 + Math.sin(elapsed * 2.4) * 0.1;
        this.starHalo.scale.set(1.55 * pulse, 1.55 * pulse, 1);
        this.starLight.intensity = 2.0 + Math.sin(elapsed * 2.4) * 0.35;
        this.sharedUniforms.uTime.value = elapsed;

        for (const s of this.snowmen) {
          s.group.rotation.z = Math.sin(elapsed * 1.15 + s.phase) * 0.025;
        }
      }

      this.updateGifts(delta, elapsed);
      this.updateBursts(delta);
      this.renderFrame();
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  dispose() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.stageObserver?.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    window.removeEventListener("pointermove", this.onWindowPointerMove);

    const canvas = this.renderer?.domElement;
    if (canvas) {
      canvas.removeEventListener("pointerdown", this.onPointerDown);
      canvas.removeEventListener("pointermove", this.onPointerMove);
      canvas.removeEventListener("pointerup", this.onPointerUp);
      canvas.removeEventListener("pointerleave", this.onPointerLeave);
    }

    const disposedGeos = new Set();
    const disposedMats = new Set();
    const disposedMaps = new Set();

    const disposeMat = (mat) => {
      if (!mat || disposedMats.has(mat)) return;
      disposedMats.add(mat);
      for (const key of ["map", "alphaMap", "bumpMap"]) {
        if (mat[key] && !disposedMaps.has(mat[key])) {
          disposedMaps.add(mat[key]);
          mat[key].dispose();
        }
      }
      mat.dispose();
    };

    this.scene?.traverse((obj) => {
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach(disposeMat);
      } else if (obj.material) {
        disposeMat(obj.material);
      }
    });

    for (const burst of this.burstPool) {
      burst.geo.dispose();
      burst.mat.dispose();
    }
    this.burstPool.length = 0;
    this.burstTexture?.dispose();
    this.ribbonTex?.dispose();
    this.envRT?.dispose();
    this.controls?.dispose();
    this.renderer?.dispose();
  }
}
