import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NearestFilter, NeutralToneMapping, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, Raycaster, Scene, ShaderMaterial, Shape, Path, SphereGeometry, SRGBColorSpace,
  Vector2, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/*
  A portable television, modelled here in code. There is no model file and no texture but the
  picture. Units are roughly decimetres: the cabinet is 4.4 wide and 3.2 tall.
*/
const SCREEN = { w: 2.76, h: 2.12, x: -0.52, y: 0.06, z: 0.78 };
const FOV = 26;
const VIEW = 2 * Math.tan((FOV * Math.PI) / 360);

/** Where the set sits when the camera is all the way back, as fractions of the window. */
export interface Seat {
  /** Height of the cabinet. */
  tall: number;
  /** Most of the window's width it may take. */
  wide: number;
  /** Offset of its middle from the window's middle. */
  x: number;
  y: number;
  turn: number;
}

export interface Look {
  /** 0 is the whole set, 1 is the picture filling the window. */
  zoom: number;
  /** 0 is off, 1 is a full picture. In between, the tube is warming up or collapsing. */
  power: number;
  /** Pointer position, -1 to 1. */
  px: number;
  py: number;
  /** Which way the channel dial points, in clicks. */
  dial: number;
  time: number;
}

const rounded = <T extends Shape | Path>(p: T, w: number, h: number, r: number): T => {
  const x = -w / 2;
  const y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
};

