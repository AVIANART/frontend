<script setup lang="ts">
    import { onMounted, reactive, ref } from 'vue';
    import API from '@/scripts/api/api';
    import type { MmmmTabs } from '@/scripts/types';

    const api = new API();
    const vetoList = ref<MmmmTabs>({});
    const allowed = reactive<Record<string, boolean>>({});
    const logic = ref('noglitches');

    const formatWord = (wordRaw: string) => {
        return wordRaw
            .replace('shuffleenemies', 'enemizer')
            .replace(/^shuffle/, 'entrance_shuffle')
            .split('_')
            .map(part => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ')
            .trim();
    };

    const optionKey = (flag: string, option: string) => `${flag}-${option}`;

    const canUncheck = (flag: string, option: string, event: Event) => {
        const siblings = Object.keys(vetoList.value[flag] ?? {});
        const stillChecked = siblings.some((sibling) => {
            if(sibling === option) {
                return false;
            }
            return allowed[optionKey(flag, sibling)] !== false;
        });
        if(!stillChecked) {
            event.preventDefault();
            allowed[optionKey(flag, option)] = true;
        }
    };

    const getVetoAndForce = () => {
        const veto: string[] = [];
        const force: string[] = [`logic:${logic.value}`];
        for(const [flag, options] of Object.entries(vetoList.value)) {
            if(flag === 'logic') {
                continue;
            }
            for(const option of Object.keys(options)) {
                if(allowed[optionKey(flag, option)] === false) {
                    veto.push(`${flag}:${option}`);
                }
            }
        }
        return { veto, force };
    };

    defineExpose({ getVetoAndForce, logic });

    onMounted(async () => {
        vetoList.value = await api.getMmmmtabs();
        for(const [flag, options] of Object.entries(vetoList.value)) {
            if(flag === 'logic') {
                const logicKeys = Object.keys(options);
                if(logicKeys.includes('noglitches')) {
                    logic.value = 'noglitches';
                } else if(logicKeys.length > 0) {
                    logic.value = logicKeys[0]!;
                }
                continue;
            }
            for(const option of Object.keys(options)) {
                allowed[optionKey(flag, option)] = true;
            }
        }
    });
</script>

<template>
    <p class="text-secondary h5">
        Each item below is a flag with its settings. Unchecking the box next to that setting will veto it from your generated seed.
    </p>
    <div class="text-danger h5">
        Logic is a special case, you must select the type of logic you want instead!!!
    </div>
    <template v-for="(options, flag) in vetoList" :key="flag">
        <div class="d-inline-grid text-center w-25 p-1 align-baseline">
            <table class="w-100 p-0 m-0">
                <tbody>
                    <tr>
                        <th colspan="2" style="font-size: 1.5em; border-bottom: solid;">
                            {{ formatWord(String(flag)) }}
                        </th>
                    </tr>
                    <template v-if="flag === 'logic'">
                        <tr>
                            <td colspan="2">
                                <select id="logic" v-model="logic" class="form-select">
                                    <option v-for="(_, option) in options" :key="String(option)" :value="option">
                                        {{ option }}
                                    </option>
                                </select>
                            </td>
                        </tr>
                    </template>
                    <template v-else>
                        <tr>
                            <th class="text-start">
                                Option
                            </th>
                            <th>Allow</th>
                        </tr>
                        <tr v-for="(_, option) in options" :key="String(option)">
                            <td class="text-start w-75">
                                <label class="d-block">{{ formatWord(String(option)) }}</label>
                            </td>
                            <td class="text-end">
                                <div class="form-check form-switch text-end">
                                    <input
                                        :id="optionKey(String(flag), String(option))"
                                        v-model="allowed[optionKey(String(flag), String(option))]"
                                        class="form-check-input"
                                        type="checkbox"
                                        @click="canUncheck(String(flag), String(option), $event)"
                                    >
                                </div>
                            </td>
                        </tr>
                    </template>
                </tbody>
            </table>
        </div>
    </template>
</template>
