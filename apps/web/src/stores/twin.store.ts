import { create } from 'zustand';

interface TwinState {
  selectedMeshNode: string | null;
  focusNode: string | null;
  explodedView: boolean;
  xRayMode: boolean;
  cameraResetTick: number;
  selectMeshNode: (meshNode: string | null) => void;
  focusComponent: (meshNode: string, enableXRay?: boolean) => void;
  clearFocusGoal: () => void;
  toggleExplodedView: () => void;
  toggleXRayMode: () => void;
  requestCameraReset: () => void;
}

export const useTwinStore = create<TwinState>((set) => ({
  selectedMeshNode: null,
  focusNode: null,
  explodedView: false,
  xRayMode: false,
  cameraResetTick: 0,
  selectMeshNode: (selectedMeshNode: string | null): void => {
    set({ selectedMeshNode, focusNode: selectedMeshNode });
  },
  focusComponent: (meshNode: string, enableXRay = false): void => {
    set((s) => ({
      selectedMeshNode: meshNode,
      focusNode: meshNode,
      xRayMode: enableXRay ? true : s.xRayMode
    }));
  },
  clearFocusGoal: (): void => {
    set({ focusNode: null });
  },
  toggleExplodedView: (): void => {
    set((s) => ({ explodedView: !s.explodedView }));
  },
  toggleXRayMode: (): void => {
    set((s) => ({ xRayMode: !s.xRayMode }));
  },
  requestCameraReset: (): void => {
    set((s) => ({
      selectedMeshNode: null,
      focusNode: null,
      xRayMode: false,
      cameraResetTick: s.cameraResetTick + 1
    }));
  }
}));
