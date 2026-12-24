"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { FingerName, HandPose } from "@/types";

interface StylizedHandProps {
  pose: HandPose;
  pointerParallax?: boolean;
  showLandmarks?: boolean;
  reducedMotion?: boolean;
  scale?: number;
}

const ACCENT_HEX: Record<NonNullable<HandPose["accentColor"]>, string> = {
  cobalt: "#3155E7",
  tangerine: "#F06B3B",
  lime: "#7DA822",
  lavender: "#7A63D8",
};

const BASE_CERAMIC = new THREE.Color("#EFECE4");
const JOINT_CERAMIC = new THREE.Color("#E5E1D6");

interface FingerConfig {
  name: Exclude<FingerName, "thumb">;
  basePos: [number, number, number];
  lengths: [number, number, number];
  radii: [number, number, number];
}

const FINGER_CONFIGS: FingerConfig[] = [
  {
    name: "index",
    basePos: [-0.46, 0.84, 0.02],
    lengths: [0.54, 0.36, 0.27],
    radii: [0.118, 0.102, 0.086],
  },
  {
    name: "middle",
    basePos: [-0.15, 0.89, 0.03],
    lengths: [0.6, 0.4, 0.29],
    radii: [0.122, 0.105, 0.088],
  },
  {
    name: "ring",
    basePos: [0.16, 0.84, 0.02],
    lengths: [0.54, 0.36, 0.27],
    radii: [0.115, 0.098, 0.082],
  },
  {
    name: "pinky",
    basePos: [0.45, 0.72, 0.0],
    lengths: [0.42, 0.29, 0.23],
    radii: [0.098, 0.084, 0.072],
  },
];

function createPalmGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Organic rounded palm silhouette centered around (0, 0.25)
  shape.moveTo(-0.46, -0.58);
  shape.bezierCurveTo(-0.66, -0.45, -0.74, 0.05, -0.62, 0.66);
  shape.bezierCurveTo(-0.56, 0.86, -0.32, 0.92, -0.14, 0.92);
  shape.bezierCurveTo(0.14, 0.92, 0.42, 0.86, 0.56, 0.68);
  shape.bezierCurveTo(0.66, 0.48, 0.62, -0.12, 0.48, -0.56);
  shape.bezierCurveTo(0.34, -0.72, -0.32, -0.72, -0.46, -0.58);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 10,
    curveSegments: 24,
  });
  geom.translate(0, 0, -0.09);
  geom.computeVertexNormals();
  return geom;
}

interface PhalanxMeshProps {
  length: number;
  radiusBottom: number;
  radiusTop: number;
  material: THREE.MeshPhysicalMaterial;
  isTip?: boolean;
}

function PhalanxMesh({
  length,
  radiusBottom,
  radiusTop,
  material,
  isTip = false,
}: PhalanxMeshProps) {
  return (
    <group>
      {/* Knuckle joint sphere */}
      <mesh material={material} castShadow receiveShadow>
        <sphereGeometry args={[radiusBottom * 1.03, 20, 20]} />
      </mesh>
      {/* Tapered segment body */}
      <mesh
        position={[0, length / 2, 0]}
        material={material}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[radiusTop, radiusBottom, length, 20]} />
      </mesh>
      {/* Rounded fingertip */}
      {isTip && (
        <mesh
          position={[0, length, 0]}
          material={material}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[radiusTop * 0.98, 20, 20]} />
        </mesh>
      )}
    </group>
  );
}