export function createTelevision(canvas: HTMLCanvasElement, picture: HTMLCanvasElement, cat?: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = env.texture;
  pmrem.dispose();

  const key = new DirectionalLight('#fff1dd', 2.6);
  key.position.set(-3.5, 6, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  const box = key.shadow.camera;
  box.left = box.bottom = -4;
  box.right = box.top = 4;
  scene.add(key);
  // The picture lights the room a little.
  const spill = new PointLight('#7f8bff', 6, 7, 1.6);
  spill.position.set(SCREEN.x, 0, 2.2);

  const set = new Group();
  scene.add(set, spill);

  const plastic = new MeshPhysicalMaterial({ color: '#f3e6cc', roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const dark = new MeshPhysicalMaterial({ color: '#17130f', roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const chrome = new MeshStandardMaterial({ color: '#e8e8ea', roughness: 0.18, metalness: 1 });
  const red = new MeshPhysicalMaterial({ color: '#e5381c', roughness: 0.35, clearcoat: 0.8 });

  const add = (geometry: ConstructorParameters<typeof Mesh>[0], material: Material, x = 0, y = 0, z = 0, parent: Object3D = set) => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Cabinet, and the tube's bulge behind it.
  add(new RoundedBoxGeometry(4.4, 3.2, 1.5, 8, 0.36), plastic, 0, 0, -0.1);
  add(new RoundedBoxGeometry(3.3, 2.4, 1.2, 6, 0.42), dark, -0.1, 0, -1.2);
  for (const x of [-1.5, 1.5]) add(new CylinderGeometry(0.17, 0.12, 0.2, 32), dark, x, -1.66, 0.1);

  // Mask around the picture.
  const mask = rounded(new Shape(), SCREEN.w + 0.42, SCREEN.h + 0.42, 0.42);
  mask.holes.push(rounded(new Path(), SCREEN.w - 0.06, SCREEN.h - 0.06, 0.34));
  add(new ExtrudeGeometry(mask, { depth: 0.22, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 20 }), dark, SCREEN.x, SCREEN.y, 0.6);

  // The picture, on slightly curved glass.
  const texture = new CanvasTexture(picture);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const curve = new PlaneGeometry(SCREEN.w, SCREEN.h, 40, 30);
  const at = curve.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.05 - 0.032 * (at.getX(i) ** 2 + at.getY(i) ** 2));
  curve.computeVertexNormals();
  const tube = new ShaderMaterial({
    uniforms: { map: { value: texture }, time: { value: 0 }, power: { value: 0 }, near: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; uniform float time, power, near; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
      void main(){
        // Warming up: a dot, then a line, then a picture.
        vec2 size = vec2(smoothstep(0.0, 0.4, power), max(0.006, smoothstep(0.38, 1.0, power)));
        vec2 uv = (vUv - 0.5) / size + 0.5;
        float inside = step(abs(uv.x - 0.5), 0.5) * step(abs(uv.y - 0.5), 0.5) * step(0.001, power);
        float split = 0.0011 * (1.0 - near);
        vec3 c = vec3(texture2D(map, uv + vec2(split, 0.0)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(split, 0.0)).b);
        float line = 0.5 + 0.5 * sin(vUv.y * 788.0 * 1.6);
        c *= mix(0.86, 1.0, line);
        c *= 1.0 + 0.05 * sin(vUv.y * 9.0 - time * 2.3);
        c += (hash(floor(vUv * vec2(320.0, 246.0))) - 0.5) * 0.028;
        vec2 v = vUv - 0.5;
        c *= 1.0 - dot(v, v) * mix(0.75, 0.25, near);
        // Up close, the menu sits over the top of the picture. Give it something dark to sit on.
        c *= 1.0 - 0.72 * near * smoothstep(0.8, 0.94, vUv.y);
        c = mix(vec3(1.0, 0.98, 0.94) * 1.1, c * 1.12, smoothstep(0.55, 1.0, power));
        gl_FragColor = vec4(mix(vec3(0.012, 0.012, 0.018), c, inside), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const face = new Mesh(curve, tube);
  face.position.set(SCREEN.x, SCREEN.y, SCREEN.z - 0.05);
  set.add(face);
  const glass = new MeshPhysicalMaterial({ color: '#000', roughness: 0.06, transparent: true, opacity: 0.16, envMapIntensity: 2.4 });
  const pane = new Mesh(curve, glass);
  pane.position.copy(face.position);
  pane.position.z += 0.02;
  set.add(pane);

  // Controls.
  const panel = 1.6;
  const knob = (y: number, r: number) => {
    const g = new Group();
    g.position.set(panel, y, 0.66);
    set.add(g);
    const ring = add(new CylinderGeometry(r * 1.16, r * 1.2, 0.06, 56), chrome, 0, 0, 0, g);
    const cap = new Group();
    g.add(cap);
    const body = add(new CylinderGeometry(r * 0.9, r, 0.2, 48), dark, 0, 0, 0.1, cap);
    ring.rotation.x = body.rotation.x = Math.PI / 2;
    add(new BoxGeometry(r * 0.13, r * 0.72, 0.03), plastic, 0, r * 0.45, 0.2, cap);
    return cap;
  };
  const channelDial = knob(0.86, 0.33);
  const volume = knob(-0.02, 0.23);
  volume.rotation.z = 0.9;
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    const tick = add(new BoxGeometry(0.02, 0.07, 0.02), dark, panel + Math.sin(t) * 0.48, 0.86 + Math.cos(t) * 0.48, 0.655);
    tick.rotation.z = -t;
  }
  for (let i = 0; i < 7; i++) add(new RoundedBoxGeometry(0.78, 0.045, 0.03, 2, 0.015), dark, panel, -0.52 - i * 0.105, 0.655);
  const lamp = add(new SphereGeometry(0.045, 20, 12), red, panel + 0.33, 0.27, 0.66);

  // Rabbit ears.
  add(new RoundedBoxGeometry(0.95, 0.14, 0.5, 4, 0.06), dark, 0.72, 1.65, -0.25);
  for (const [x, lean, long] of [[0.46, 0.62, 2.25], [0.98, -0.36, 2.0]] as const) {
    const ear = new Group();
    ear.position.set(x, 1.7, -0.25);
    ear.rotation.set(-0.16, 0, lean);
    set.add(ear);
    add(new CylinderGeometry(0.014, 0.026, long, 12), chrome, 0, long / 2, 0, ear);
    add(new SphereGeometry(0.055, 20, 14), chrome, 0, long, 0, ear);
    add(new SphereGeometry(0.08, 20, 14), dark, 0, 0.02, 0, ear);
  }

  // The shadow it stands in.
  const blob = document.createElement('canvas');
  blob.width = blob.height = 128;
  const bg = blob.getContext('2d')!;
  const grad = bg.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(40,6,0,.62)');
  grad.addColorStop(0.55, 'rgba(40,6,0,.26)');
  grad.addColorStop(1, 'rgba(40,6,0,0)');
  bg.fillStyle = grad;
  bg.fillRect(0, 0, 128, 128);
  const ground = new MeshBasicMaterial({ map: new CanvasTexture(blob), transparent: true, depthWrite: false, toneMapped: false });
  const shadow = new Mesh(new PlaneGeometry(6.6, 3.6), ground);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.77, -0.1);
  set.add(shadow);

  // Cato, once she has got out.
  let catMap: CanvasTexture | null = null;
  let catMesh: Mesh | null = null;
  if (cat) {
    catMap = new CanvasTexture(cat);
    catMap.colorSpace = SRGBColorSpace;
    catMap.magFilter = catMap.minFilter = NearestFilter;
    catMap.generateMipmaps = false;
    const m = new MeshBasicMaterial({ map: catMap, transparent: true, alphaTest: 0.4, toneMapped: false });
    catMesh = new Mesh(new PlaneGeometry(1.56, 1.3), m);
    catMesh.position.set(-0.95, 1.6 + 0.65, 0.25);
    set.add(catMesh);
  }

  const from = new Vector3();
  const to = new Vector3();
  const edge = new Vector3();
  const size = new Vector2();
  const ray = new Raycaster();
  const full = { key: key.intensity, env: 0.62, spill: spill.intensity };

  return {
    /** `sharp` caps the pixels drawn per CSS pixel. */
    resize(w: number, h: number, sharp: number) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, sharp));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    repaint() {
      texture.needsUpdate = true;
    },
    repaintCat() {
      if (catMap) catMap.needsUpdate = true;
    },
    /** How far down the canvas the mask starts, 0 to 1. Above that line is room or cabinet, below it is picture. */
    top(): number {
      return (1 - edge.set(SCREEN.x, SCREEN.y + SCREEN.h / 2 + 0.2, 0.87).applyMatrix4(set.matrixWorld).project(camera).y) / 2;
    },
    /** What is under this point of the canvas (-1 to 1 both ways)? */
    hit(x: number, y: number): 'cat' | 'set' | null {
      ray.setFromCamera(size.set(x, y), camera);
      if (catMesh && ray.intersectObject(catMesh).length) return 'cat';
      return ray.intersectObject(set, true).some((i) => i.object !== shadow) ? 'set' : null;
    },
    render(look: Look, seat: Seat, dim = 0) {
      const z = look.zoom;
      const a = camera.aspect;
      const far = Math.max(3.2 / seat.tall, 4.7 / (seat.wide * a)) / VIEW;
      // Close enough that the mask is just out of frame on whichever side is tighter.
      const close = Math.min((SCREEN.h - 0.3) / VIEW, (SCREEN.w - 0.3) / (VIEW * a));
      // Equal scroll, equal change of scale: that is what makes a zoom feel like one move.
      const d = far * (close / far) ** z;
      const k = (far - d) / (far - close);
      from.set(-seat.x * far * VIEW * a, -seat.y * far * VIEW, 0);
      // On a phone only part of the picture fits. Make it the part with the cat.
      to.set(SCREEN.x + (a < 0.9 ? 0.4 : 0), SCREEN.y, 0);
      from.lerp(to, k);
      camera.position.set(from.x, from.y + (1 - k) * far * 0.05, d + SCREEN.z);
      camera.lookAt(from.x, from.y, 0);

      const loose = 1 - k;
      set.rotation.y = (seat.turn + look.px * 0.16) * loose;
      set.rotation.x = (0.03 + look.py * 0.07) * loose;
      channelDial.rotation.z = -look.dial * (Math.PI / 6);

      tube.uniforms.time.value = look.time % 1000;
      tube.uniforms.power.value = look.power;
      tube.uniforms.near.value = k;
      glass.opacity = 0.16 * loose + 0.001;
      const lit = 1 - dim;
      key.intensity = full.key * (0.05 + 0.95 * lit);
      scene.environmentIntensity = full.env * (0.1 + 0.9 * lit);
      spill.intensity = full.spill * Math.min(1, look.power) * (0.9 + 0.1 * Math.sin(look.time * 11));
      ground.opacity = 1 - 0.4 * dim;
      (lamp.material as MeshPhysicalMaterial).emissive.set(look.power > 0.05 ? '#ff2a10' : '#000');
      if (catMesh) {
        catMesh.rotation.y = -set.rotation.y;
        (catMesh.material as MeshBasicMaterial).color.setScalar(1 - 0.55 * dim);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat() as Material[]) m.dispose();
        }
      });
      texture.dispose();
      catMap?.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}

export type Television = ReturnType<typeof createTelevision>;
