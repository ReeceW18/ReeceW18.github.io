// =============================================
// CONFIG & STATE
// =============================================

let level = '1';
let useTexture = true;
let currentModelName = 'spot';
let currentTextureName = null; // null = use model's default texture from MODELS
let threshold = 1.0;
let modelIndex = 0;

const AUDIO_URL = 'assets/music.wav';
const AUDIO_CYCLES = 2;

const BARY_MODE = Object.freeze({
  NONE: 0,
  VERTS: 1,
  EDGES: 2,
  CENTER: 3,
});

const LIGHT_TYPE = Object.freeze({
  DIRECTIONAL: 0,
  POINT: 1,
});

function circlePosition(degrees, radius = 2.0, height = 1.5) {
  const rad = (degrees * Math.PI) / 180;
  return [
    radius * Math.sin(rad),
    height,
    radius * Math.cos(rad),
  ];
}

const LIGHT_DEFAULTS = {
  '1': [
    { color: [1.2, 1.2, 1.2], vector: [-2.2, 1.2, 1.35], type: LIGHT_TYPE.POINT },
    { color: [0.5, 0.5, 0.5], vector: [0.5, 0, 1.5],     type: LIGHT_TYPE.POINT },
    { color: [5.0, 5.0, 5.0], vector: [0.8, 0.8, -0.2],  type: LIGHT_TYPE.POINT },
  ],
  '2': [
    { color: [5.0, 0.0, 0.0], vector: circlePosition(0),   type: LIGHT_TYPE.POINT },
    { color: [0.0, 5.0, 0.0], vector: circlePosition(120), type: LIGHT_TYPE.POINT },
    { color: [0.0, 0.0, 5.0], vector: circlePosition(240), type: LIGHT_TYPE.POINT },
  ],
};

const LEVEL_DEFAULTS = {
  '1': {
    ambient: [0.1, 0.1, 0.1],
    baseColor: [1.0, 0.0, 1.0],
    specularColor: [1.0, 1.0, 1.0],
    alpha: 60,
    mode: BARY_MODE.NONE,
    preset: 'default',
  },
  '2': {
    ambient: [0.0, 0.0, 0.0],
    baseColor: [1.0, 0.0, 1.0],
    specularColor: [1.0, 1.0, 1.0],
    alpha: 60,
    mode: BARY_MODE.CENTER,
    preset: 'custom',
  },
};

const MATERIAL_PRESETS = {
  default: {
    label: 'Default',
    useTexture: true,
    textureName: null,
    ambient: [0.1, 0.1, 0.1],
    baseColor: [1.0, 0.0, 1.0],
    specularColor: [1.0, 1.0, 1.0],
    alpha: 60,
  },
  diffuse: {
    label: 'Diffuse (matte)',
    useTexture: true,
    textureName: null,
    ambient: [0.1, 0.1, 0.1],
    specularColor: [0.0, 0.0, 0.0],
    alpha: 60,
  },
  shiny: {
    label: 'Shiny',
    useTexture: true,
    textureName: null,
    ambient: [0.1, 0.1, 0.1],
    specularColor: [1.0, 1.0, 1.0],
    alpha: 200,
  },
  metalGold: {
    label: 'Metal (gold)',
    useTexture: false,
    ambient: [0.1, 0.1, 0.1],
    baseColor: [0.0, 0.0, 0.0],
    specularColor: [1.0, 0.84, 0.25],
    alpha: 5,
  },
  metalGrey: {
    label: 'Metal (grey)',
    useTexture: false,
    ambient: [0.1, 0.1, 0.1],
    baseColor: [0.0, 0.0, 0.0],
    specularColor: [0.75, 0.75, 0.78],
    alpha: 5,
  },
};

const LIGHTS = LIGHT_DEFAULTS[level].map((light) => ({
  color: [...light.color],
  vector: [...light.vector],
  type: light.type,
}));

// Material & shading state
let ambient = [...LEVEL_DEFAULTS[level].ambient];
let baseColor = [...LEVEL_DEFAULTS[level].baseColor]; // sent as uFallbackColor when texture is disabled
let specularColor = [...LEVEL_DEFAULTS[level].specularColor];
let alpha = LEVEL_DEFAULTS[level].alpha;
let mode = LEVEL_DEFAULTS[level].mode;
let currentMaterialPreset = LEVEL_DEFAULTS[level].preset;

const MODELS = {
  spot:      { obj: 'assets/models/spot.obj',      texture: 'assets/models/spot_texture.png' },
  teapot:    { obj: 'assets/models/teapot.obj',    texture: 'assets/models/bricks.png' },
  suzanne:   { obj: 'assets/models/suzanne.obj',   texture: 'assets/models/uv-grid.png' },
  cube:      { obj: 'assets/models/cube.obj',      texture: 'assets/models/uv-grid.png' },
  icosphere: { obj: 'assets/models/icosphere.obj', texture: 'assets/models/uv-grid.png' },
};

const TEXTURES = {
  bricks: 'assets/models/bricks.png',
  spot:   'assets/models/spot_texture.png',
  uvGrid: 'assets/models/uv-grid.png',
};

const TEXTURE_OPTIONS = [
  { value: 'none',    label: 'None (solid color)' },
  { value: 'default', label: 'Use model default' },
  ...Object.keys(TEXTURES).map((name) => ({ value: name, label: name })),
];

// Must match layout(location = N) in vertex.glsl
const ATTRIB = {
  position: 0,
  normal: 1,
  texCoord: 2,
};

const CAMERA = {
  pos: [-3, 2, 4],
  lookAt: [0, 0, 0],
  up: [0, 1, 0],
  roll: 0,               // radians around the view axis
  orbitSpeed: 1.8,       // radians/sec for WASD / Arrow keys
  keyZoomSpeed: 1.5,     // exponential zoom rate/sec for Q / E
  shiftMultiplier: 2.5,  // speed multiplier while holding Shift
  dragSensitivity: 0.01, // radians/pixel for mouse drag
  zoomSpeed: 0.001,
  minDistance: 1.2,
  maxDistance: 20,
};

