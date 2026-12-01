import { expect, test, type Page } from '@playwright/test';
import {
    assertNoEscapedGenerate,
    installApiMocks,
    seedCachedRom,
    type ApiMockState,
} from './helpers/apiMock';

async function chooseOption(page: Page, fieldLabel: string, optionLabel: string) {
    const group = page.locator('.form-group').filter({ hasText: fieldLabel });
    await group.locator('.choices').click();
    await page.getByRole('option', { name: optionLabel }).click();
    await expect(group.locator('.choices__item--selectable').first()).toContainText(optionLabel);
}

test.describe('route walk with mocked /v1', () => {
    let api: ApiMockState;

    test.beforeEach(async ({ page }) => {
        await seedCachedRom(page);
        api = await installApiMocks(page);
    });

    test.afterEach(() => {
        if(api) {
            assertNoEscapedGenerate(api);
        }
    });

    test('home → generate → customize → permlink → 404 with toggles and poll', async ({ page }) => {
        // --- Home ---
        await page.goto('/');
        await expect(page.getByText('AVIANART is the brainchild')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Generate a Preset' })).toBeVisible();
        await expect(page.getByRole('button', { name: /Use the Customizer/ })).toBeVisible();

        // Theme toggle (App shell SlideToggle) — swaps avianart.css ↔ boring.css
        await expect(page.locator('link[href="/styles/avianart.css"]')).toHaveCount(1);
        await page.getByText("Remove the 90's").click();
        await expect(page.locator('link[href="/styles/boring.css"]')).toHaveCount(1);
        await expect(page.locator('link[href="/styles/avianart.css"]')).toHaveCount(0);
        await page.getByText("Remove the 90's").click();
        await expect(page.locator('link[href="/styles/avianart.css"]')).toHaveCount(1);
        await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'light');

        // --- Generate ---
        await page.getByRole('button', { name: 'Generate a Preset' }).click();
        await expect(page).toHaveURL(/\/generate$/);
        await expect(page.getByText('Generate a seed!')).toBeVisible();

        // Race toggle (generationStore defaults to race=true)
        const raceCheckbox = page.locator('#seed\\ is\\ for\\ a\\ race').first();
        await expect(raceCheckbox).toBeChecked();
        await page.getByText('Seed is for a Race').first().click();
        await expect(raceCheckbox).not.toBeChecked();
        await page.getByText('Seed is for a Race').first().click();
        await expect(raceCheckbox).toBeChecked();

        // Bootstrap category tabs (Choices/component mocks are not used here)
        await expect(page.locator('#avianCategories')).toBeVisible();
        await page.getByRole('tab', { name: 'Misc' }).click();
        await expect(page.locator('#avianCategoryContent-uncategorized')).toHaveClass(/show/);
        await expect(page.getByRole('heading', { name: 'Keysanity' })).toBeVisible();

        // Generate keysanity → queued POST then poll to permlink
        await page.getByRole('link', { name: 'Generate' }).first().click();
        await expect(page).toHaveURL(/\/generate\/keysanity$/);
        await expect(page.getByText(/Generating a keysanity seed/)).toBeVisible({ timeout: 10_000 });
        await expect(page.getByAltText('Generating...')).toBeVisible();

        await expect(page).toHaveURL(/\/perm\/Cfu6NPAt0$/, { timeout: 15_000 });
        expect(api.generatePosts.length).toBeGreaterThanOrEqual(1);
        expect(api.generatePosts[0].url).toMatch(/\/v1\/generate\/keysanity/);
        expect(api.generatePosts[0].body).toEqual({ race: true });
        expect(api.permPollCount).toBeGreaterThanOrEqual(2);

        // Permlink with cached ROM: seed meta + Choices.js widgets
        await expect(page.getByText('https://avianart.games/perm/Cfu6NPAt0')).toBeVisible({ timeout: 10_000 });
        await expect(page.getByRole('button', { name: 'Download Spoiler' })).toBeVisible();
        await expect(page.locator('.choices').first()).toBeVisible();
        await expect(page.locator('#Heart\\ Beep')).toBeVisible();

        // Exercise a Choices.js control on the permlink patch options
        await chooseOption(page, 'Heart Beep', 'Half Speed');

        // --- Customize ---
        await page.goto('/customize');
        await expect(page.getByRole('heading', { name: 'Customizer' })).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText('Branch Info:')).toBeVisible();
        await expect(page.getByText('0.0.1-test')).toBeVisible();

        // Bootstrap GUI tabs
        await expect(page.locator('#guiTabs')).toBeVisible();
        await page.getByRole('tab', { name: 'Start Inv.' }).click();
        await expect(page.locator('#guiTabContent--1')).toHaveClass(/show/);
        await page.getByRole('tab', { name: 'Item' }).click();
        await expect(page.locator('#guiTabContent-0')).toHaveClass(/show/);
        await page.getByRole('tab', { name: 'Generator Settings' }).click();
        await expect(page.locator('#guiTabContent--2')).toHaveClass(/show/);

        // Choices.js branch selector
        await expect(page.locator('.choices').first()).toBeVisible();
        await chooseOption(page, 'Branch', "Aerinon's Door Randomizer (Stable)");

        // Customizer race toggle is independent of generationStore default
        const customRace = page.locator('#seed\\ is\\ for\\ a\\ race');
        await expect(customRace).not.toBeChecked();
        await page.getByText('Seed is for a Race').click();
        await expect(customRace).toBeChecked();

        // --- 404 ---
        await page.goto('/this-route-does-not-exist-e2e');
        await expect(page.getByRole('heading', { name: '404 - Not Found' })).toBeVisible();
        await expect(page.getByText('Sorry, the page you are looking for does not exist.')).toBeVisible();
    });

    test('direct permlink loads seed UI and never posts generate', async ({ page }) => {
        await page.goto('/perm/Cfu6NPAt0');
        await expect(page.getByText('https://avianart.games/perm/Cfu6NPAt0')).toBeVisible({ timeout: 10_000 });
        await expect(page.locator('.choices').first()).toBeVisible();
        expect(api.generatePosts).toHaveLength(0);
    });
});
