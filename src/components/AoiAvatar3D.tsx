'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { TutorScenario } from '@/lib/avatar';
import type { AvatarMode, AoiSpeechProgress } from '@/lib/avatar-ui';
import { mouthShapeAt, type MouthShape } from '@/lib/lip-sync';

interface AvatarProps {
  mode: AvatarMode;
  scenario: TutorScenario;
  speech: AoiSpeechProgress | null;
  onUnavailable: () => void;
}

interface ScenarioStyle {
  wall: string;
  floor: string;
  light: string;
}

const STYLE: ScenarioStyle = {
  wall: '#f4e4d1',
  floor: '#d8ad72',
  light: '#ffd8b0',
};

const MOUTH_TARGET: Record<MouthShape, { x: number; y: number; teeth: number }> = {
  closed: { x: 0.72, y: 0.05, teeth: 0 },
  a: { x: 0.95, y: 0.78, teeth: 0.55 },
  i: { x: 1.1, y: 0.34, teeth: 0.85 },
  u: { x: 0.5, y: 0.5, teeth: 0.12 },
  e: { x: 0.92, y: 0.55, teeth: 0.72 },
  o: { x: 0.68, y: 0.7, teeth: 0.18 },
};

function material(color: string, roughness = 0.62, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function physicalMaterial(color: string, roughness = 0.58) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.7,
  });
}

function basicMaterial(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
}

function mesh(
  geometry: THREE.BufferGeometry,
  mat: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
  rotation: [number, number, number] = [0, 0, 0],
) {
  const result = new THREE.Mesh(geometry, mat);
  result.position.set(...position);
  result.scale.set(...scale);
  result.rotation.set(...rotation);
  return result;
}

function sphere(
  radius: number,
  color: string,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
) {
  return mesh(new THREE.SphereGeometry(radius, 32, 18), material(color), position, scale);
}

function sphereWithMaterial(
  radius: number,
  mat: THREE.Material,
  position: [number, number, number],
  scale: [number, number, number] = [1, 1, 1],
) {
  return mesh(new THREE.SphereGeometry(radius, 36, 24), mat, position, scale);
}

function box(
  size: [number, number, number],
  color: string,
  position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0],
) {
  return mesh(new THREE.BoxGeometry(...size), material(color), position, [1, 1, 1], rotation);
}

function capsule(
  radius: number,
  length: number,
  color: string,
  position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1],
) {
  return mesh(new THREE.CapsuleGeometry(radius, length, 8, 20), material(color), position, scale, rotation);
}

function cylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  color: string,
  position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0],
) {
  return mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 28),
    material(color),
    position,
    [1, 1, 1],
    rotation,
  );
}

function addEnvironment(scene: THREE.Scene, style: ScenarioStyle) {
  const environment = new THREE.Group();

  environment.add(mesh(new THREE.PlaneGeometry(6, 5), material(style.wall), [0, 0, -1.8]));
  environment.add(
    mesh(new THREE.PlaneGeometry(6, 4), material(style.floor), [0, -2.15, 0.3], [1, 1, 1], [-Math.PI / 2, 0, 0]),
  );
  environment.add(
    mesh(
      new THREE.CircleGeometry(1.45, 48),
      basicMaterial('#3f2b22', 0.14),
      [0, -2.12, 0.45],
      [1, 0.42, 1],
      [-Math.PI / 2, 0, 0],
    ),
  );
  for (const x of [-1.05, 1.05]) {
    environment.add(cylinder(0.07, 0.09, 2.45, '#b63b2c', [x, -0.55, -0.9]));
  }
  environment.add(box([2.55, 0.14, 0.12], '#b63b2c', [0, 0.72, -0.9]));
  environment.add(box([2.1, 0.12, 0.1], '#d9a441', [0, 0.98, -0.9]));

  scene.add(environment);
}

function addAvatar(scene: THREE.Scene) {
  const avatar = new THREE.Group();
  avatar.position.set(0, -0.12, 0.48);
  avatar.rotation.y = -0.045;
  avatar.scale.setScalar(1.75);

  const skin = physicalMaterial('#e8a982', 0.56);
  const portrait = new THREE.Group();

  const portraitMaterial = new THREE.MeshBasicMaterial({ color: '#f6e7d7' });
  const portraitFace = mesh(new THREE.PlaneGeometry(1.7, 2.054), portraitMaterial, [0, 0, 0.03]);
  portrait.add(portraitFace);
  new THREE.TextureLoader().load('/images/aoi.png', (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.repeat.set(1, 0.9043);
    texture.offset.set(0, 0.0957);
    portraitMaterial.map = texture;
    portraitMaterial.needsUpdate = true;
  });

  const leftEye = new THREE.Group();
  leftEye.position.set(-0.24, 0.11, 0.085);
  const rightEye = new THREE.Group();
  rightEye.position.set(0.24, 0.11, 0.085);
  for (const [lid, direction] of [
    [leftEye, -1],
    [rightEye, 1],
  ] as const) {
    lid.add(sphereWithMaterial(0.105, skin, [0, 0, 0], [1.35, 1.1, 0.12]));
    lid.add(capsule(0.009, 0.16, '#3a211c', [direction * -0.004, -0.005, 0.028], [0, 0, Math.PI / 2 - direction * 0.08], [1, 1, 0.4]));
    lid.scale.y = 0.001;
    lid.visible = false;
    portrait.add(lid);
  }

  const mouth = new THREE.Group();
  mouth.position.set(0, -0.316, 0.095);
  const mouthCavity = sphere(0.115, '#542029', [0, -0.01, 0], [0.65, 0.16, 0.14]);
  mouthCavity.material = new THREE.MeshStandardMaterial({ color: '#542029', roughness: 0.8, transparent: true, opacity: 0 });
  const upperLip = new THREE.Group();
  upperLip.position.set(0, 0.015, 0.05);
  upperLip.add(capsule(0.014, 0.075, '#a9433f', [-0.043, 0, 0], [0, 0, Math.PI / 2 - 0.22], [1, 1, 0.4]));
  upperLip.add(capsule(0.014, 0.075, '#a9433f', [0.043, 0, 0], [0, 0, Math.PI / 2 + 0.22], [1, 1, 0.4]));
  const lowerLip = capsule(0.017, 0.145, '#b9514a', [0, -0.021, 0.047], [0, 0, Math.PI / 2], [1, 1, 0.45]);
  const teeth = box([0.105, 0.032, 0.018], '#fff8f0', [0, 0.009, 0.06]);
  teeth.material = new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.4, transparent: true, opacity: 0 });
  mouth.add(mouthCavity, upperLip, lowerLip, teeth);
  portrait.add(mouth);

  avatar.add(portrait);
  scene.add(avatar);

  return {
    avatar,
    body: portrait,
    head: portrait,
    leftEye,
    rightEye,
    mouthCavity,
    upperLip,
    lowerLip,
    teeth,
  };
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const meshMaterial = object.material;
    if (Array.isArray(meshMaterial)) meshMaterial.forEach((m) => m.dispose());
    else {
      meshMaterial.dispose();
      const mapped = meshMaterial as THREE.MeshStandardMaterial;
      mapped.map?.dispose();
    }
  });
}

