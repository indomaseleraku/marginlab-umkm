"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface ScoreRingSceneProps {
  score: number;
  isDark: boolean;
}

function RingEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const target = pmrem.fromScene(env, 0.04);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function RingMesh({ score, isDark }: ScoreRingSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [geoms, setGeoms] = useState<{
    track: THREE.TorusGeometry;
    active: THREE.TorusGeometry;
    core: THREE.CylinderGeometry;
  } | null>(null);

  const clampedArc = Math.max(0.15, Math.min(1, score / 100)) * Math.PI * 2;

  useEffect(() => {
    const track = new THREE.TorusGeometry(1.55, 0.14, 20, 72);
    const active = new THREE.TorusGeometry(1.55, 0.18, 24, 72, clampedArc);
    const core = new THREE.CylinderGeometry(1.05, 1.05, 0.12, 48);
    setGeoms({ track, active, core });
    return () => {
      track.dispose();
      active.dispose();
      core.dispose();
    };
  }, [clampedArc]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.7) * 0.28;
    groupRef.current.rotation.x = 0.2 + Math.cos(t * 0.5) * 0.08;
  });

  if (!geoms) return null;

  const toneColor = score >= 75 ? "#10B981" : score >= 45 ? "#F59E0B" : "#F43F5E";
  const emissiveColor = score >= 75 ? "#047857" : score >= 45 ? "#B45309" : "#BE123C";

  return (
    <>
      <RingEnvironment />
      <ambientLight intensity={isDark ? 0.45 : 0.7} />
      <directionalLight position={[3, 5, 5]} intensity={1.4} />
      <group ref={groupRef}>
        <mesh geometry={geoms.track}>
          <meshPhysicalMaterial
            color={isDark ? "#27272A" : "#CBD5E1"}
            roughness={0.3}
            metalness={0.2}
            transparent
            opacity={0.55}
          />
        </mesh>
        <mesh geometry={geoms.active} rotation={[0, 0, Math.PI / 2]}>
          <meshPhysicalMaterial
            color={toneColor}
            emissive={emissiveColor}
            emissiveIntensity={0.45}
            roughness={0.14}
            metalness={0.45}
            clearcoat={1}
          />
        </mesh>
        <mesh geometry={geoms.core} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]}>
          <meshPhysicalMaterial
            color={isDark ? "#18181B" : "#F0FDFA"}
            roughness={0.2}
            metalness={0.1}
            transparent
            opacity={0.78}
            clearcoat={0.9}
          />
        </mesh>
      </group>
    </>
  );
}

interface ScoreRing3DProps {
  score: number;
  isDark: boolean;
  onContextLost: () => void;
}

export default function ScoreRing3D({ score, isDark, onContextLost }: ScoreRing3DProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 4.9], fov: 38 }}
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
      <RingMesh score={score} isDark={isDark} />
    </Canvas>
  );
}
