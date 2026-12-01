import { describe, expect, it, vi, beforeEach } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createChoicesMock } from '../helpers/mocks';
import spritesFixture from '../fixtures/sprites.json';

const { ChoicesMock, instances } = createChoicesMock(spritesFixture.sprites[0]!.file);

vi.mock('choices.js', () => ({
    default: ChoicesMock,
}));

describe('SpriteSelector', () => {
    beforeEach(() => {
        ChoicesMock.mockClear();
        instances.length = 0;
    });

    it('mounts Choices with sprites and emits updates', async () => {
        const { default: SpriteSelector } = await import('@components/SpriteSelector.vue');
        const wrapper = mount(SpriteSelector, {
            props: {
                sprites: spritesFixture.sprites,
                value: spritesFixture.sprites[0]!.file,
                name: 'Sprite',
            },
        });
        await flushPromises();

        expect(ChoicesMock).toHaveBeenCalled();
        expect(instances[0]?.setChoices).toHaveBeenCalled();

        const changeHandler = instances[0]?.passedElement.element.addEventListener.mock.calls
            .find((call) => call[0] === 'change')?.[1] as (() => void) | undefined;
        changeHandler?.();
        expect(wrapper.emitted('update:value')?.[0]).toEqual([spritesFixture.sprites[0]!.file]);

        await wrapper.setProps({ value: spritesFixture.sprites[1]!.file });
        expect(instances[0]?.setChoiceByValue).toHaveBeenCalledWith(spritesFixture.sprites[1]!.file);

        wrapper.unmount();
        expect(instances[0]?.destroy).toHaveBeenCalled();
    });
});
