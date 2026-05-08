/* CLOCK */
function tickClock() {
  const n = new Date();
  document.getElementById("clock").textContent = [
    n.getHours(),
    n.getMinutes(),
    n.getSeconds(),
  ]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
setInterval(tickClock, 1000);
tickClock();

/* PCT COUNTER */
(function () {
  const el = document.getElementById("pct");
  let p = 0;
  const s = Date.now();
  function step() {
    const e = Date.now() - s - 1500;
    p = Math.min(100, Math.round(Math.max(0, e / 3000) * 100));
    el.textContent = p + "%";
    if (p < 100) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();

/* CURSOR */
const cur = document.getElementById("cur"),
  ring = document.getElementById("cur-ring");
let mx = 0,
  my = 0,
  rx = 0,
  ry = 0;
document.addEventListener("mousemove", (e) => {
  mx = e.clientX;
  my = e.clientY;
});
(function ac() {
  rx += (mx - rx) * 0.12;
  ry += (my - ry) * 0.12;
  cur.style.left = mx + "px";
  cur.style.top = my + "px";
  ring.style.left = rx + "px";
  ring.style.top = ry + "px";
  requestAnimationFrame(ac);
})();

/* HUD CORNERS */
setTimeout(
  () =>
    document.querySelectorAll(".hc").forEach((e) => (e.style.opacity = "1")),
  4400,
);

/* ── THREE.JS ── */
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080808, 0.042);
scene.background = new THREE.Color(0x080808);

const camera = new THREE.PerspectiveCamera(
  38,
  innerWidth / innerHeight,
  0.1,
  1000,
);
camera.position.set(0, 0.4, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.insertBefore(renderer.domElement, document.body.firstChild);

/* LIGHTS */
const ambient = new THREE.AmbientLight(0x1a1a22, 0.4);
scene.add(ambient);

const key = new THREE.SpotLight(0xffffff, 0);
key.position.set(3, 6, 5);
key.angle = 0.22;
key.penumbra = 0.9;
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
scene.add(key);

const rim = new THREE.PointLight(0x3355aa, 0);
rim.position.set(-5, 2, -6);
scene.add(rim);

const fillL = new THREE.PointLight(0x221100, 0);
fillL.position.set(2, -3, 3);
scene.add(fillL);

const redAcc = new THREE.PointLight(0xff1500, 0);
redAcc.position.set(0.5, 0.2, 2.5);
scene.add(redAcc);

/* FLOOR */
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({
    color: 0x0d0d0d,
    roughness: 0.9,
    metalness: 0.25,
  }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.2;
floor.receiveShadow = true;
scene.add(floor);

/* PARTICLES */
const PC = 200,
  pGeo = new THREE.BufferGeometry();
const pos = new Float32Array(PC * 3),
  spd = new Float32Array(PC);
for (let i = 0; i < PC; i++) {
  pos[i * 3] = (Math.random() - 0.5) * 18;
  pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
  pos[i * 3 + 2] = (Math.random() - 0.5) * 14;
  spd[i] = 0.0015 + Math.random() * 0.003;
}
pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
const pMat = new THREE.PointsMaterial({
  color: 0x777777,
  size: 0.022,
  transparent: true,
  opacity: 0.3,
  sizeAttenuation: true,
});
const pts = new THREE.Points(pGeo, pMat);
scene.add(pts);

/* MODEL */
let model;
const gloader = new THREE.GLTFLoader();
gloader.load("scene.glb", function (g) {
  model = g.scene;
  scene.add(model);
  model.scale.set(2, 2, 2);
  model.position.set(14, -2.2, 0);
  model.rotation.y = -1.9;
  model.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
      c.material.metalness = 0.95;
      c.material.roughness = 0.38;
    }
  });
});

/* ANIM */
let t = 0,
  elapsed = 0;
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function easeOut3(t) {
  return 1 - Math.pow(1 - t, 3);
}

function animate() {
  requestAnimationFrame(animate);
  t += 0.01;
  elapsed += 0.01;

  const lt = Math.min(1, Math.max(0, (elapsed - 1) / 9));
  const et = easeOut3(lt);

  renderer.toneMappingExposure = lerp(0.2, 1.3, et);
  key.intensity = lerp(0, 16, et);
  rim.intensity = lerp(0, 4, et);
  fillL.intensity = lerp(0, 2.5, et);
  redAcc.intensity =
    lerp(0, 5, Math.min(1, lt * 1.4)) * (0.7 + Math.sin(t * 1.8) * 0.3);

  /* PARTICLES */
  const pa = pGeo.attributes.position.array;
  for (let i = 0; i < PC; i++) {
    pa[i * 3 + 1] += spd[i];
    if (pa[i * 3 + 1] > 4.5) pa[i * 3 + 1] = -4.5;
  }
  pGeo.attributes.position.needsUpdate = true;

  /* MODEL */
  if (model) {
    model.position.x = lerp(model.position.x, 0.2, 0.016);
    model.position.y = -2.2 + Math.sin(t * 0.45) * 0.02;
    model.rotation.y = lerp(model.rotation.y, -0.32, 0.014);
    model.rotation.z = Math.sin(t * 0.28) * 0.008;
  }

  /* CAMERA */

  if (camera.position.z > 7.5) camera.position.z -= 0.012;
  camera.position.y = 0.4 + Math.sin(t * 0.22) * 0.05;
  camera.lookAt(0, -0.3, 0);

  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
