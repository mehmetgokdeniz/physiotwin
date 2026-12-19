import type { ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MachineStatus } from '@physiotwin/shared';
import { BearingPart } from './BearingPart';
import { prefersReducedMotion, resolveComponentHex, TWIN_COLORS } from './twin-colors';

const FIN_ANGLES = Array.from({ length: 12 }, (_, idx) => (idx * Math.PI * 2) / 12);
const FAN_BLADE_ANGLES = Array.from({ length: 6 }, (_, idx) => (idx * Math.PI * 2) / 6);

export interface MotorAssemblyProps {
  machineStatus: MachineStatus;
  componentRisk: Record<string, number>;
  selected: string | null;
  exploded: boolean;
  xRay: boolean;
  onSelect: (node: string) => void;
}

export function MotorAssembly({
  machineStatus,
  componentRisk,
  selected,
  exploded,
  xRay,
  onSelect
}: MotorAssemblyProps): ReactElement {
  const reduced = prefersReducedMotion();
  const isDrift = machineStatus === 'SENSOR_DRIFT';
  const isSpinning = !reduced && machineStatus !== 'OFFLINE' && machineStatus !== 'MAINTENANCE';

  const statorHex = resolveComponentHex(componentRisk.stator ?? 0.2, machineStatus);
  const bearingHex = resolveComponentHex(componentRisk.drive_end_bearing ?? 0.2, machineStatus);
  const rotorHex = resolveComponentHex(componentRisk.rotor_shaft ?? 0.15, machineStatus);

  const bearingOffsetX = exploded ? 0.65 : 0;
  const rotorOffsetX = exploded ? -0.35 : 0;
  const endbellOffsetX = exploded ? 0.95 : 0;
  const shellOpacity = xRay ? 0.16 : 1;

  useFrame((state, delta) => {
    if (!isSpinning) {
      return;
    }
    const rotorObj = state.scene.getObjectByName('rotor_shaft');
    if (rotorObj !== undefined) {
      rotorObj.rotation.x += delta * 2.2;
    }
  });

  const pick = (node: string) => (e: { stopPropagation: () => void }): void => {
    e.stopPropagation();
    onSelect(node);
  };

  const feetPos: Array<[number, number, number]> = [
    [-0.65, -0.72, 0.52],
    [0.65, -0.72, 0.52],
    [-0.65, -0.72, -0.52],
    [0.65, -0.72, -0.52]
  ];
  const shellProps = { transparent: xRay, opacity: shellOpacity, depthWrite: !xRay };

  return (
    <group name="motor_assembly" position={[0, 0.85, 0]}>
      {/* Base mounting plate & bolted feet */}
      <mesh position={[0, -0.82, 0]} receiveShadow>
        <boxGeometry args={[1.65, 0.08, 1.35]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.5} />
      </mesh>
      {feetPos.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <boxGeometry args={[0.2, 0.14, 0.2]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.42} />
        </mesh>
      ))}

      {/* Stator Housing (translucent in X-Ray mode to reveal windings, bearing & rotor) */}
      <group name="stator" onClick={pick('stator')}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.72, 0.72, 1.48, 40, 1, xRay]} />
          <meshStandardMaterial
            color={statorHex}
            emissive={isDrift ? TWIN_COLORS.drift : statorHex}
            emissiveIntensity={selected === 'stator' ? 0.42 : 0.14}
            metalness={0.55}
            roughness={0.34}
            wireframe={isDrift}
            {...shellProps}
          />
        </mesh>
        {FIN_ANGLES.map((angle, idx) => (
          <mesh key={idx} position={[0, Math.sin(angle) * 0.74, Math.cos(angle) * 0.74]} rotation={[angle, 0, 0]}>
            <boxGeometry args={[1.34, 0.035, 0.11]} />
            <meshStandardMaterial color={statorHex} metalness={0.6} roughness={0.38} {...shellProps} opacity={xRay ? 0.18 : 1} />
          </mesh>
        ))}
        <mesh position={[0, 0.86, 0]}>
          <boxGeometry args={[0.46, 0.22, 0.4]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} {...shellProps} opacity={xRay ? 0.25 : 1} />
        </mesh>
        <mesh position={[0.78 + endbellOffsetX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.64, 0.74, 0.14, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.32} {...shellProps} opacity={xRay ? 0.15 : 1} />
        </mesh>
        <mesh position={[-0.78 - endbellOffsetX * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.74, 0.64, 0.14, 36]} />
          <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.32} {...shellProps} opacity={xRay ? 0.2 : 1} />
        </mesh>
      </group>

      {/* Internal copper stator windings (visible in X-Ray / Exploded view) */}
      <group name="stator_windings">
        {[-0.48, 0.48].map((xPos, idx) => (
          <mesh key={idx} position={[xPos, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.49, 0.085, 16, 36]} />
            <meshStandardMaterial
              color="#D97706"
              emissive="#B45309"
              emissiveIntensity={selected === 'stator' ? 0.55 : 0.22}
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
        ))}
      </group>

      {/* Multi-part Drive-End Ball Bearing (outer race, inner race, 10 balls) */}
      <BearingPart
        positionX={0.88 + bearingOffsetX}
        colorHex={bearingHex}
        selected={selected === 'drive_end_bearing'}
        isDrift={isDrift}
        onClick={pick('drive_end_bearing')}
      />

      {/* Rotating Rotor Core, Cooling Fan & Stepped Shaft */}
      <group
        name="rotor_shaft"
        position={[rotorOffsetX, 0, 0]}
        onClick={pick('rotor_shaft')}
      >
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.38, 0.38, 0.92, 32]} />
          <meshStandardMaterial
            color={rotorHex}
            emissive={isDrift ? TWIN_COLORS.drift : rotorHex}
            emissiveIntensity={selected === 'rotor_shaft' ? 0.48 : 0.16}
            metalness={0.72}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.115, 0.115, 2.35, 28]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.18} />
        </mesh>
        {FAN_BLADE_ANGLES.map((angle, idx) => (
          <mesh
            key={idx}
            position={[-0.64, Math.sin(angle) * 0.25, Math.cos(angle) * 0.25]}
            rotation={[angle, 0.35, 0]}
          >
            <boxGeometry args={[0.08, 0.36, 0.04]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
