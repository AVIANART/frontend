import { afterEach, describe, expect, it, vi } from 'vitest';

import { Logging } from '@/scripts/logging';
import Core from '@/scripts/core';

class TestLogger extends Logging {
    ping() {
        this.trace('t');
        this.trace('t2', 1);
        this.debug('d');
        this.debug('d2', 2);
        this.info('i');
        this.info('i2', 3);
        this.warn('w');
        this.warn('w2', 4);
        this.fatal('f');
        this.fatal('f2', 5);
    }
}

describe('Logging and Core', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('routes logger methods through console', () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        new TestLogger().ping();
        new Core();

        expect(log).toHaveBeenCalled();
        expect(warn).toHaveBeenCalled();
        expect(error).toHaveBeenCalled();
    });
});