const PERSPECTIVE = {
  fov: Math.PI / 4,
  aspect: null, // null = canvas.width / canvas.height; set a number to override
  near: 0.05,
  far: 100,
};

const MODEL_TRANSFORM = {
  translation: [0, 0, 0],
  rotation: [0, Math.PI, 0], // [rx, ry, rz] in radians
  scale: [1, 1, 1],
};

const BACKGROUND_COLOR = [0.02, 0.02, 0.06, 1];

// =============================================
// WEBGL SETUP
// =============================================

const canvas = document.getElementById('canvas');
const gl = canvas.getContext('webgl2');

if (!gl) {
  canvas.style.display = 'none';
  const controls = document.querySelector('.controls');
  if (controls) controls.style.display = 'none';
  const sidebarToggle = document.getElementById('sidebar-toggle');
  if (sidebarToggle) sidebarToggle.style.display = 'none';

  const fallback = document.getElementById('no-webgl');
  if (fallback) fallback.style.display = 'block';

  console.warn('WebGL 2 is not supported or was disabled on this device.');
  throw new Error('WebGL 2 not supported');
}

gl.enable(gl.DEPTH_TEST);

function compileShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

function createProgram(vertexShaderSource, fragmentShaderSource) {
  const vertexShader = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
  const prog = gl.createProgram();
  gl.attachShader(prog, vertexShader);
  gl.attachShader(prog, fragmentShader);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  return prog;
}

function getUniforms(prog, names) {
  const locations = {};
  for (const name of names) {
    locations[name] = gl.getUniformLocation(prog, name);
  }
  return locations;
}

let program = null;
let uniforms = {};

// =============================================
// MODELS, TEXTURES & UV PREVIEW
// =============================================

let currentModel = null;
let currentTexture = null;
let currentTextureImage = null;
let latestLoadId = 0;
let latestTextureLoadId = 0;

