// Playwright E2E critical-flow specification for PhysioTwin (docs/08_TESTING_STRATEGY.md).
// Run against a live Docker Compose stack: npx playwright test

export interface E2EScenario {
  id: string;
  route: string;
  description: string;
}

export const CRITICAL_E2E_SCENARIOS: E2EScenario[] = [
  {
    id: 'E2E-01',
    route: '/login',
    description: 'Login succeeds with valid Argon2id user, sets HttpOnly cookie, and redirects to Fleet Command Center'
  },
  {
    id: 'E2E-02',
    route: '/',
    description: 'Dark/Light theme toggle persists across reload and applies data-theme attribute without flash'
  },
  {
    id: 'E2E-03',
    route: '/machines/:id/twin',
    description: '3D Digital Twin renders component nodes, receives live WS telemetry updates, and opens inspector drawer on click'
  },
  {
    id: 'E2E-04',
    route: '/machines/:id/visual',
    description: 'PatchCore visual lab rejects spoofed files and renders 300s presigned heatmap mask for valid PNG/JPEG'
  },
  {
    id: 'E2E-05',
    route: '/tickets/:id',
    description: 'FIELD_TECHNICIAN moves ticket IN_PROGRESS -> IN_REVIEW (cannot close); MAINTENANCE_ENGINEER approves -> CLOSED'
  }
];
