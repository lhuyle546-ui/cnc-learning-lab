import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { MachineProfile } from "./machine";
import type { Position, SimulationStep } from "./gcode";

interface Props {
  profile: MachineProfile;
  steps: SimulationStep[];
  step: number;
  position: Position;
}

const SCALE = 0.01;
const MATERIALS = {
  frame: 0x53636b,
  rail: 0x9ba9ad,
  bed: 0x26343a,
  stock: 0x9ab84e,
  tool: 0xe5f36c,
  rapid: 0x91a8b2,
  cut: 0xd8f36a,
};

export function MachineScene({ profile, steps, step, position }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
    } catch {
      setFallback(true);
      return;
    }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111a20);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    camera.position.set(5.2, -6.8, 5.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.4;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI * 0.49;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.domElement.setAttribute("aria-label", "Mô hình máy phay CNC 3D; kéo để xoay, chụm để thu phóng");
    renderer.domElement.setAttribute("role", "img");
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdce9ee, 0x26343a, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, -5, 8);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x9dbbce, 0.8);
    fill.position.set(-5, 4, 3);
    scene.add(fill);
    const grid = new THREE.GridHelper(12, 24, 0x52636a, 0x293940);
    grid.position.z = -0.03;
    scene.add(grid);

    const model = new THREE.Group();
    scene.add(model);
    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;
    controlsRef.current = controls;
    modelRef.current = model;

    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);
    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return () => {
      observer.disconnect();
      controls.removeEventListener("change", render);
      controls.dispose();
      model.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      modelRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const model = modelRef.current;
    if (!scene || !renderer || !camera || !controls || !model) return;

    while (model.children.length) {
      const child = model.children.pop()!;
      child.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
    }

    const min = profile.travel.min;
    const max = profile.travel.max;
    const center = {
      x: (min.x + max.x) / 2,
      y: (min.y + max.y) / 2,
      z: (min.z + max.z) / 2,
    };
    const world = (p: Position) => new THREE.Vector3(
      (p.x - center.x) * SCALE,
      (p.y - center.y) * SCALE,
      (p.z - center.z) * SCALE,
    );
    const sizeX = Math.max(0.2, (max.x - min.x) * SCALE);
    const sizeY = Math.max(0.2, (max.y - min.y) * SCALE);
    const sizeZ = Math.max(0.2, (max.z - min.z) * SCALE);
    const mat = (color: number, metalness = 0.25, roughness = 0.55) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const addBox = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
      mesh.position.set(x, y, z);
      model.add(mesh);
      return mesh;
    };

    const baseZ = -sizeZ / 2 - 0.16;
    addBox(0, 0, baseZ, sizeX + 0.48, sizeY + 0.48, 0.22, mat(MATERIALS.frame));
    addBox(0, 0, baseZ + 0.15, sizeX * 0.9, sizeY * 0.88, 0.12, mat(MATERIALS.bed));
    for (const y of [-sizeY * 0.36, sizeY * 0.36]) {
      addBox(0, y, baseZ + 0.27, sizeX * 0.86, 0.055, 0.055, mat(MATERIALS.rail, 0.75, 0.25));
    }
    const gantryZ = sizeZ * 0.36;
    for (const x of [-sizeX * 0.43, sizeX * 0.43]) {
      addBox(x, 0, gantryZ * 0.5, 0.16, sizeY + 0.36, gantryZ, mat(MATERIALS.frame));
      addBox(x, 0, gantryZ, 0.23, sizeY + 0.42, 0.16, mat(MATERIALS.rail, 0.7, 0.3));
    }
    addBox(0, 0, gantryZ, sizeX + 0.5, 0.22, 0.2, mat(MATERIALS.frame));
    addBox(0, 0, gantryZ - 0.16, sizeX * 0.18, 0.32, 0.3, mat(MATERIALS.rail));
    const head = addBox(0, 0, gantryZ - 0.42, sizeX * 0.11, 0.28, 0.38, mat(MATERIALS.frame));
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.42, 12), mat(MATERIALS.rail, 0.7, 0.28));
    spindle.position.set(0, 0, gantryZ - 0.78);
    model.add(spindle);
    const tool = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.008, 0.34, 8), mat(MATERIALS.tool, 0.55, 0.3));
    tool.position.set(0, 0, gantryZ - 1.16);
    model.add(tool);

    const stockCenter: Position = {
      x: profile.workZero.x + profile.stock.x / 2,
      y: profile.workZero.y + profile.stock.y / 2,
      z: profile.workZero.z - profile.stock.z / 2,
    };
    const stockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(profile.stock.x * SCALE, profile.stock.y * SCALE, profile.stock.z * SCALE),
      new THREE.MeshStandardMaterial({ color: MATERIALS.stock, transparent: true, opacity: 0.82, metalness: 0.05, roughness: 0.72 }),
    );
    stockMesh.position.copy(world(stockCenter));
    model.add(stockMesh);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(stockMesh.geometry),
      new THREE.LineBasicMaterial({ color: 0xd8f36a }),
    );
    edges.position.copy(stockMesh.position);
    model.add(edges);

    // Render each accepted move separately so rapid travel and cutting are visually distinct.
    const visibleSteps = steps.slice(0, step).filter((item) => item.accepted && item.block.motion);
    for (const item of visibleSteps) {
      if (item.from.x === item.to.x && item.from.y === item.to.y && item.from.z === item.to.z) continue;
      const points = [world(item.from), world(item.to)];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      if (item.block.motion === "G0") {
        const rapid = new THREE.Line(
          geometry,
          new THREE.LineDashedMaterial({ color: MATERIALS.rapid, dashSize: 0.11, gapSize: 0.07, linewidth: 1 }),
        );
        rapid.computeLineDistances();
        model.add(rapid);
      } else {
        model.add(new THREE.Line(
          geometry,
          new THREE.LineBasicMaterial({ color: MATERIALS.cut }),
        ));
      }
    }

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(MATERIALS.tool, 0.3, 0.35));
    tip.position.copy(world(position));
    model.add(tip);
    head.position.x = world(position).x;
    head.position.y = world(position).y;
    head.position.z = world(position).z + 0.48;
    spindle.position.x = world(position).x;
    spindle.position.y = world(position).y;
    spindle.position.z = world(position).z + 0.12;
    tool.position.x = world(position).x;
    tool.position.y = world(position).y;
    tool.position.z = world(position).z - 0.26;

    const maxDimension = Math.max(sizeX, sizeY, sizeZ + 0.7);
    if (!camera.userData.hasInitialFit) {
      controls.target.set(0, 0, 0);
      camera.position.set(maxDimension * 1.25, -maxDimension * 1.65, maxDimension * 1.2);
      camera.near = 0.05;
      camera.far = 100;
      camera.updateProjectionMatrix();
      camera.userData.hasInitialFit = true;
    }
    controls.update();
    renderer.render(scene, camera);
  }, [profile, steps, step, position]);

  return <div className="scene-shell">
    <div className="scene-toolbar"><span>3D MACHINE VIEW</span><span>G0 NÉT ĐỨT · G1 NÉT LIỀN</span></div>
    <div className="scene-canvas" ref={hostRef}>
      {fallback && <div className="webgl-fallback">Thiết bị hoặc trình duyệt chưa hỗ trợ WebGL. Bạn vẫn có thể dùng bản xem đường chạy dao 2D bên dưới.</div>}
    </div>
    <div className="scene-footnote">Mô hình khái niệm · tỷ lệ minh họa · không dùng để điều khiển máy thật</div>
  </div>;
}
