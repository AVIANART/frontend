import { createTestingPinia, type TestingOptions } from '@pinia/testing';
import { vi } from 'vitest';

/** Pinia testing helper — `@pinia/testing` requires an explicit createSpy with Vitest. */
export function testingPinia(options: TestingOptions = {}) {
    return createTestingPinia({
        createSpy: vi.fn,
        stubActions: false,
        ...options,
    });
}