const modelCache = new Map();   // objUrl -> Promise<model>
const textureCache = new Map(); // imageUrl -> Promise<{ texture, image }>

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load image "${url}".`));
    image.src = url;
  });
}

function createAttributeBuffer(location, data, componentsPerVertex) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, componentsPerVertex, gl.FLOAT, false, 0, 0);
  return buffer;
}

// Expand indexed triangles so gl_VertexID % 3 gives unique barycentric corners per triangle.
function unrollMesh(mesh) {
  const count = mesh.indices.length;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const idx = mesh.indices[i];
    positions.set(mesh.positions.subarray(idx * 3, idx * 3 + 3), i * 3);
    normals.set(mesh.normals.subarray(idx * 3, idx * 3 + 3), i * 3);
    uvs.set(mesh.uvs.subarray(idx * 2, idx * 2 + 2), i * 2);
  }

  return { positions, normals, uvs, vertexCount: count };
}

function createTexture(image) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  return texture;
}

function uploadModel(mesh) {
  const unrolled = unrollMesh(mesh);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffers = [
    createAttributeBuffer(ATTRIB.position, unrolled.positions, 3),
    createAttributeBuffer(ATTRIB.normal, unrolled.normals, 3),
    createAttributeBuffer(ATTRIB.texCoord, unrolled.uvs, 2),
  ];
  gl.bindVertexArray(null);

  return {
    vao,
    buffers,
    vertexCount: unrolled.vertexCount,
    hasUVs: mesh.hasUVs,
    uvs: mesh.uvs,
    indices: mesh.indices,
  };
}

function getUVWireframeOverlay(model, w, h) {
  if (!model.uvOverlayCache) {
    model.uvOverlayCache = new Map();
  }
  const key = `${w}x${h}`;
  let overlay = model.uvOverlayCache.get(key);
  if (!overlay) {
    overlay = document.createElement('canvas');
    overlay.width = w;
    overlay.height = h;
    const octx = overlay.getContext('2d');
    const { uvs, indices } = model;

    octx.beginPath();
    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i] * 2;
      const i1 = indices[i + 1] * 2;
      const i2 = indices[i + 2] * 2;
      octx.moveTo(uvs[i0] * w, uvs[i0 + 1] * h);
      octx.lineTo(uvs[i1] * w, uvs[i1 + 1] * h);
      octx.lineTo(uvs[i2] * w, uvs[i2 + 1] * h);
      octx.closePath();
    }
    octx.strokeStyle = 'rgba(248, 169, 50, 0.7)';
    octx.lineWidth = 1;
    octx.stroke();

    model.uvOverlayCache.set(key, overlay);
  }
  return overlay;
}

function updateTexturePreview() {
  const previewWrap = document.getElementById('texture-preview-wrap');
  const previewCanvas = document.getElementById('texture-preview');
  const solidWrap = document.getElementById('solid-color-wrap');

  if (solidWrap) {
    solidWrap.style.display = useTexture ? 'none' : 'block';
  }
  if (!previewWrap || !previewCanvas) return;

  previewWrap.style.display = useTexture ? 'block' : 'none';
  if (!useTexture || !currentTextureImage) return;

  const w = 512;
  const aspect = currentTextureImage.naturalHeight / (currentTextureImage.naturalWidth || 1);
  const h = Math.max(1, Math.round(w * aspect));
  if (previewCanvas.width !== w) previewCanvas.width = w;
  if (previewCanvas.height !== h) previewCanvas.height = h;

  const ctx = previewCanvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(currentTextureImage, 0, 0, w, h);

  if (currentModel && currentModel.hasUVs) {
    ctx.drawImage(getUVWireframeOverlay(currentModel, w, h), 0, 0);
  }
}

function getOrLoadTexture(url) {
  let promise = textureCache.get(url);
  if (!promise) {
    promise = loadImage(url)
      .then((image) => ({
        texture: createTexture(image),
        image,
      }))
      .catch((err) => {
        textureCache.delete(url);
        throw err;
      });
    textureCache.set(url, promise);
  }
  return promise;
}

function getOrLoadModel(objUrl) {
  let promise = modelCache.get(objUrl);
  if (!promise) {
    promise = Promise.all([
      import('./obj-loader.js'),
      fetch(objUrl).then((r) => {
        if (!r.ok) throw new Error(`Could not load "${objUrl}".`);
        return r.text();
      }),
    ])
      .then(([{ parseOBJ }, objText]) => uploadModel(parseOBJ(objText)))
      .catch((err) => {
        modelCache.delete(objUrl);
        throw err;
      });
    modelCache.set(objUrl, promise);
  }
  return promise;
}

async function loadTexture(name = null) {
  const url = name ? TEXTURES[name] : MODELS[currentModelName]?.texture;
  if (!url) throw new Error(`No texture found for "${name ?? currentModelName}".`);

  const loadId = ++latestTextureLoadId;
  const { texture, image } = await getOrLoadTexture(url);
  if (loadId !== latestTextureLoadId) return;

  currentTextureName = name;
  currentTexture = texture;
  currentTextureImage = image;
  updateTexturePreview();
  syncModelAndTextureUI();
}

async function loadModel(name) {
  const files = MODELS[name];
  if (!files) throw new Error(`No model named "${name}" in MODELS.`);

  const modelSelect = document.getElementById('model-select');
  if (modelSelect) modelSelect.value = name;

  const loadId = ++latestLoadId;
  const newModel = await getOrLoadModel(files.obj);
  if (loadId !== latestLoadId) return;

  currentModel = newModel;
  currentModelName = name;
  MODEL_TRANSFORM.rotation[1] = name === 'spot' ? Math.PI : 0;

  syncModelAndTextureUI();

  if (currentTextureName === null || !currentTexture) {
    await loadTexture(currentTextureName);
  } else {
    updateTexturePreview();
  }
}

function selectTextureOption(val) {
  const textureSelect = document.getElementById('texture-select');
  if (textureSelect) textureSelect.value = val;

  if (val === 'none') {
    latestTextureLoadId++;
    useTexture = false;
    updateTexturePreview();
  } else if (val === 'default') {
    useTexture = true;
    loadTexture(null);
  } else {
    useTexture = true;
    loadTexture(val);
  }
  syncMaterialPresetUI('custom');
}

function cycleModel() {
  const modelKeys = Object.keys(MODELS);
  const modelSelect = document.getElementById('model-select');
  const currentName = modelSelect ? modelSelect.value : currentModelName;
  const idx = Math.max(0, modelKeys.indexOf(currentName));
  modelIndex = (idx + 1) % modelKeys.length;
  loadModel(modelKeys[modelIndex]);
}

function cycleTextureOption() {
  const textureSelect = document.getElementById('texture-select');
  const currentVal = textureSelect
    ? textureSelect.value
    : (!useTexture ? 'none' : (currentTextureName ?? 'default'));
  const idx = Math.max(0, TEXTURE_OPTIONS.findIndex((opt) => opt.value === currentVal));
  const nextVal = TEXTURE_OPTIONS[(idx + 1) % TEXTURE_OPTIONS.length].value;
  selectTextureOption(nextVal);
}

function resetSceneToSpot() {
  modelIndex = 0;
  useTexture = true;
  MODEL_TRANSFORM.scale = [1, 1, 1];
  MODEL_TRANSFORM.rotation[1] = Math.PI;

  if (currentModelName !== 'spot' || !currentModel) {
    currentTextureName = null;
    syncModelAndTextureUI();
    loadModel('spot');
  } else {
    latestLoadId++;
    if (currentTextureName !== null || !currentTexture) {
      currentTextureName = null;
      syncModelAndTextureUI();
      loadTexture(null);
    } else {
      latestTextureLoadId++;
      updateTexturePreview();
      syncModelAndTextureUI();
    }
  }
}

// =============================================
// AUDIO (WEB AUDIO API)
// =============================================

let audioCtx = null;
let audioBufferPromise = null;
let audioSource = null;
let audioStartTime = 0;
let audioCycleDuration = 2.0;
let latestAudioPlayId = 0;

function loadAudio() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  if (!audioBufferPromise) {
    audioBufferPromise = fetch(AUDIO_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load "${AUDIO_URL}".`);
        return r.arrayBuffer();
      })
      .then((bytes) => audioCtx.decodeAudioData(bytes))
      .then((buffer) => {
        audioCycleDuration = buffer.duration / AUDIO_CYCLES;
        return buffer;
      })
      .catch((err) => {
        audioBufferPromise = null;
        throw err;
      });
  }
  return audioBufferPromise;
}

async function startMusic() {
  const playId = ++latestAudioPlayId;
  const buffer = await loadAudio();
  if (playId !== latestAudioPlayId || level !== '2') return;

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  if (playId !== latestAudioPlayId || level !== '2') return;

  stopMusic(false);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  // Play cycle 1 (0 -> loopStart) once, then loop cycle 2 (loopStart -> loopEnd) seamlessly with its reverb tail.
  source.loopStart = audioCycleDuration;
  source.loopEnd = buffer.duration;
  source.connect(audioCtx.destination);

  audioStartTime = audioCtx.currentTime + 0.02;
  source.start(audioStartTime, 0);
  audioSource = source;
}

function stopMusic(cancelPending = true) {
  if (cancelPending) latestAudioPlayId++;
  if (audioSource) {
    audioSource.stop();
    audioSource.disconnect();
    audioSource = null;
  }
  lastCycle = lastKick = lastClap = lastHat = -1;
}

function getMusicState() {
  if (!audioCtx || !audioSource) {
    return { playing: false, elapsed: 0, cycleIndex: 0, cycleProgress: 0 };
  }
  const elapsed = Math.max(0, audioCtx.currentTime - audioStartTime);
  const cycleIndex = Math.floor(elapsed / audioCycleDuration);
  const cycleProgress = (elapsed % audioCycleDuration) / audioCycleDuration;
  return { playing: true, elapsed, cycleIndex, cycleProgress };
}

// =============================================
// MATRIX & VECTOR MATH
// =============================================

const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a) => {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

function translation(x, y, z) {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    x, y, z, 1,
  ];
}

