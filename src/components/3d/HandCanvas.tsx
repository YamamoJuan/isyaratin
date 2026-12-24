"use client";

import React, { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { CameraPreset, HandPose } from "@/types";
import { StylizedHand } from "./StylizedHand";

interface HandCanvasProps {
  pose: HandPose;
  interactive?: boolean;
  pointerParallax?: boolean;
  showLandmarks?: boolean;
  cameraPreset?: CameraPreset;
  resetTrigger?: number;
  reducedMotion?: boolean;
  handScale?: number;
}

const CAMERA_PRESETS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0.22, 6.25],
  "three-quarter": [2.75, 0.72, 5.95],
  side: [5.7, 0.22, 1.35],
  top: [0.3, 5.5, 2.75],
};

function CameraRig({
  preset,
  resetTrigger,
  controlsRef,
  reducedMotion,
}: {
  preset: CameraPreset;
  resetTrigger: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const targetPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[preset]));
  const targetLookAt = useRef(new THREE.Vector3(0, 0.24, 0));

  useEffect(() => {
    targetPos.current.set(...CAMERA_PRESETS[preset]);
    isAnimating.current = true;
  }, [preset, resetTrigger]);

  useFrame((_, delta) => {
    if (!isAnimating.current) return;
    const dt = Math.min(delta, 0.05);
    const speed = reducedMotion ? 20 : 5.5;

    camera.position.lerp(targetPos.current, 1 - Math.exp(-speed * dt));
    if (controlsRef.current) {
      controlsRef.current.target.lerp(
        targetLookAt.current,
        1 - Math.exp(-speed * dt)
      );
      controlsRef.current.update();
    } else {
      camera.lookAt(targetLookAt.current);
    }

    if (camera.position.distanceTo(targetPos.current) < 0.02) {
      isAnimating.current = false;
    }
  });

  return null;
}

export default function HandCanvas({
  pose,
  interactive = true,
  pointerParallax = false,
  showLandmarks = false,
  cameraPreset = "three-quarter",
  resetTrigger = 0,
  reducedMotion = false,
  handScale = 1,
}: HandCanvasProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: CAMERA_PRESETS[cameraPreset], fov: 36, near: 0.1, far: 50 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="h-full w-full touch-pan-y"
    >
      {/* Studio three-point lighting */}
      <ambientLight intensity={0.48} color="#FFFBF4" />
      <directionalLight
        position={[4, 6, 5]}
        intensity={1.35}
        color="#FFF7EB"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-5, 3, -3]}
        intensity={0.85}
        color="#5277FF"
      />
      <pointLight position={[0, -2.5, 3]} intensity={0.45} color="#FFE5D4" />

      {/* Offline procedural studio HDRI */}
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFFFFF"
          position={[0, 5, 3]}
          rotation={[Math.PI / 3, 0, 0]}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="circle"
          intensity={1.8}
          color="#BBD9FF"
          position={[-5, 2, 1]}
          rotation={[0, Math.PI / 2, 0]}
          scale={4}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#FFD6BF"
          position={[5, -1, 2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[4, 4, 1]}
        />
      </Environment>

      <StylizedHand
        pose={pose}
        pointerParallax={pointerParallax}
        showLandmarks={showLandmarks}
        reducedMotion={reducedMotion}
        scale={handScale}
      />

      <ContactShadows
        position={[0, -1.8, 0]}
        opacity={0.28}
        scale={7}
        blur={2.4}
        far={3.5}
        color="#1F2A56"
      />

      <CameraRig
        preset={cameraPreset}
        resetTrigger={resetTrigger}
        controlsRef={controlsRef}
        reducedMotion={reducedMotion}
      />

      {interactive && (
        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableZoom={true}
          minDistance={3.1}
          maxDistance={7.2}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={(Math.PI * 5) / 6}
          dampingFactor={0.07}
          enableDamping
        />
      )}
    </Canvas>
  );
}
