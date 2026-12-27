// The only file that touches Three.js. One transparent WebGL canvas renders every 3D
// character; the result is copied into the 2D scene at that character's place in the draw order.
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/GLTFLoader.js";
import { clone } from "./vendor/three/SkeletonUtils.js";
import { assetUrl } from "./url.js";

const MAX_PIXELS = 2048;
const files = new Map(), // model path -> parsed GLB, shared by every rig that uses it
  models = new Map(); // rig id -> scene ready to pose (or null while loading / after failure)
let renderer;

const direction = (azimuth, elevation) => {
  const a = (azimuth * Math.PI) / 180,
    e = (elevation * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
};

async function build(id, rig) {
  if (!files.has(rig.model)) files.set(rig.model, new GLTFLoader().loadAsync(assetUrl(rig.model)));
  const gltf = await files.get(rig.model);
  const root = clone(gltf.scene);
  const scene = new THREE.Scene(),
    turn = new THREE.Group();
  turn.rotation.y = ((rig.yaw ?? 0) * Math.PI) / 180;
  turn.position.y = -(rig.ground ?? 0);
  turn.add(root);
  scene.add(turn);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const m = o.material,
      glow = rig.emissive?.[m.name];
    if (glow !== undefined && m.map) {
      m.emissiveMap = m.map;
      m.emissive.set(0xffffff);
      m.emissiveIntensity = glow;
    }
  });
  const l = rig.lights ?? {};
  if (l.ambient) scene.add(new THREE.HemisphereLight(l.ambient.sky, l.ambient.ground, l.ambient.intensity));
  for (const sun of l.sun ?? []) {
    const light = new THREE.DirectionalLight(sun.color, sun.intensity);
    light.position.copy(direction(sun.azimuth, sun.elevation));
    scene.add(light);
  }
  const { width, height, below } = rig.view,
    camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0.1, 100),
    target = new THREE.Vector3(0, height / 2 - below, 0);
  camera.position.copy(direction(rig.camera.azimuth, rig.camera.elevation)).multiplyScalar(10).add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const mixer = new THREE.AnimationMixer(root),
    actions = new Map(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  for (const name of Object.keys(rig.clips))
    if (!actions.has(name)) console.warn("3D modelde klip yok", id, name);
  const motion = rig.rootNode && root.getObjectByName(rig.rootNode);
  const model = { scene, root, camera, mixer, actions, motion, rest: motion?.position.clone() };
  // The feet (world origin) in view fractions: this point lands on the actor's position.
  const feet = new THREE.Vector3().project(camera);
  model.feet = [(feet.x + 1) / 2, (1 - feet.y) / 2];
  return model;
}

function get(id, rig) {
  if (!models.has(id)) {
    models.set(id, null);
    build(id, rig).then(
      (m) => models.set(id, m),
      (e) => console.warn("3D model yüklenemedi", rig.model, e),
    );
  }
  return models.get(id);
}

// Sets the pose from scratch every time, so one model serves any number of actors
// and nothing moves unless the simulation moved its clock.
function pose(model, poses) {
  model.mixer.stopAllAction();
  for (const p of poses) {
    const action = model.actions.get(p.name);
    if (!action) continue;
    action.reset().play();
    action.time = Math.min(p.time, action.getClip().duration - 1e-4);
    action.weight = p.weight;
  }
  model.mixer.update(0);
  // Root motion never drives the game: physics owns the position.
  if (model.motion) {
    model.motion.position.x = model.rest.x;
    model.motion.position.z = model.rest.z;
  }
  model.scene.updateMatrixWorld(true);
}

// Waits for the model and draws it once, so shaders and textures are on the GPU already.
export async function preload(id, rig) {
  get(id, rig);
  try {
    await files.get(rig.model);
    while (!models.get(id)) await new Promise((r) => setTimeout(r, 30));
    renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
    const m = models.get(id);
    pose(m, [{ name: rig.states.idle, time: 0, weight: 1 }]);
    renderer.render(m.scene, m.camera);
  } catch (e) {
    console.warn("3D model önceden yüklenemedi", rig.model, e);
  }
}

export function anchor(id, rig, poses, name) {
  const model = get(id, rig),
    node = model && rig.anchors?.[name] && model.root.getObjectByName(rig.anchors[name]);
  if (!node) return null;
  pose(model, poses);
  const v = node.getWorldPosition(new THREE.Vector3()).project(model.camera),
    w = rig.view.width * rig.pixelsPerMeter,
    h = rig.view.height * rig.pixelsPerMeter;
  return [((v.x + 1) / 2 - model.feet[0]) * w, ((1 - v.y) / 2 - model.feet[1]) * h];
}

export function draw(c, id, rig, poses, hidden = []) {
  const model = get(id, rig);
  if (!model) return false;
  const w = rig.view.width * rig.pixelsPerMeter,
    h = rig.view.height * rig.pixelsPerMeter,
    t = c.getTransform(),
    scale = Math.min(Math.hypot(t.a, t.b), MAX_PIXELS / w, MAX_PIXELS / h),
    pw = Math.max(1, Math.round(w * scale)),
    ph = Math.max(1, Math.round(h * scale));
  try {
    renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (e) {
    console.warn("WebGL kullanılamıyor", e);
    models.set(id, null);
    return false;
  }
  const canvas = renderer.domElement;
  // Grow only: characters of different sizes share the buffer without reallocating it.
  if (canvas.width < pw || canvas.height < ph)
    renderer.setSize(Math.max(canvas.width, pw), Math.max(canvas.height, ph), false);
  pose(model, poses);
  // The model is shared between actors, so visibility is set again for every draw.
  for (const name of rig.parts ?? []) {
    const node = model.root.getObjectByName(name);
    if (node) node.visible = !hidden.includes(name);
  }
  renderer.setViewport(0, 0, pw, ph);
  renderer.setScissor(0, 0, pw, ph);
  renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(model.scene, model.camera);
  // WebGL's origin is bottom-left, the 2D canvas reads from the top.
  c.drawImage(canvas, 0, canvas.height - ph, pw, ph, -model.feet[0] * w, -model.feet[1] * h, w, h);
  return true;
}
