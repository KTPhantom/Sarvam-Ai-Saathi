import * as THREE from "three";

export type Shot = "setup" | "call" | "explain";

/** Read on every frame, so the parrot never waits for a React render. */
export type Mood = {
  shot: Shot;
  speaking: boolean;
  listening: boolean;
  /** Ideas earned so far. The parrot hops when it goes up. */
  earned: number;
  proud: boolean;
  /** Loudness of the voice right now, 0 to 1. */
  level: () => number;
};

const FRAME_MS = 1000 / 30; // A session can last 45 minutes, so spare the battery.
const INK = 0x1d130d;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Saathi, drawn like a printed matchbox label: flat colour steps and ink outlines.
 * It stands wherever the page puts an element marked data-stage.
 */
export function createParrot(canvas: HTMLCanvasElement, mood: Mood, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  // Three flat steps of light, like three inks.
  const steps = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  const ink = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    clipping: true,
    uniforms: { width: { value: 0.0085 }, aspect: { value: 1 }, color: { value: new THREE.Color(INK) } },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      uniform float width; uniform float aspect;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        vec2 n=normalize((projectionMatrix*vec4(normalMatrix*normal,0.)).xy+1e-5);
        gl_Position.xy+=n*vec2(1./aspect,1.)*width*gl_Position.w;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform vec3 color;
      void main(){
        #include <clipping_planes_fragment>
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  // Hides the tail behind the page edge the parrot stands on.
  const ledge = new THREE.Plane(V(0, 1, 0), 0);
  const tailInk = ink.clone();
  tailInk.uniforms = ink.uniforms;
  tailInk.clippingPlanes = [ledge];

  const paint = (color: number) => new THREE.MeshToonMaterial({ color, gradientMap: steps });
  const flat = (color: number) => new THREE.MeshBasicMaterial({ color });
  const green = paint(0x46b32e);
  const deep = paint(0x1f7f3a);
  const lime = paint(0x9ad63b);
  const teal = paint(0x118f8b);
  const red = paint(0xe8341c);
  const rose = paint(0xef3f7d);
  const yellow = paint(0xffc21f);
  const cream = paint(0xfff1d2);
  const bark = paint(0x8a4b25);
  const black = flat(INK);

  type Place = { at?: THREE.Vector3; size?: THREE.Vector3; in?: THREE.Object3D; line?: THREE.Material | null };
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, { at, size, in: parent = scene, line = ink }: Place = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    if (at) mesh.position.copy(at);
    if (size) mesh.scale.copy(size);
    if (line) mesh.add(new THREE.Mesh(geometry, line));
    parent.add(mesh);
    return mesh;
  }
  const ball = new THREE.SphereGeometry(1, 80, 56);
  const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  /** A tube along the points whose thickness changes: beaks, feathers, toes, branches. */
  function sweep(points: THREE.Vector3[], radius: (t: number) => number, flatten = 1) {
    const curve = new THREE.CatmullRomCurve3(points);
    const [long, round] = [28, 16];
    const geometry = new THREE.TubeGeometry(curve, long, 1, round);
    const p = geometry.attributes.position;
    const c = new THREE.Vector3();
    for (let i = 0; i <= long; i++) {
      curve.getPointAt(i / long, c);
      const r = Math.max(0.002, radius(i / long));
      for (let j = 0; j <= round; j++) {
        const k = i * (round + 1) + j;
        p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r * flatten);
      }
    }
    geometry.computeVertexNormals();
    return geometry;
  }
  const leafShape = (t: number) => Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.07)) ** 0.75;

  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-3, 5, 6);
  scene.add(sun);

  // Body
  const bird = group(scene);
  const torso = group(bird, 0, 0.12, 0);
  add(ball, green, { at: V(0, 0.8, 0), size: V(0.68, 0.84, 0.6), in: torso });
  add(ball, lime, { at: V(0, 0.72, 0.2), size: V(0.5, 0.64, 0.45), in: torso, line: null });
  for (const [x, y] of [[-0.16, 0.95], [0.16, 0.95], [0, 0.76], [-0.2, 0.6], [0.2, 0.6]]) {
    const tick = add(new THREE.TorusGeometry(0.065, 0.014, 8, 16, Math.PI), deep, { in: torso, line: null });
    tick.position.set(x, y, 0.2 + 0.45 * Math.sqrt(Math.max(0, 1 - (x / 0.5) ** 2 - ((y - 0.72) / 0.64) ** 2)) + 0.01);
    tick.rotation.set(-(y - 0.72) * 0.9, x * 1.4, Math.PI);
  }

  // Tail: long feathers that trail behind and below
  const tail = group(torso, 0, 0.35, -0.35);
  const tailMaterials = [teal, green, teal].map((m) => {
    const copy = m.clone();
    copy.clippingPlanes = [ledge];
    return copy;
  });
  [-0.17, 0, 0.17].forEach((x, i) =>
    add(sweep([V(0, 0, 0), V(x * 0.8, -0.6, -0.2), V(x * 1.7, i === 1 ? -1.75 : -1.4, -0.3)], (t) => 0.02 + 0.13 * leafShape(t), 0.4), tailMaterials[i], { in: tail, line: tailInk, at: V(0, 0, i === 1 ? -0.04 : 0) }));

  // Feet stay on the perch while the body moves
  const claw = paint(0xf08a24);
  for (const side of [-1, 1])
    for (const spread of [-0.11, 0, 0.11])
      add(sweep([V(side * 0.25, 0.2, 0.14), V(side * 0.25 + spread, 0.08, 0.34), V(side * 0.25 + spread * 1.35, -0.02, 0.38)], (t) => 0.068 - 0.03 * t), claw, { in: bird });

  // Wings, hinged at the shoulder
  const wings = [-1, 1].map((side) => {
    const wing = group(torso, side * 0.6, 1.18, 0.02);
    add(ball, deep, { at: V(side * 0.05, -0.4, 0), size: V(0.15, 0.52, 0.36), in: wing });
    [teal, yellow, deep].forEach((m, i) =>
      add(sweep([V(side * 0.09, -0.35 - i * 0.05, 0.12 - i * 0.13), V(side * 0.14, -0.7, 0.05 - i * 0.14), V(side * 0.06, -1.02 + i * 0.07, -0.06 - i * 0.15)], (t) => 0.1 * leafShape(t) + 0.01, 1), m, { in: wing }));
    return wing;
  });

  // Head
  const head = group(torso, 0, 1.52, 0.06);
  const ring = add(new THREE.TorusGeometry(0.47, 0.062, 14, 48), rose, { at: V(0, 0.02, 0), in: head });
  ring.rotation.x = Math.PI / 2;
  add(ball, green, { at: V(0, 0.42, 0), size: V(0.66, 0.6, 0.6), in: head });
  for (const [x, h] of [[-0.12, 0.3], [0, 0.42], [0.12, 0.3]])
    add(sweep([V(x * 0.5, 0.96, 0), V(x, 1.02 + h * 0.4, -0.02), V(x * 2.4, 0.98 + h, -0.14)], (t) => 0.02 + 0.065 * leafShape(t)), x ? lime : yellow, { in: head });
  const eyes = [-1, 1].map((side) => {
    add(ball, rose, { at: V(side * 0.43, 0.22, 0.4), size: V(0.11, 0.08, 0.05), in: head, line: null }).rotation.y = side * 0.7;
    const eye = group(head, side * 0.265, 0.5, 0.47);
    eye.rotation.set(-0.1, side * 0.38, 0);
    add(ball, cream, { size: V(0.2, 0.215, 0.1), in: eye });
    const pupil = group(eye, 0, 0, 0.075);
    add(ball, black, { size: V(0.115, 0.13, 0.045), in: pupil, line: null });
    add(ball, flat(0xffffff), { at: V(0.035, 0.05, 0.035), size: V(0.036, 0.04, 0.02), in: pupil, line: null });
    return { eye, pupil };
  });
  add(sweep([V(0, 0.4, 0.42), V(0, 0.4, 0.72), V(0, 0.25, 0.9), V(0, 0.03, 0.86)], (t) => 0.205 * (1 - t) ** 0.55 + 0.01), red, { in: head });
  const jaw = group(head, 0, 0.21, 0.5);
  add(sweep([V(0, 0, 0), V(0, -0.04, 0.16), V(0, -0.01, 0.27)], (t) => 0.12 * (1 - t) ** 0.6 + 0.008), paint(0xb3220f), { in: jaw });

  // Study glasses
  const glasses = group(head, 0, 0.5, 0.52);
  for (const side of [-1, 1]) {
    const rim = add(new THREE.TorusGeometry(0.255, 0.026, 10, 40), black, { at: V(side * 0.28, 0, 0.06), in: glasses, line: null });
    rim.rotation.y = side * 0.38;
  }
  add(new THREE.CapsuleGeometry(0.022, 0.06, 4, 8), black, { at: V(0, 0.05, 0.15), in: glasses, line: null }).rotation.z = Math.PI / 2;

  // Its own little book
  const book = group(torso, 0, 0.42, 0.82);
  for (const side of [-1, 1]) {
    const half = group(book);
    half.rotation.y = side * 0.32;
    add(new THREE.BoxGeometry(0.44, 0.56, 0.035), red, { at: V(side * 0.22, 0, 0), in: half });
    add(new THREE.BoxGeometry(0.4, 0.5, 0.05), cream, { at: V(side * 0.21, 0, -0.035), in: half, line: null });
  }
  add(ball, yellow, { at: V(0.23, 0.02, 0.1), size: V(0.09, 0.09, 0.015), in: book, line: null }).rotation.y = 0.32;

  // Mango branch for the study screen
  const tree = group(scene);
  const wood = [V(-9, -0.55, -0.1), V(-5, -0.2, 0), V(-2, -0.12, 0.12), V(0, -0.14, 0.14), V(2.2, -0.1, 0.1), V(5, -0.28, 0), V(9, -0.05, -0.1)];
  add(sweep(wood, (t) => 0.2 - 0.07 * t), bark, { in: tree });
  const leaves = [[-3.1, -1, 0.9], [-2.7, 1, 1], [-4.4, -1, 1.15], [-1.7, -1, 0.7], [1.7, -1, 0.8], [2.6, 1, 0.75], [3.2, -1, 1.1], [4.5, -1, 0.95], [5.3, 1, 1], [-5.6, -1, 1]].map(([x, way, s], i) => {
    const leaf = group(tree, x, -0.18 + (way > 0 ? 0.14 : -0.12), 0.12);
    add(sweep([V(0, 0, 0), V(0.16, 0.36, 0.05), V(0.1, 0.92, 0)], (t) => 0.15 * leafShape(t) + 0.008, 0.35), i % 3 ? deep : green, { in: leaf });
    leaf.scale.setScalar(s);
    leaf.rotation.z = way > 0 ? -0.7 + (i % 2) * 1.3 : Math.PI + (i % 2 ? 0.45 : -0.4);
    leaf.userData.rest = leaf.rotation.z;
    return leaf;
  });
  const mangoes = [[-3.7, 0.36], [3.85, 0.32]].map(([x, r]) => {
    const fruit = group(tree, x, -0.24, 0.16);
    add(sweep([V(0, 0, 0), V(0, -0.4, 0)], () => 0.022), bark, { in: fruit });
    add(ball, yellow, { at: V(0.04, -0.42 - r, 0), size: V(r * 0.8, r, r * 0.75), in: fruit }).rotation.z = 0.25;
    add(ball, claw, { at: V(0.12, -0.3 - r, 0.06), size: V(r * 0.5, r * 0.55, r * 0.68), in: fruit, line: null });
    return fruit;
  });

  const now = { talk: 0, level: 0, listen: 0, study: 0, glasses: 0, proud: 0, hop: 0, lookX: 0, lookY: 0, turn: 0 };
  const pointer = { x: 0, y: 0 };
  const frame = { x: 0, y: 0, w: 1, h: 1 };
  const from = { ...frame };
  let shot: Shot | null = null;
  let glide = 1;
  let earned = mood.earned;
  let blinkAt = 2;
  let [width, height] = [1, 1];

  function draw(seconds: number, delta: number) {
    const stage = document.querySelector("[data-stage]")?.getBoundingClientRect();
    if (!stage || stage.width < 2 || stage.height < 2) return;
    const first = shot === null;
    if (shot !== mood.shot) {
      Object.assign(from, frame);
      glide = first || still ? 1 : 0;
      shot = mood.shot;
    }
    // Fly to the new stage once, then stay glued to it while the page scrolls.
    glide = Math.min(1, glide + delta / 0.9);
    const g = 1 - (1 - glide) ** 3;
    frame.x = from.x + (stage.left - from.x) * g;
    frame.y = from.y + (stage.top - from.y) * g - Math.sin(glide * Math.PI) * 60;
    frame.w = from.w + (stage.width - from.w) * g;
    frame.h = from.h + (stage.height - from.h) * g;

    const ease = (a: number, b: number, speed: number) => (still || first ? b : THREE.MathUtils.damp(a, b, speed, delta));
    const calling = shot === "call";
    const flying = glide < 1 ? Math.sin(glide * Math.PI) : 0;
    const t = still ? 0 : seconds;
    if (mood.earned > earned) now.hop = 1;
    earned = mood.earned;
    now.hop = Math.max(0, still ? 0 : now.hop - delta / 0.75);
    now.level = ease(now.level, mood.speaking ? mood.level() : 0, 18);
    now.talk = ease(now.talk, mood.speaking ? 1 : 0, 6);
    now.listen = ease(now.listen, mood.listening ? 1 : 0, 6);
    now.study = ease(now.study, calling && !mood.speaking && !mood.listening ? 1 : 0, 3.5);
    now.glasses = ease(now.glasses, shot === "setup" ? 0 : 1, 6);
    now.proud = ease(now.proud, mood.proud ? 1 : 0, 4);
    const watching = shot === "setup" ? 1 : 0.35;
    now.lookX = ease(now.lookX, pointer.x * watching * (1 - now.study), 5);
    now.lookY = ease(now.lookY, pointer.y * watching * (1 - now.study), 5);
    now.turn = ease(now.turn, shot === "setup" ? -0.32 : shot === "explain" ? 0.34 : 0, 3);

    const breath = Math.sin(t * 1.9);
    const dance = now.proud * Math.abs(Math.sin(t * 5));
    bird.position.y = Math.sin(now.hop * Math.PI) * 0.42 + dance * 0.16;
    bird.rotation.y = now.turn;
    bird.rotation.z = now.proud * Math.sin(t * 5) * 0.07;
    torso.scale.set(1 - breath * 0.008, 1 + breath * 0.012, 1);
    torso.rotation.x = now.listen * 0.13 + now.study * 0.05;
    // Head: follows the pointer, tilts to listen, nods with the voice, bows over the book.
    head.rotation.y = now.lookX * 0.55 + (1 - now.study) * Math.sin(t * 0.5) * 0.08 + now.study * Math.sin(t * 0.55) * 0.13;
    head.rotation.x = now.lookY * 0.3 + now.study * 0.3 - now.level * 0.16 - now.proud * 0.1;
    head.rotation.z = now.listen * 0.3 + now.talk * Math.sin(t * 2.3) * 0.07;
    jaw.rotation.x = 0.06 + now.level * 0.62 + now.proud * 0.25;

    if (t > blinkAt + 0.16) blinkAt = t + 2 + Math.random() * 3.5;
    const lid = t > blinkAt ? 0.08 : 1 - now.study * 0.28 - now.proud * 0.35;
    for (const { eye, pupil } of eyes) {
      eye.scale.y = ease(eye.scale.y, lid, 40);
      pupil.position.x = now.lookX * 0.06;
      pupil.position.y = -now.lookY * 0.05 - now.study * 0.07;
    }
    const flap = Math.max(flying, now.hop, now.proud * 0.8);
    wings.forEach((wing, i) => {
      const side = i ? 1 : -1;
      const beat = flap * (1.15 + Math.sin(t * 24) * 0.55);
      wing.rotation.z = side * (0.1 + beat + now.talk * now.level * 0.35);
      wing.rotation.x = -now.study * 0.62;
      wing.rotation.y = side * now.study * -0.25;
    });
    tail.rotation.x = 0.05 + Math.sin(t * 1.1) * 0.05;
    tail.rotation.z = Math.sin(t * 0.8) * 0.05;
    book.scale.setScalar(Math.max(0.001, now.study));
    book.rotation.x = -0.42 + Math.sin(t * 0.9) * 0.02;
    glasses.scale.setScalar(Math.max(0.001, now.glasses));

    tree.visible = calling || (glide < 1 && tree.visible);
    tree.position.y = calling ? -(1 - g) * 2.5 : 0;
    ledge.constant = calling || flying ? 50 : 0;
    leaves.forEach((leaf, i) => (leaf.rotation.z = leaf.userData.rest + Math.sin(t * 0.9 + i) * 0.05));
    mangoes.forEach((m, i) => (m.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.06));

    // Fit the parrot to the stage. Its feet stand on the bottom edge, or on the branch.
    const aspect = frame.w / frame.h;
    const bottom = calling ? -1.05 : 0; // --branch in the styles matches this.
    const tall = Math.max(calling ? 4.1 : 3.12, (calling ? 2.1 : 2.3) / aspect);
    const reach = tall / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.aspect = aspect;
    camera.position.set(0, bottom + tall / 2, reach);
    camera.setViewOffset(frame.w, frame.h, -frame.x, -frame.y, width, height);
    ink.uniforms.aspect.value = width / height;
    ink.uniforms.width.value = 5 / height;
    renderer.render(scene, camera);
  }

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
  }
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = THREE.MathUtils.clamp((e.clientX - frame.x - frame.w / 2) / (width * 0.5), -1, 1);
    pointer.y = THREE.MathUtils.clamp((e.clientY - frame.y - frame.h / 3) / (height * 0.6), -1, 1);
  };
  const observer = new ResizeObserver(() => {
    resize();
    draw(performance.now() / 1000, 0);
  });
  observer.observe(canvas);
  if (!still) window.addEventListener("pointermove", onPointer, { passive: true });
  resize();
  let last = 0;
  renderer.setAnimationLoop((time) => {
    if (time - last < FRAME_MS - 2) return;
    draw(time / 1000, Math.min(0.1, (time - last) / 1000));
    last = time;
  });

  return () => {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    window.removeEventListener("pointermove", onPointer);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    steps.dispose();
    renderer.dispose();
  };
}