export function StylizedHand({
  pose,
  pointerParallax = false,
  showLandmarks = false,
  reducedMotion = false,
  scale = 1,
}: StylizedHandProps) {
  const rootRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);

  // Finger joint refs
  const thumbCmcRef = useRef<THREE.Group>(null);
  const thumbMcpRef = useRef<THREE.Group>(null);
  const thumbIpRef = useRef<THREE.Group>(null);

  const fingerRefs = useRef<
    Record<
      Exclude<FingerName, "thumb">,
      {
        mcp: THREE.Group | null;
        pip: THREE.Group | null;
        dip: THREE.Group | null;
      }
    >
  >({
    index: { mcp: null, pip: null, dip: null },
    middle: { mcp: null, pip: null, dip: null },
    ring: { mcp: null, pip: null, dip: null },
    pinky: { mcp: null, pip: null, dip: null },
  });

  const palmGeometry = useMemo(() => createPalmGeometry(), []);

  // Shared materials with per-finger color interpolation
  const palmMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: BASE_CERAMIC.clone(),
        roughness: 0.36,
        metalness: 0.03,
        clearcoat: 0.14,
        clearcoatRoughness: 0.42,
        sheen: 0.35,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color("#BBD9FF"),
      }),
    []
  );

  const cuffMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#141726"),
        roughness: 0.32,
        metalness: 0.12,
        clearcoat: 0.25,
      }),
    []
  );

  const accentRingMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#3155E7"),
        roughness: 0.25,
        metalness: 0.15,
        emissive: new THREE.Color("#3155E7"),
        emissiveIntensity: 0.25,
      }),
    []
  );

  const fingerMaterials = useMemo(() => {
    const createMat = () =>
      new THREE.MeshPhysicalMaterial({
        color: BASE_CERAMIC.clone(),
        roughness: 0.34,
        metalness: 0.03,
        clearcoat: 0.18,
        clearcoatRoughness: 0.36,
        sheen: 0.4,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color("#BBD9FF"),
      });

    return {
      thumb: createMat(),
      index: createMat(),
      middle: createMat(),
      ring: createMat(),
      pinky: createMat(),
    };
  }, []);

  const landmarkMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#3155E7"),
        emissive: new THREE.Color("#5277FF"),
        emissiveIntensity: 0.7,
        roughness: 0.2,
      }),
    []
  );

  const targetAccentColor = useMemo(
    () => new THREE.Color(ACCENT_HEX[pose.accentColor ?? "cobalt"]),
    [pose.accentColor]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = reducedMotion ? 24 : 7.5;

    // Gentle breathing float & optional pointer parallax
    if (rootRef.current) {
      const t = state.clock.elapsedTime;
      const baseY = -0.52;
      const targetFloatY = reducedMotion ? baseY : baseY + Math.sin(t * 1.45) * 0.045;
      rootRef.current.position.y = THREE.MathUtils.damp(
        rootRef.current.position.y,
        targetFloatY,
        4,
        dt
      );

      if (pointerParallax && !reducedMotion) {
        const targetRotY = state.pointer.x * 0.28;
        const targetRotX = -state.pointer.y * 0.16;
        rootRef.current.rotation.y = THREE.MathUtils.damp(
          rootRef.current.rotation.y,
          targetRotY,
          4.5,
          dt
        );
        rootRef.current.rotation.x = THREE.MathUtils.damp(
          rootRef.current.rotation.x,
          targetRotX,
          4.5,
          dt
        );
      } else {
        rootRef.current.rotation.y = THREE.MathUtils.damp(
          rootRef.current.rotation.y,
          0,
          5,
          dt
        );
        rootRef.current.rotation.x = THREE.MathUtils.damp(
          rootRef.current.rotation.x,
          0,
          5,
          dt
        );
      }
    }

    // Wrist orientation
    if (wristRef.current) {
      wristRef.current.rotation.x = THREE.MathUtils.damp(
        wristRef.current.rotation.x,
        pose.wrist[0],
        speed,
        dt
      );
      wristRef.current.rotation.y = THREE.MathUtils.damp(
        wristRef.current.rotation.y,
        pose.wrist[1],
        speed,
        dt
      );
      wristRef.current.rotation.z = THREE.MathUtils.damp(
        wristRef.current.rotation.z,
        pose.wrist[2],
        speed,
        dt
      );
    }

    // Thumb articulation
    if (thumbCmcRef.current && thumbMcpRef.current && thumbIpRef.current) {
      thumbCmcRef.current.rotation.y = THREE.MathUtils.damp(
        thumbCmcRef.current.rotation.y,
        pose.thumb.cmcY,
        speed,
        dt
      );
      thumbCmcRef.current.rotation.z = THREE.MathUtils.damp(
        thumbCmcRef.current.rotation.z,
        0.52 + pose.thumb.cmcZ,
        speed,
        dt
      );
      thumbMcpRef.current.rotation.x = THREE.MathUtils.damp(
        thumbMcpRef.current.rotation.x,
        pose.thumb.mcp,
        speed,
        dt
      );
      thumbIpRef.current.rotation.x = THREE.MathUtils.damp(
        thumbIpRef.current.rotation.x,
        pose.thumb.ip,
        speed,
        dt
      );
    }

    // Four fingers articulation
    for (const cfg of FINGER_CONFIGS) {
      const joints = fingerRefs.current[cfg.name];
      const target = pose[cfg.name];
      if (joints.mcp) {
        joints.mcp.rotation.x = THREE.MathUtils.damp(
          joints.mcp.rotation.x,
          target.mcp,
          speed,
          dt
        );
        joints.mcp.rotation.z = THREE.MathUtils.damp(
          joints.mcp.rotation.z,
          target.splay,
          speed,
          dt
        );
      }
      if (joints.pip) {
        joints.pip.rotation.x = THREE.MathUtils.damp(
          joints.pip.rotation.x,
          target.pip,
          speed,
          dt
        );
      }
      if (joints.dip) {
        joints.dip.rotation.x = THREE.MathUtils.damp(
          joints.dip.rotation.x,
          target.dip,
          speed,
          dt
        );
      }
    }

    // Smooth material color highlight transitions
    const allFingers: FingerName[] = ["thumb", "index", "middle", "ring", "pinky"];
    for (const finger of allFingers) {
      const mat = fingerMaterials[finger];
      const isHighlighted = pose.highlightedFingers.includes(finger);
      const targetColor = isHighlighted ? targetAccentColor : BASE_CERAMIC;
      mat.color.lerp(targetColor, Math.min(1, dt * 6));
      mat.emissive.lerp(
        isHighlighted ? targetAccentColor : JOINT_CERAMIC,
        Math.min(1, dt * 6)
      );
      mat.emissiveIntensity = THREE.MathUtils.damp(
        mat.emissiveIntensity,
        isHighlighted ? 0.14 : 0.0,
        6,
        dt
      );
    }

    accentRingMaterial.color.lerp(targetAccentColor, Math.min(1, dt * 6));
    accentRingMaterial.emissive.lerp(targetAccentColor, Math.min(1, dt * 6));
  });

  return (
    <group ref={rootRef} scale={scale} position={[0, -0.68, 0]}>
      <group ref={wristRef}>
        {/* Forearm / Wrist sculptural cuff */}
        <group position={[0, -0.92, 0]}>
          <mesh material={palmMaterial} castShadow receiveShadow>
            <cylinderGeometry args={[0.37, 0.34, 0.52, 28]} />
          </mesh>
          <mesh
            position={[0, -0.26, 0]}
            material={cuffMaterial}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.365, 0.355, 0.16, 28]} />
          </mesh>
          <mesh
            position={[0, -0.17, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={accentRingMaterial}
          >
            <torusGeometry args={[0.365, 0.022, 16, 48]} />
          </mesh>
          {showLandmarks && (
            <mesh position={[0, 0.16, 0.22]} material={landmarkMaterial}>
              <sphereGeometry args={[0.048, 16, 16]} />
            </mesh>
          )}
        </group>

        {/* Sculpted Palm */}
        <mesh
          geometry={palmGeometry}
          material={palmMaterial}
          castShadow
          receiveShadow
        />

        {/* Subtle Thenar Eminence (thumb muscle pad) */}
        <mesh
          position={[-0.4, -0.12, 0.12]}
          rotation={[0.15, 0.2, 0.35]}
          scale={[0.85, 1.15, 0.72]}
          material={palmMaterial}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[0.34, 24, 24]} />
        </mesh>

        {/* Palm landmark */}
        {showLandmarks && (
          <mesh position={[0, 0.16, 0.24]} material={landmarkMaterial}>
            <sphereGeometry args={[0.046, 16, 16]} />
          </mesh>
        )}

        {/* Articulated Thumb */}
        <group
          ref={thumbCmcRef}
          position={[-0.62, -0.14, 0.1]}
          rotation={[0.12, 0.25, 0.65]}
        >
          <PhalanxMesh
            length={0.42}
            radiusBottom={0.145}
            radiusTop={0.128}
            material={fingerMaterials.thumb}
          />
          {showLandmarks && (
            <mesh position={[0, 0.42, 0.08]} material={landmarkMaterial}>
              <sphereGeometry args={[0.042, 14, 14]} />
            </mesh>
          )}
          <group ref={thumbMcpRef} position={[0, 0.42, 0]}>
            <PhalanxMesh
              length={0.34}
              radiusBottom={0.124}
              radiusTop={0.106}
              material={fingerMaterials.thumb}
            />
            <group ref={thumbIpRef} position={[0, 0.34, 0]}>
              <PhalanxMesh
                length={0.28}
                radiusBottom={0.102}
                radiusTop={0.086}
                material={fingerMaterials.thumb}
                isTip
              />
              {showLandmarks && (
                <mesh position={[0, 0.28, 0.04]} material={landmarkMaterial}>
                  <sphereGeometry args={[0.044, 14, 14]} />
                </mesh>
              )}
            </group>
          </group>
        </group>

        {/* Articulated Index, Middle, Ring, Pinky */}
        {FINGER_CONFIGS.map((cfg) => {
          const mat = fingerMaterials[cfg.name];
          return (
            <group
              key={cfg.name}
              position={cfg.basePos}
              ref={(el) => {
                fingerRefs.current[cfg.name].mcp = el;
              }}
            >
              <PhalanxMesh
                length={cfg.lengths[0]}
                radiusBottom={cfg.radii[0]}
                radiusTop={cfg.radii[1]}
                material={mat}
              />
              {showLandmarks && (
                <mesh position={[0, 0, 0.1]} material={landmarkMaterial}>
                  <sphereGeometry args={[0.042, 14, 14]} />
                </mesh>
              )}
              <group
                position={[0, cfg.lengths[0], 0]}
                ref={(el) => {
                  fingerRefs.current[cfg.name].pip = el;
                }}
              >
                <PhalanxMesh
                  length={cfg.lengths[1]}
                  radiusBottom={cfg.radii[1]}
                  radiusTop={cfg.radii[2]}
                  material={mat}
                />
                {showLandmarks && (
                  <mesh position={[0, 0, 0.08]} material={landmarkMaterial}>
                    <sphereGeometry args={[0.038, 14, 14]} />
                  </mesh>
                )}
                <group
                  position={[0, cfg.lengths[1], 0]}
                  ref={(el) => {
                    fingerRefs.current[cfg.name].dip = el;
                  }}
                >
                  <PhalanxMesh
                    length={cfg.lengths[2]}
                    radiusBottom={cfg.radii[2]}
                    radiusTop={cfg.radii[2] * 0.84}
                    material={mat}
                    isTip
                  />
                  {showLandmarks && (
                    <mesh
                      position={[0, cfg.lengths[2], 0.04]}
                      material={landmarkMaterial}
                    >
                      <sphereGeometry args={[0.042, 14, 14]} />
                    </mesh>
                  )}
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
