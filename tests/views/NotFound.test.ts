import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import NotFound from '@views/NotFound.vue';

describe('NotFound', () => {
    it('renders the 404 copy', () => {
        const wrapper = mount(NotFound);
        expect(wrapper.text()).toContain('404 - Not Found');
        expect(wrapper.text()).toContain('does not exist');
    });
});
