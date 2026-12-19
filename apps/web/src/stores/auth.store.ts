import { create } from 'zustand';
import type { UserProfileDto } from '@physiotwin/shared';

interface AuthState {
  accessToken: string | null;
  user: UserProfileDto | null;
  setSession: (accessToken: string, user: UserProfileDto) => void;
  setAccessToken: (accessToken: string) => void;
  clearSession: () => void;
}

// Access tokens stay strictly in memory (never localStorage) to minimize XSS blast radius.
// Refresh tokens live strictly inside HttpOnly; SameSite=Strict cookies set by apps/api.
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  setSession: (accessToken: string, user: UserProfileDto): void => {
    set({ accessToken, user });
  },
  setAccessToken: (accessToken: string): void => {
    set({ accessToken });
  },
  clearSession: (): void => {
    set({ accessToken: null, user: null });
  }
}));
