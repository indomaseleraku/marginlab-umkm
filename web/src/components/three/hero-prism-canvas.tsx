"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createCardBackTexture, paintCardFaceCanvas, type CardFaceData } from "./card-texture";

export interface PillarRatios {
  needs: number;
  wants: number;
  savings: number;
}

interface DioramaSceneProps {
  pointerRef: React.MutableRefObject<{ x: number; y: number; dragX: number; dragY: number }>;
  cardData: CardFaceData;
  pillars: PillarRatios;
  pulseSeq: number;
  activePillarIdx: number;
}

interface SceneResources {
  frontCanvas: HTMLCanvasElement;
  frontTexture: THREE.CanvasTexture;
  backTexture: THREE.CanvasTexture;
  cardBody: RoundedBoxGeometry;
  facePlane: THREE.PlaneGeometry;
  plinth: RoundedBoxGeometry;
  pillar: RoundedBoxGeometry;
  coin: THREE.CylinderGeometry;
  orb: THREE.SphereGeometry;
}

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    return () => {
      scene.environment = null;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function FinancialDioramaScene({
  pointerRef,
  cardData,
  pillars,
  pulseSeq,
  activePillarIdx,
}: DioramaSceneProps) {
  const rigRef = useRef<THREE.Group>(null);
  const cardRef = useRef<THREE.Group>(null);
  const needsRef = useRef<THREE.Mesh>(null);
  const wantsRef = useRef<THREE.Mesh>(null);
  const savingsRef = useRef<THREE.Mesh>(null);
  const pulseOrbRef = useRef<THREE.Mesh>(null);
  const pulseProgressRef = useRef(1);
  const lastSeqRef = useRef(pulseSeq);

  // StrictMode-safe GPU resource lifecycle: allocate inside useEffect, dispose on unmount
  const [res, setRes] = useState<SceneResources | null>(null);

  useEffect(() => {
    const frontCanvas = document.createElement("canvas");
    frontCanvas.width = 1024;
    frontCanvas.height = 640;
    const frontTexture = new THREE.CanvasTexture(frontCanvas);
    frontTexture.colorSpace = THREE.SRGBColorSpace;
    frontTexture.anisotropy = 8;
    const backTexture = createCardBackTexture();

    const created: SceneResources = {
      frontCanvas,
      frontTexture,
      backTexture,
      cardBody: new RoundedBoxGeometry(3.45, 2.15, 0.09, 5, 0.09),
      facePlane: new THREE.PlaneGeometry(3.34, 2.04),
      plinth: new RoundedBoxGeometry(3.9, 0.12, 1.55, 4, 0.04),
      pillar: new RoundedBoxGeometry(0.56, 1.0, 0.56, 4, 0.07),
      coin: new THREE.CylinderGeometry(0.24, 0.24, 0.055, 28),
      orb: new THREE.SphereGeometry(0.11, 20, 20),
    };
    setRes(created);

    return () => {
      created.frontTexture.dispose();
      created.backTexture.dispose();
      created.cardBody.dispose();
      created.facePlane.dispose();
      created.plinth.dispose();
      created.pillar.dispose();
      created.coin.dispose();
      created.orb.dispose();
    };
  }, []);

  useEffect(() => {
    if (!res) return;
    paintCardFaceCanvas(res.frontCanvas, cardData);
    res.frontTexture.needsUpdate = true;
  }, [res, cardData]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const p = pointerRef.current;

    if (pulseSeq !== lastSeqRef.current) {
      lastSeqRef.current = pulseSeq;
      pulseProgressRef.current = 0;
    }

    if (rigRef.current) {
      const targetY = -0.22 + p.x * 0.36 + p.dragX;
      const targetX = 0.14 - p.y * 0.22 + p.dragY;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(rigRef.current.rotation.y, targetY, dt * 4.5);
      rigRef.current.rotation.x = THREE.MathUtils.lerp(rigRef.current.rotation.x, targetX, dt * 4.5);
    }

    if (cardRef.current) {
      cardRef.current.position.y = 0.42 + Math.sin(t * 1.5) * 0.065;
      cardRef.current.rotation.z = Math.sin(t * 0.9) * 0.022;
    }

    // Visual height floor strictly in 3D scaling (never inflates reported numeric percentages)
    const targetHeights = [
      Math.max(0.28, Math.min(1.45, 0.24 + pillars.needs * 1.55)),
      Math.max(0.28, Math.min(1.45, 0.24 + pillars.wants * 1.55)),
      Math.max(0.28, Math.min(1.45, 0.24 + pillars.savings * 1.55)),
    ];
    const refs = [needsRef.current, wantsRef.current, savingsRef.current];
    refs.forEach((mesh, idx) => {
      if (!mesh) return;
      const h = THREE.MathUtils.lerp(mesh.scale.y, targetHeights[idx], dt * 6);
      mesh.scale.y = h;
      mesh.position.y = -1.26 + h * 0.5;
    });

    if (pulseOrbRef.current) {
      if (pulseProgressRef.current < 1) {
        pulseProgressRef.current = Math.min(1, pulseProgressRef.current + dt * 1.9);
        const u = pulseProgressRef.current;
        const targetX = [-1.05, 0, 1.05][activePillarIdx] ?? 0;
        const x = THREE.MathUtils.lerp(0, targetX, u);
        const y = THREE.MathUtils.lerp(0.25, -0.65, u) + Math.sin(u * Math.PI) * 0.55;
        const z = THREE.MathUtils.lerp(0.55, -0.2, u);
        pulseOrbRef.current.position.set(x, y, z);
        pulseOrbRef.current.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI) * 1.25));
        pulseOrbRef.current.visible = true;
      } else {
        pulseOrbRef.current.visible = false;
      }
    }
  });

  if (!res) return null;

  const pillarConfigs = [
    { ref: needsRef, x: -1.05, color: "#059669", emissive: "#047857" },
    { ref: wantsRef, x: 0, color: "#0D9488", emissive: "#0F766E" },
    { ref: savingsRef, x: 1.05, color: "#0284C7", emissive: "#0369A1" },
  ];

  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={cardData.isDark ? 0.45 : 0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.45} color="#ffffff" />
      <pointLight position={[-3.5, 2, 3]} intensity={1.2} color="#10B981" />
      <pointLight position={[3.5, -1, 3]} intensity={1.0} color="#38BDF8" />

      <group ref={rigRef} position={[0, 0.12, 0]}>
        <group ref={cardRef} position={[0, 0.42, 0.55]}>
          <mesh geometry={res.cardBody}>
            <meshPhysicalMaterial
              color="#0F766E"
              metalness={0.78}
              roughness={0.22}
              clearcoat={1}
              clearcoatRoughness={0.14}
            />
          </mesh>
          <mesh geometry={res.facePlane} position={[0, 0, 0.048]}>
            <meshPhysicalMaterial
              map={res.frontTexture}
              roughness={0.22}
              metalness={0.12}
              clearcoat={0.85}
              clearcoatRoughness={0.16}
            />
          </mesh>
          <mesh geometry={res.facePlane} position={[0, 0, -0.048]} rotation={[0, Math.PI, 0]}>
            <meshPhysicalMaterial
              map={res.backTexture}
              roughness={0.28}
              metalness={0.18}
              clearcoat={0.6}
            />
          </mesh>
          <mesh
            geometry={res.coin}
            position={[1.92, 0.78, -0.18]}
            rotation={[Math.PI / 2, 0.25, -0.35]}
          >
            <meshStandardMaterial color="#F59E0B" metalness={0.88} roughness={0.18} />
          </mesh>
        </group>

        <mesh geometry={res.plinth} position={[0, -1.32, -0.25]}>
          <meshPhysicalMaterial
            color={cardData.isDark ? "#1E293B" : "#E0F2FE"}
            roughness={0.18}
            metalness={0.15}
            transparent
            opacity={0.78}
            clearcoat={0.9}
          />
        </mesh>

        {pillarConfigs.map((cfg, idx) => (
          <mesh
            key={cfg.x}
            ref={cfg.ref}
            geometry={res.pillar}
            position={[cfg.x, -0.8, -0.25]}
          >
            <meshPhysicalMaterial
              color={cfg.color}
              emissive={cfg.emissive}
              emissiveIntensity={activePillarIdx === idx ? 0.55 : 0.22}
              roughness={0.14}
              metalness={0.25}
              transparent
              opacity={0.92}
              clearcoat={1}
              clearcoatRoughness={0.1}
            />
          </mesh>
        ))}

        <mesh ref={pulseOrbRef} geometry={res.orb} visible={false}>
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={1.6}
            roughness={0.1}
          />
        </mesh>
      </group>
    </>
  );
}

interface HeroPrismCanvasProps {
  active: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number; dragX: number; dragY: number }>;
  cardData: CardFaceData;
  pillars: PillarRatios;
  pulseSeq: number;
  activePillarIdx: number;
  onContextLost: () => void;
}

export default function HeroPrismCanvas({
  active,
  pointerRef,
  cardData,
  pillars,
  pulseSeq,
  activePillarIdx,
  onContextLost,
}: HeroPrismCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.25, 5.75], fov: 37 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            onContextLost();
          },
          { once: true }
        );
      }}
      className="h-full w-full"
    >
      <FinancialDioramaScene
        pointerRef={pointerRef}
        cardData={cardData}
        pillars={pillars}
        pulseSeq={pulseSeq}
        activePillarIdx={activePillarIdx}
      />
    </Canvas>
  );
}
