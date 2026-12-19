import { useEffect, useRef, type ComponentRef, type ReactElement } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { prefersReducedMotion } from './twin-colors';
import { resolveCameraGoal } from './twin-focus';

export interface CameraRigProps {
  focusNode: string | null;
  exploded: boolean;
  resetTick: number;
  onUserInteract: () => void;
}

export function CameraRig({
  focusNode,
  exploded,
  resetTick,
  onUserInteract
}: CameraRigProps): ReactElement {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { camera } = useThree();
  const goalPosRef = useRef<Vector3 | null>(null);
  const goalTargetRef = useRef<Vector3 | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const goal = resolveCameraGoal(focusNode, exploded);
    goalPosRef.current = new Vector3(...goal.position);
    goalTargetRef.current = new Vector3(...goal.target);
    if (prefersReducedMotion()) {
      camera.position.copy(goalPosRef.current);
      if (controlsRef.current !== null) {
        controlsRef.current.target.copy(goalTargetRef.current);
        controlsRef.current.update();
      }
      goalPosRef.current = null;
      goalTargetRef.current = null;
    }
  }, [focusNode, exploded, resetTick, camera]);

  useFrame((_, delta) => {
    const goalPos = goalPosRef.current;
    const goalTarget = goalTargetRef.current;
    const controls = controlsRef.current;
    if (goalPos === null || goalTarget === null || controls === null) {
      return;
    }
    const alpha = Math.min(1, delta * 4.5);
    camera.position.lerp(goalPos, alpha);
    controls.target.lerp(goalTarget, alpha);
    controls.update();

    if (camera.position.distanceTo(goalPos) < 0.03 && controls.target.distanceTo(goalTarget) < 0.03) {
      goalPosRef.current = null;
      goalTargetRef.current = null;
    }
  });

  const handleStart = (): void => {
    if (goalPosRef.current !== null) {
      goalPosRef.current = null;
      goalTargetRef.current = null;
      onUserInteract();
    }
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      minDistance={0.9}
      maxDistance={9}
      onStart={handleStart}
    />
  );
}
