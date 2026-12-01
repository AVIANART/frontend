/**
 * Shared Vitest DOM / Vue setup for unit and component tests.
 *
 * Later agents:
 * - Import fixtures with relative paths from `tests/fixtures/`
 *   (e.g. `import preset from '../fixtures/presets/keysanity.json'`).
 * - Use `createTestingPinia` from `@pinia/testing` per test or describe
 *   when mounting components that need a store.
 * - Prefer `@/`, `@components/`, `@views/`, and `@avianart/rom-patcher-ts`
 *   aliases (configured in vitest.config.ts / vitest.live.config.ts).
 */
import { config } from '@vue/test-utils';

config.global.renderStubDefaultSlot = true;