function scaling(sx, sy, sz) {
  return [
    sx, 0,  0,  0,
    0,  sy, 0,  0,
    0,  0,  sz, 0,
    0,  0,  0,  1,
  ];
}

function rotationX(theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    1,  0, 0, 0,
    0,  c, s, 0,
    0, -s, c, 0,
    0,  0, 0, 1,
  ];
}

function rotationY(theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    c, 0, -s, 0,
    0, 1,  0, 0,
    s, 0,  c, 0,
    0, 0,  0, 1,
  ];
}

function rotationZ(theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
     c, s, 0, 0,
    -s, c, 0, 0,
     0, 0, 1, 0,
     0, 0, 0, 1,
  ];
}

// Multiply matrices right-to-left: multiply(a, b) applies b first, then a.
function multiply(...matrices) {
  return matrices.reduce((a, b) => {
    const result = new Array(16).fill(0);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        for (let k = 0; k < 4; k++) {
          result[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
        }
      }
    }
    return result;
  });
}

// Combine translation, rotation, and scale into a model matrix (T * Rz * Ry * Rx * S).
function modelMatrix(
  [tx, ty, tz] = [0, 0, 0],
  [rx, ry, rz] = [0, 0, 0],
  [sx, sy, sz] = [1, 1, 1],
) {
  return multiply(
    translation(tx, ty, tz),
    rotationZ(rz),
    rotationY(ry),
    rotationX(rx),
    scaling(sx, sy, sz),
  );
}

// Inverse transpose of upper-left 3x3 of a 4x4 matrix (for world-space normals).
function normalMatrixFromMat4(m) {
  const c0 = m.slice(0, 3);
  const c1 = m.slice(4, 7);
  const c2 = m.slice(8, 11);
  const n0 = cross(c1, c2);
  const det = dot(c0, n0);
  if (!det) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  return [...n0, ...cross(c2, c0), ...cross(c0, c1)].map((v) => v / det);
}

function perspective(fieldOfView, aspect, near, far) {
  const f = 1 / Math.tan(fieldOfView / 2);
  return [
    f / aspect, 0, 0,                               0,
    0,          f, 0,                               0,
    0,          0, (far + near) / (near - far),    -1,
    0,          0, (2 * far * near) / (near - far), 0,
  ];
}

// Rodrigues' rotation formula: rotate v around axis by angle radians.
function rotateVectorAroundAxis(v, axis, angle) {
  if (!angle) return v;
  const k = normalize(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const kCrossV = cross(k, v);
  const kDotV = dot(k, v);

  return [
    v[0] * c + kCrossV[0] * s + k[0] * kDotV * (1 - c),
    v[1] * c + kCrossV[1] * s + k[1] * kDotV * (1 - c),
    v[2] * c + kCrossV[2] * s + k[2] * kDotV * (1 - c),
  ];
}

function lookAt(eye, target, up, roll = 0) {
  const zAxis = normalize(subtract(eye, target));
  const rolledUp = rotateVectorAroundAxis(up, zAxis, roll);
  const xAxis = normalize(cross(rolledUp, zAxis));
  const yAxis = cross(zAxis, xAxis);

  return [
    xAxis[0], yAxis[0], zAxis[0], 0,
    xAxis[1], yAxis[1], zAxis[1], 0,
    xAxis[2], yAxis[2], zAxis[2], 0,
    -dot(xAxis, eye), -dot(yAxis, eye), -dot(zAxis, eye), 1,
  ];
}

// =============================================
// ORBIT CAMERA
// =============================================

const MAX_ELEVATION = Math.PI / 2 - 0.01;

const camera = {
  lookAt: [...CAMERA.lookAt],
  up: [...CAMERA.up],
  roll: CAMERA.roll,
  azimuth: 0,
  elevation: 0,
  distance: 1,
};

function resetCamera() {
  const offset = subtract(CAMERA.pos, CAMERA.lookAt);
  const distance = Math.hypot(offset[0], offset[1], offset[2]) || 1;
  camera.lookAt = [...CAMERA.lookAt];
  camera.up = [...CAMERA.up];
  camera.roll = CAMERA.roll;
  camera.distance = distance;
  camera.azimuth = Math.atan2(offset[0], offset[2]);
  camera.elevation = Math.max(-MAX_ELEVATION, Math.min(MAX_ELEVATION, Math.asin(offset[1] / distance)));
}

function getCameraPosition() {
  const c = Math.cos(camera.elevation);
  return [
    camera.lookAt[0] + camera.distance * c * Math.sin(camera.azimuth),
    camera.lookAt[1] + camera.distance * Math.sin(camera.elevation),
    camera.lookAt[2] + camera.distance * c * Math.cos(camera.azimuth),
  ];
}

function zoomCamera(factor) {
  camera.distance = Math.max(
    CAMERA.minDistance,
    Math.min(CAMERA.maxDistance, camera.distance * factor),
  );
}

function updateCamera(dt) {
  if (level === '2') {
    camera.azimuth += (Math.PI / audioCycleDuration) * dt * 2;
    return;
  }

  const multiplier = keys['shift'] ? CAMERA.shiftMultiplier : 1;
  const step = CAMERA.orbitSpeed * multiplier * dt;
  let dAzimuth = 0;
  let dElevation = 0;
  let dZoom = 0;

  if (keys['a'] || keys['arrowleft'])  dAzimuth -= 1;
  if (keys['d'] || keys['arrowright']) dAzimuth += 1;
  if (keys['w'] || keys['arrowup'])    dElevation += 1;
  if (keys['s'] || keys['arrowdown'])  dElevation -= 1;
  if (keys['q'])                       dZoom += 1;
  if (keys['e'])                       dZoom -= 1;

  if (dAzimuth || dElevation) {
    camera.azimuth += dAzimuth * step;
    camera.elevation = Math.max(
      -MAX_ELEVATION,
      Math.min(MAX_ELEVATION, camera.elevation + dElevation * step),
    );
  }
  if (dZoom) {
    zoomCamera(Math.exp(dZoom * CAMERA.keyZoomSpeed * multiplier * dt));
  }
}

resetCamera();

// =============================================
// RENDERING & ANIMATION LOOP
// =============================================

const LIGHT_UNIFORM_GROUPS = [
  ['uLightOneColor',   'uLightOneVector',   'uLightOneType'],
  ['uLightTwoColor',   'uLightTwoVector',   'uLightTwoType'],
  ['uLightThreeColor', 'uLightThreeVector', 'uLightThreeType'],
];

function draw() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...BACKGROUND_COLOR);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (!program || !currentModel) return;

  const cameraPos = getCameraPosition();
  const aspect = PERSPECTIVE.aspect ?? (canvas.width / canvas.height);
  const projection = perspective(PERSPECTIVE.fov, aspect, PERSPECTIVE.near, PERSPECTIVE.far);
  const view = lookAt(cameraPos, camera.lookAt, camera.up, camera.roll);
  const model = modelMatrix(
    MODEL_TRANSFORM.translation,
    MODEL_TRANSFORM.rotation,
    MODEL_TRANSFORM.scale,
  );
  const normalMatrix = normalMatrixFromMat4(model);

  gl.useProgram(program);
  gl.bindVertexArray(currentModel.vao);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, currentTexture);
  gl.uniform1i(uniforms.uTexture, 0);
  gl.uniform1i(uniforms.uUseTexture, (useTexture && currentModel.hasUVs && currentTexture) ? 1 : 0);
  gl.uniform3fv(uniforms.uFallbackColor, baseColor);

  gl.uniform3fv(uniforms.cameraPos, cameraPos);
  gl.uniformMatrix4fv(uniforms.uModel, false, model);
  gl.uniformMatrix4fv(uniforms.uView, false, view);
  gl.uniformMatrix4fv(uniforms.uProjection, false, projection);
  gl.uniformMatrix3fv(uniforms.uNormalMatrix, false, normalMatrix);

  gl.uniform3fv(uniforms.uAmbient, ambient);
  gl.uniform3fv(uniforms.uSpecularColor, specularColor);
  gl.uniform1f(uniforms.uAlpha, alpha);
  gl.uniform1f(uniforms.uThreshold, threshold);
  gl.uniform1i(uniforms.uMode, mode);

  LIGHTS.forEach((light, i) => {
    const names = LIGHT_UNIFORM_GROUPS[i];
    if (!names) return;
    gl.uniform3fv(uniforms[names[0]], light.color);
    gl.uniform3fv(uniforms[names[1]], light.vector);
    gl.uniform1i(uniforms[names[2]], light.type);
  });

  gl.drawArrays(gl.TRIANGLES, 0, currentModel.vertexCount);
  gl.bindVertexArray(null);
}

