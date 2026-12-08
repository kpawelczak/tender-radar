import nx from '@nx/eslint-plugin';
import { defineConfig } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';

const PLATFORM_PACKAGES = [
	'@angular/*',
	'rxjs',
	'rxjs/*',
	'aws-*',
	'@aws-*',
	'@smithy/*',
	'@anthropic-ai/*',
];

export default defineConfig([
	{ ignores: ['**/dist', '**/.angular', '**/.nx', '.claude'] },
	nx.configs['flat/base'],
	nx.configs['flat/typescript'],
	nx.configs['flat/javascript'],
	{
		files: ['**/*.{ts,mts,js,mjs}'],
		rules: {
			'@nx/enforce-module-boundaries': [
				'error',
				{
					allow: [],
					depConstraints: [
						{ sourceTag: 'side:web', onlyDependOnLibsWithTags: ['side:web', 'side:common'] },
						{ sourceTag: 'side:api', onlyDependOnLibsWithTags: ['side:api', 'side:common'] },
						{
							sourceTag: 'side:common',
							onlyDependOnLibsWithTags: ['side:common'],
							bannedExternalImports: PLATFORM_PACKAGES,
						},
						{ sourceTag: 'type:app', onlyDependOnLibsWithTags: ['type:feature', 'type:shared'] },
						{ sourceTag: 'type:feature', onlyDependOnLibsWithTags: ['type:shared'] },
						{ sourceTag: 'type:shared', onlyDependOnLibsWithTags: ['type:shared'] },
					],
				},
			],
		},
	},
	{
		files: ['{apps,libs}/web/**/*.ts'],
		extends: [nx.configs['flat/angular']],
		rules: {
			'@angular-eslint/component-selector': [
				'error',
				{ type: 'element', prefix: 'tr', style: 'kebab-case' },
			],
			'@angular-eslint/directive-selector': [
				'error',
				{ type: 'attribute', prefix: 'tr', style: 'camelCase' },
			],
		},
	},
	{
		files: ['{apps,libs}/web/**/*.html'],
		extends: [nx.configs['flat/angular-template']],
	},
	{
		files: ['{apps,libs}/web/**/*.component.html'],
		rules: {
			'@angular-eslint/template/i18n': [
				'error',
				{
					checkId: false,
					ignoreAttributes: ['d', 'data-testid', 'queryParamsHandling'],
				},
			],
		},
	},
	{
		files: ['apps/web/hosting/app-pages.js'],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector: ':matches(ArrayPattern, ObjectPattern)',
					message: "CloudFront's functions don't support destructuring.",
				},
			],
		},
	},
	{
		files: ['apps/web-e2e/**/*.ts'],
		extends: [playwright.configs['flat/recommended']],
	},
]);
