import { getReadyUrl, workspaceRoot } from '@nx/devkit';
import { nxE2EPreset } from '@nx/playwright/preset';
import { defineConfig, devices } from '@playwright/test';

// The production build. `npm start` uses another port, so the two never mix.
const baseURL = getReadyUrl('http://localhost:4300');

export default defineConfig({
	...nxE2EPreset(import.meta.dirname, { testDir: './src' }),
	use: {
		baseURL,
		trace: 'retain-on-failure',
	},
	webServer: {
		command: 'npx nx run web:serve-static',
		url: baseURL,
		// Nx may already have started the server as a task this one depends on.
		reuseExistingServer: true,
		timeout: 120_000,
		cwd: workspaceRoot,
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		{ name: 'phone', use: { ...devices['Pixel 7'] } },
	],
});