let lastTime = 0;
let lastCycle = -1;
let lastKick = -1;
let lastClap = -1;
let lastHat = -1;

function computeTrianglePulse(currentTime) {
  const pulseStart = 0.3;
  const pulsePeak = 0.5;
  const t = currentTime % 1;
  const raw = t < pulsePeak
    ? (t - pulseStart) / (pulsePeak - pulseStart)
    : -(t - pulseStart) / (pulsePeak - pulseStart) + 2;
  return Math.max(0.0, Math.min(1.0, raw));
}

function loop(currentTime) {
  currentTime *= 0.001;
  const dt = lastTime ? Math.min(currentTime - lastTime, 0.1) : 0;
  lastTime = currentTime;

  threshold = computeTrianglePulse(currentTime);

  const { playing, elapsed, cycleIndex, cycleProgress } = getMusicState();
  if (level === '2' && playing) {
    // Beat envelopes (kick/hat kept as placeholders if wired to continuous effects later)
    const kickPhase = (cycleProgress * 4) % 1;
    const kick = Math.exp(-6 * kickPhase); // eslint-disable-line no-unused-vars

    const clapPhase = ((cycleProgress + 0.75) * 2) % 1;
    const clap = elapsed >= audioCycleDuration * 0.25 ? Math.exp(-8 * clapPhase) : 0;

    const hatPhase = (cycleProgress * 8) % 1;
    const hat = Math.exp(-14 * hatPhase); // eslint-disable-line no-unused-vars

    // Drive barycentric pulse and scale from the clap envelope (beats 2 & 4).
    threshold = clap;
    MODEL_TRANSFORM.scale = Array(3).fill(1 + 0.5 * threshold);

    const kickIndex = Math.floor(elapsed / (audioCycleDuration / 4));
    const hatIndex = Math.floor(elapsed / (audioCycleDuration / 8));
    const clapIndex = Math.floor((elapsed - audioCycleDuration * 0.25) / (audioCycleDuration / 2));

    const textureKeys = Object.keys(TEXTURES);
    const modelKeys = Object.keys(MODELS);

    if (cycleIndex !== lastCycle) {
      lastCycle = cycleIndex;
      // Keep Spot on Measure 1 (cycleIndex === 0), then switch models every measure.
      if (cycleIndex > 0) {
        modelIndex = cycleIndex % modelKeys.length;
        loadModel(modelKeys[modelIndex]);
      }
    }

    if (kickIndex !== lastKick) {
      lastKick = kickIndex;
      // Fires once per kick (beats 1, 2, 3, 4)
      const firstColor = LIGHTS[0].color;
      LIGHTS[0].color = LIGHTS[1].color;
      LIGHTS[1].color = LIGHTS[2].color;
      LIGHTS[2].color = firstColor;
      lightControlSyncers.forEach((sync) => sync());
    }

    if (clapIndex >= 0 && clapIndex !== lastClap) {
      lastClap = clapIndex;
      // Fires once per clap (beats 2 & 4) — intentionally left blank for future additions.
    }

    if (hatIndex !== lastHat) {
      lastHat = hatIndex;
      // Fires once per 8th-note hi-hat
      const baseAngle = (360 / 8) * (hatIndex % 8);
      LIGHTS[0].vector = circlePosition(baseAngle);
      LIGHTS[1].vector = circlePosition(baseAngle + 120);
      LIGHTS[2].vector = circlePosition(baseAngle + 240);
      lightControlSyncers.forEach((sync) => sync());

      loadTexture(textureKeys[hatIndex % textureKeys.length]);
    }
  }

  updateCamera(dt);
  draw();

  requestAnimationFrame(loop);
}