export function AoiAvatar3D({ mode, speech, onUnavailable }: AvatarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestRef = useRef({ mode, speech });

  useEffect(() => {
    latestRef.current = { mode, speech };
  }, [mode, speech]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const style = STYLE;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      onUnavailable();
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.05, 6.4);
    camera.lookAt(0, -0.15, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene.add(new THREE.AmbientLight('#fff7ee', 1.65));
    const keyLight = new THREE.DirectionalLight(style.light, 2.1);
    keyLight.position.set(2.4, 3.5, 4);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#dfefff', 0.75);
    fillLight.position.set(-2.5, 1.2, 3.2);
    scene.add(fillLight);

    addEnvironment(scene, style);
    const rig = addAvatar(scene);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    let frame = 0;
    const clock = new THREE.Clock();
    const mouthScale = new THREE.Vector3(0.72, 0.05, 0.65);
    const eyeScale = { value: 0 };

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const current = latestRef.current;
      const shape = current.mode === 'speaking' ? mouthShapeAt(current.speech?.text ?? '', current.speech?.charIndex ?? -1) : 'closed';
      const target = MOUTH_TARGET[shape];

      mouthScale.x += (target.x - mouthScale.x) * 0.34;
      mouthScale.y += (target.y - mouthScale.y) * 0.34;
      const cavityScaleY = Math.max(0.025, Math.min(0.38, mouthScale.y * 0.82));
      rig.mouthCavity.scale.set(Math.max(0.04, mouthScale.x * 0.68), cavityScaleY, 0.18);
      rig.mouthCavity.position.y = 0.045 - cavityScaleY * 0.115;
      (rig.mouthCavity.material as THREE.MeshStandardMaterial).opacity = Math.min(1, mouthScale.y * 1.45);
      rig.upperLip.position.y = 0.014 + mouthScale.y * 0.01;
      rig.upperLip.scale.set(Math.max(0.62, mouthScale.x), Math.max(0.72, 0.9 - mouthScale.y * 0.12), 1);
      rig.lowerLip.position.y = -0.02 - mouthScale.y * 0.028;
      rig.lowerLip.scale.set(Math.max(0.66, mouthScale.x * 0.98), Math.max(0.58, 0.78 + mouthScale.y * 0.1), 1);
      const teethMaterial = rig.teeth.material as THREE.MeshStandardMaterial;
      teethMaterial.opacity += (target.teeth - teethMaterial.opacity) * 0.3;
      rig.teeth.scale.set(Math.max(0.65, mouthScale.x), Math.max(0.55, mouthScale.y), 1);

      const blinkPhase = (elapsed + 1.25) % 5.2;
      const blink = blinkPhase < 0.18 ? Math.sin((blinkPhase / 0.18) * Math.PI) : 0;
      eyeScale.value += (blink - eyeScale.value) * 0.45;
      rig.leftEye.visible = eyeScale.value > 0.04;
      rig.rightEye.visible = eyeScale.value > 0.04;
      rig.leftEye.scale.y = Math.max(0.001, eyeScale.value);
      rig.rightEye.scale.y = Math.max(0.001, eyeScale.value);

      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      disposeObject(scene);
      renderer.dispose();
    };
  }, [onUnavailable]);

  return (
    <div ref={containerRef} className="relative h-64 w-48 shrink-0 overflow-hidden rounded-[2rem] bg-cream  sm:w-60" role="img" aria-label="3D avatar of Aoi, your Japanese tutor">
      <canvas ref={canvasRef} className="h-full w-full rounded-[1.35rem]" />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 rounded-[2rem] border-2 transition-colors duration-300 ${
          mode === 'listening'
            ? 'border-vermilion/50'
            : mode === 'speaking'
              ? 'border-matcha/50'
              : mode === 'thinking'
                ? 'border-indigo/40'
                : 'border-white/60'
        }`}
      />
    </div>
  );
}
