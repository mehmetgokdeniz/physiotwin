import type { ReactElement } from 'react';
import { TWIN_COLORS } from './twin-colors';

const BEARING_BALL_ANGLES = Array.from({ length: 10 }, (_, idx) => (idx * Math.PI * 2) / 10);

export interface BearingPartProps {
  positionX: number;
  colorHex: string;
  selected: boolean;
  isDrift: boolean;
  onClick: (e: { stopPropagation: () => void }) => void;
}

export function BearingPart({
  positionX,
  colorHex,
  selected,
  isDrift,
  onClick
}: BearingPartProps): ReactElement {
  return (
    <group name="drive_end_bearing" position={[positionX, 0, 0]} onClick={onClick}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.31, 0.045, 16, 36]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={isDrift ? TWIN_COLORS.drift : colorHex}
          emissiveIntensity={selected ? 0.65 : 0.25}
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.16, 0.032, 16, 32]} />
        <meshStandardMaterial
          color={colorHex}
          emissive={colorHex}
          emissiveIntensity={selected ? 0.5 : 0.18}
          metalness={0.75}
          roughness={0.22}
        />
      </mesh>
      {BEARING_BALL_ANGLES.map((angle, idx) => (
        <mesh key={idx} position={[0, Math.sin(angle) * 0.235, Math.cos(angle) * 0.235]}>
          <sphereGeometry args={[0.046, 16, 16]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive={colorHex}
            emissiveIntensity={selected ? 0.45 : 0.15}
            metalness={0.95}
            roughness={0.12}
          />
        </mesh>
      ))}
    </group>
  );
}