// =============================================
// LEVELS & INPUT CONTROLS
// =============================================

const keys = {};
const materialControlSyncers = [];
const lightControlSyncers = [];
let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;

function applyLevelDefaults(lvl) {
  const matDefaults = LEVEL_DEFAULTS[lvl];
  if (matDefaults) {
    ambient = [...matDefaults.ambient];
    baseColor = [...matDefaults.baseColor];
    specularColor = [...matDefaults.specularColor];
    alpha = matDefaults.alpha;
    mode = matDefaults.mode;
    syncModeUI();
    syncMaterialPresetUI(matDefaults.preset);
    materialControlSyncers.forEach((sync) => sync());
  }

  const lightDefaults = LIGHT_DEFAULTS[lvl];
  if (lightDefaults) {
    lightDefaults.forEach((d, i) => {
      if (!LIGHTS[i]) return;
      LIGHTS[i].color = [...d.color];
      LIGHTS[i].vector = [...d.vector];
      LIGHTS[i].type = d.type;
    });
    lightControlSyncers.forEach((sync) => sync());
  }

  resetCamera();
}

function resetLevel() {
  stopMusic();
  isDragging = false;
  applyLevelDefaults(level);
  resetSceneToSpot();
  setSidebarEditable(level !== '2');

  if (level === '2') {
    startMusic();
  }
}

function setLevel(newLevel) {
  if (level === newLevel) return;
  level = newLevel;
  document.querySelectorAll('.controls button[data-level]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.level === level);
  });

  resetLevel();
}

const controls = document.querySelector('.controls');
if (controls) {
  controls.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn || !btn.dataset.level) return;
    setLevel(btn.dataset.level);
  });
}

// Mouse orbit & zoom
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  isDragging = true;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  const sensitivity = CAMERA.dragSensitivity * (e.shiftKey ? CAMERA.shiftMultiplier : 1);
  camera.azimuth -= dx * sensitivity;
  camera.elevation = Math.max(
    -MAX_ELEVATION,
    Math.min(MAX_ELEVATION, camera.elevation + dy * sensitivity),
  );
});

const endDrag = () => { isDragging = false; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomCamera(Math.exp(e.deltaY * CAMERA.zoomSpeed));
}, { passive: false });

// Keyboard level toggles, resets, and camera controls
window.addEventListener('keydown', (e) => {
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement ||
    e.target instanceof HTMLTextAreaElement
  ) {
    return;
  }

  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    e.preventDefault();
  }
  keys[key] = true;

  if (e.key === '1' || e.key === '2') {
    setLevel(e.key);
  }
  if (key === 'r' && !e.repeat) {
    resetLevel();
  }
  if (level === '1' && !e.repeat) {
    if (key === 'z') {
      cycleModel();
    } else if (key === 'x') {
      cycleTextureOption();
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
  Object.keys(keys).forEach((k) => { keys[k] = false; });
});

// =============================================
// SIDEBAR UI
// =============================================

const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebar = document.getElementById('sidebar');

if (sidebarToggle && sidebar) {
  sidebarToggle.addEventListener('click', () => {
    const isHidden = sidebar.style.display === 'none';
    sidebar.style.display = isHidden ? 'block' : 'none';
    sidebarToggle.classList.toggle('open', isHidden);
    sidebarToggle.textContent = isHidden ? '\u25B6' : '\u25C0';
    sidebarToggle.setAttribute('aria-expanded', String(isHidden));
  });
}

function setSidebarEditable(editable) {
  if (!sidebar) return;
  sidebar.querySelectorAll('input, select').forEach((el) => {
    el.disabled = !editable;
  });
}

