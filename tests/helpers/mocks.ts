import { vi } from 'vitest';

export type ChoicesInstance = {
    setChoices: ReturnType<typeof vi.fn>
    setChoiceByValue: ReturnType<typeof vi.fn>
    clearStore: ReturnType<typeof vi.fn>
    getValue: ReturnType<typeof vi.fn>
    destroy: ReturnType<typeof vi.fn>
    passedElement: { element: { addEventListener: ReturnType<typeof vi.fn> } }
};

/** Shared Choices.js constructor mock used by component tests. */
export function createChoicesMock(getValueReturn: unknown = 'selected') {
    const instances: ChoicesInstance[] = [];
    const ChoicesMock = vi.fn(function ChoicesMock(this: ChoicesInstance) {
        const instance: ChoicesInstance = {
            setChoices: vi.fn(),
            setChoiceByValue: vi.fn(),
            clearStore: vi.fn(),
            getValue: vi.fn(() => getValueReturn),
            destroy: vi.fn(),
            passedElement: {
                element: {
                    addEventListener: vi.fn(),
                },
            },
        };
        instances.push(instance);
        Object.assign(this, instance);
        return instance;
    });

    return { ChoicesMock, instances };
}

/** Shared noUiSlider.create mock. */
export function createNoUiSliderMock(values: number[] = [-6, 2]) {
    const apis: Array<{
        set: ReturnType<typeof vi.fn>
        get: ReturnType<typeof vi.fn>
        on: ReturnType<typeof vi.fn>
        destroy: ReturnType<typeof vi.fn>
    }> = [];

    const create = vi.fn(() => {
        const api = {
            set: vi.fn(),
            get: vi.fn(() => [...values]),
            on: vi.fn(),
            destroy: vi.fn(),
        };
        apis.push(api);
        return api;
    });

    return { create, apis };
}

export function createBootstrapUiMock() {
    const show = vi.fn();
    const hide = vi.fn();
    const dispose = vi.fn();
    const setContent = vi.fn();
    const getOrCreateInstance = vi.fn(() => ({ show, hide, dispose, setContent }));
    return { show, hide, dispose, setContent, getOrCreateInstance };
}