function rgbToHex(rgb) {
  const toHex = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

function rgbToHexAndIntensity(rgb) {
  const max = Math.max(rgb[0], rgb[1], rgb[2]);
  const intensity = max > 0 ? max : 0;
  const norm = max > 0 ? rgb.map((c) => c / max) : [1, 1, 1];
  return { hex: rgbToHex(norm), intensity };
}

function hexAndIntensityToRgb(hex, intensity) {
  return hexToRgb(hex).map((c) => c * intensity);
}

function populateSelect(select, options) {
  options.forEach(({ value, label, disabled }) => {
    const option = document.createElement('option');
    option.value = String(value);
    option.textContent = label;
    if (disabled) option.disabled = true;
    select.appendChild(option);
  });
}

function syncModelAndTextureUI() {
  const modelSelect = document.getElementById('model-select');
  if (modelSelect) modelSelect.value = currentModelName;

  const textureSelect = document.getElementById('texture-select');
  if (textureSelect) {
    textureSelect.value = !useTexture ? 'none' : (currentTextureName ?? 'default');
  }
}

function syncModeUI() {
  const modeSelect = document.getElementById('mode-select');
  if (modeSelect) modeSelect.value = String(mode);
}

function syncMaterialPresetUI(presetKey = currentMaterialPreset) {
  currentMaterialPreset = presetKey;
  const presetSelect = document.getElementById('material-preset-select');
  if (presetSelect) presetSelect.value = presetKey;
}

function applyMaterialPreset(presetKey) {
  const preset = MATERIAL_PRESETS[presetKey];
  if (!preset) return;

  useTexture = preset.useTexture;
  if (preset.ambient) ambient = [...preset.ambient];
  if (preset.baseColor) baseColor = [...preset.baseColor];
  if (preset.specularColor) specularColor = [...preset.specularColor];
  if (preset.alpha !== undefined) alpha = preset.alpha;

  if (useTexture) {
    const targetTex = preset.textureName ?? null;
    if (currentTextureName !== targetTex || !currentTexture) {
      loadTexture(targetTex);
    } else {
      updateTexturePreview();
      syncModelAndTextureUI();
    }
  } else {
    updateTexturePreview();
    syncModelAndTextureUI();
  }

  materialControlSyncers.forEach((sync) => sync());
  syncMaterialPresetUI(presetKey);
}

function createLightCard(light, index) {
  const card = document.createElement('div');
  card.className = 'light-card';

  const header = document.createElement('div');
  header.className = 'light-header';

  const title = document.createElement('span');
  title.textContent = `Light ${index + 1}`;

  const typeSelect = document.createElement('select');
  typeSelect.setAttribute('aria-label', `Light ${index + 1} type`);
  populateSelect(typeSelect, [
    { label: 'Point',       value: LIGHT_TYPE.POINT },
    { label: 'Directional', value: LIGHT_TYPE.DIRECTIONAL },
  ]);
  typeSelect.value = String(light.type);

  header.append(title, typeSelect);
  card.appendChild(header);

  // Intensity + Color
  const { hex, intensity } = rgbToHexAndIntensity(light.color);

  const intensityLabel = document.createElement('div');
  intensityLabel.className = 'control-label';
  intensityLabel.textContent = 'Intensity';
  card.appendChild(intensityLabel);

  const intensityRow = document.createElement('div');
  intensityRow.className = 'intensity-row';

  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.value = hex;
  colorInput.setAttribute('aria-label', `Light ${index + 1} color`);

  const intensitySlider = document.createElement('input');
  intensitySlider.type = 'range';
  intensitySlider.min = '0';
  intensitySlider.max = '5';
  intensitySlider.step = '0.05';
  intensitySlider.value = String(Math.max(0, Math.min(5, intensity)));
  intensitySlider.setAttribute('aria-label', `Light ${index + 1} intensity`);

  const intensityNumber = document.createElement('input');
  intensityNumber.type = 'number';
  intensityNumber.min = '0';
  intensityNumber.step = '0.05';
  intensityNumber.value = String(Number(intensity.toFixed(2)));
  intensityNumber.setAttribute('aria-label', `Light ${index + 1} intensity value`);

  const applyLightColor = (val) => {
    light.color = hexAndIntensityToRgb(colorInput.value, val);
  };

  colorInput.addEventListener('input', () => {
    const parsed = parseFloat(intensityNumber.value);
    applyLightColor(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
  });

  intensitySlider.addEventListener('input', () => {
    const val = parseFloat(intensitySlider.value);
    intensityNumber.value = String(val);
    applyLightColor(val);
  });

  intensityNumber.addEventListener('input', () => {
    const parsed = parseFloat(intensityNumber.value);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      intensitySlider.value = String(Math.max(0, Math.min(5, parsed)));
      applyLightColor(parsed);
    }
  });

  intensityRow.append(colorInput, intensitySlider, intensityNumber);
  card.appendChild(intensityRow);

  // Position / Direction vector
  const vectorLabel = document.createElement('div');
  vectorLabel.className = 'control-label';
  const updateVectorLabel = () => {
    vectorLabel.textContent = light.type === LIGHT_TYPE.POINT ? 'Position' : 'Direction';
  };
  updateVectorLabel();
  card.appendChild(vectorLabel);

  typeSelect.addEventListener('change', () => {
    light.type = Number(typeSelect.value);
    updateVectorLabel();
  });

  const vecRows = document.createElement('div');
  vecRows.className = 'vec3-rows';
  const vecInputs = [];

  ['X', 'Y', 'Z'].forEach((axis, axisIdx) => {
    const row = document.createElement('div');
    row.className = 'vec3-row';

    const axisSpan = document.createElement('span');
    axisSpan.className = 'vec3-axis';
    axisSpan.textContent = axis;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '-5';
    slider.max = '5';
    slider.step = '0.05';
    slider.value = String(Math.max(-5, Math.min(5, light.vector[axisIdx])));
    slider.setAttribute('aria-label', `Light ${index + 1} ${axis} slider`);

    const numInput = document.createElement('input');
    numInput.type = 'number';
    numInput.step = '0.05';
    numInput.value = String(light.vector[axisIdx]);
    numInput.setAttribute('aria-label', `Light ${index + 1} ${axis}`);

    slider.addEventListener('input', () => {
      const val = parseFloat(slider.value);
      light.vector[axisIdx] = val;
      numInput.value = String(val);
    });

    numInput.addEventListener('input', () => {
      const parsed = parseFloat(numInput.value);
      if (!Number.isNaN(parsed)) {
        light.vector[axisIdx] = parsed;
        slider.value = String(Math.max(-5, Math.min(5, parsed)));
      }
    });

    vecInputs.push({ slider, numInput });
    row.append(axisSpan, slider, numInput);
    vecRows.appendChild(row);
  });

  lightControlSyncers.push(() => {
    typeSelect.value = String(light.type);
    updateVectorLabel();

    const { hex: h, intensity: inten } = rgbToHexAndIntensity(light.color);
    colorInput.value = h;
    intensitySlider.value = String(Math.max(0, Math.min(5, inten)));
    intensityNumber.value = String(Number(inten.toFixed(2)));

    vecInputs.forEach(({ slider, numInput }, axisIdx) => {
      slider.value = String(Math.max(-5, Math.min(5, light.vector[axisIdx])));
      numInput.value = String(Number(light.vector[axisIdx].toFixed(2)));
    });
  });

  card.appendChild(vecRows);
  return card;
}

function setupSidebarControls() {
  const modelSelect = document.getElementById('model-select');
  if (modelSelect) {
    populateSelect(modelSelect, Object.keys(MODELS).map((name) => ({ value: name, label: name })));
    modelSelect.value = currentModelName;
    modelSelect.addEventListener('change', () => {
      modelIndex = Math.max(0, Object.keys(MODELS).indexOf(modelSelect.value));
      loadModel(modelSelect.value);
    });
  }

  const textureSelect = document.getElementById('texture-select');
  if (textureSelect) {
    populateSelect(textureSelect, TEXTURE_OPTIONS);
    textureSelect.value = !useTexture ? 'none' : (currentTextureName ?? 'default');
    updateTexturePreview();

    textureSelect.addEventListener('change', () => {
      selectTextureOption(textureSelect.value);
    });
  }

  const baseColorInput = document.getElementById('base-color');
  const baseColorHex = document.getElementById('base-color-hex');
  if (baseColorInput && baseColorHex) {
    const syncBaseColorUI = () => {
      const hex = rgbToHex(baseColor);
      baseColorInput.value = hex;
      baseColorHex.textContent = hex;
    };
    syncBaseColorUI();
    materialControlSyncers.push(syncBaseColorUI);

    baseColorInput.addEventListener('input', () => {
      baseColor = hexToRgb(baseColorInput.value);
      baseColorHex.textContent = baseColorInput.value;
      syncMaterialPresetUI('custom');
    });
  }

  const presetSelect = document.getElementById('material-preset-select');
  if (presetSelect) {
    populateSelect(presetSelect, [
      ...Object.entries(MATERIAL_PRESETS).map(([value, { label }]) => ({ value, label })),
      { value: 'custom', label: 'Custom', disabled: true },
    ]);
    presetSelect.value = currentMaterialPreset;
    presetSelect.addEventListener('change', () => {
      applyMaterialPreset(presetSelect.value);
    });
  }

  const ambientColorInput = document.getElementById('ambient-color');
  const ambientSlider = document.getElementById('ambient-slider');
  const ambientNumber = document.getElementById('ambient-number');
  if (ambientColorInput && ambientSlider && ambientNumber) {
    const syncAmbientUI = () => {
      const { hex, intensity } = rgbToHexAndIntensity(ambient);
      ambientColorInput.value = hex;
      ambientSlider.value = String(Math.max(0, Math.min(1, intensity)));
      ambientNumber.value = String(Number(intensity.toFixed(2)));
    };
    syncAmbientUI();
    materialControlSyncers.push(syncAmbientUI);

    const applyAmbient = (val) => {
      ambient = hexAndIntensityToRgb(ambientColorInput.value, val);
      syncMaterialPresetUI('custom');
    };

    ambientColorInput.addEventListener('input', () => {
      const parsed = parseFloat(ambientNumber.value);
      applyAmbient(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
    });

    ambientSlider.addEventListener('input', () => {
      const val = parseFloat(ambientSlider.value);
      ambientNumber.value = String(val);
      applyAmbient(val);
    });

    ambientNumber.addEventListener('input', () => {
      const parsed = parseFloat(ambientNumber.value);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        ambientSlider.value = String(Math.max(0, Math.min(1, parsed)));
        applyAmbient(parsed);
      }
    });
  }

  const specColorInput = document.getElementById('specular-color');
  const specColorHex = document.getElementById('specular-color-hex');
  if (specColorInput && specColorHex) {
    const syncSpecularUI = () => {
      const hex = rgbToHex(specularColor);
      specColorInput.value = hex;
      specColorHex.textContent = hex;
    };
    syncSpecularUI();
    materialControlSyncers.push(syncSpecularUI);

    specColorInput.addEventListener('input', () => {
      specularColor = hexToRgb(specColorInput.value);
      specColorHex.textContent = specColorInput.value;
      syncMaterialPresetUI('custom');
    });
  }

  const alphaSlider = document.getElementById('alpha-slider');
  const alphaNumber = document.getElementById('alpha-number');
  if (alphaSlider && alphaNumber) {
    const syncAlphaUI = () => {
      alphaSlider.value = String(Math.max(1, Math.min(256, alpha)));
      alphaNumber.value = String(alpha);
    };
    syncAlphaUI();
    materialControlSyncers.push(syncAlphaUI);

    alphaSlider.addEventListener('input', () => {
      alpha = parseFloat(alphaSlider.value);
      alphaNumber.value = String(alpha);
      syncMaterialPresetUI('custom');
    });

    alphaNumber.addEventListener('input', () => {
      const parsed = parseFloat(alphaNumber.value);
      if (!Number.isNaN(parsed) && parsed >= 1) {
        alpha = parsed;
        alphaSlider.value = String(Math.max(1, Math.min(256, parsed)));
        syncMaterialPresetUI('custom');
      }
    });
  }

  const modeSelect = document.getElementById('mode-select');
  if (modeSelect) {
    populateSelect(modeSelect, [
      { value: BARY_MODE.NONE,   label: 'None' },
      { value: BARY_MODE.VERTS,  label: 'Pulse from vertices' },
      { value: BARY_MODE.EDGES,  label: 'Pulse from edges' },
      { value: BARY_MODE.CENTER, label: 'Pulse from center' },
    ]);
    modeSelect.value = String(mode);
    modeSelect.addEventListener('change', () => {
      mode = Number(modeSelect.value);
    });
  }

  const lightsContainer = document.getElementById('lights-controls');
  if (lightsContainer) {
    LIGHTS.forEach((light, index) => {
      lightsContainer.appendChild(createLightCard(light, index));
    });
  }

  setSidebarEditable(level !== '2');
}

// =============================================
// START
// =============================================

async function init() {
  const [vertexShaderSource, fragmentShaderSource] = await Promise.all([
    fetch('vertex.glsl').then((r) => r.text()),
    fetch('fragment.glsl').then((r) => r.text()),
  ]);

  program = createProgram(vertexShaderSource, fragmentShaderSource);
  uniforms = getUniforms(program, [
    'cameraPos',
    'uModel',
    'uView',
    'uProjection',
    'uNormalMatrix',
    'uTexture',
    'uUseTexture',
    'uFallbackColor',
    'uAmbient',
    'uAlpha',
    'uSpecularColor',
    'uLightOneColor',
    'uLightOneVector',
    'uLightOneType',
    'uLightTwoColor',
    'uLightTwoVector',
    'uLightTwoType',
    'uLightThreeColor',
    'uLightThreeVector',
    'uLightThreeType',
    'uThreshold',
    'uMode',
  ]);

  setupSidebarControls();
  await loadModel(currentModelName);
  requestAnimationFrame(loop);
}

init();
