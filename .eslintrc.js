module.exports = {
	root: true,
	env: {
		es2021: true,
		node: true,
		'react-native/react-native': true,
	},
	extends: [
		'@react-native',
		'eslint:recommended',
		'plugin:react/recommended',
		'plugin:@typescript-eslint/recommended',
		'prettier',
	],
	parser: '@typescript-eslint/parser',
	parserOptions: {
		ecmaFeatures: {
			jsx: true,
		},
		ecmaVersion: 'latest',
		sourceType: 'module',
	},
	plugins: [
		'react',
		'react-native',
		'react-hooks',
		'@typescript-eslint',
		'import',
	],
	rules: {
		// Règles de base
		'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],

		// Règles TypeScript
		'@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
		'@typescript-eslint/explicit-module-boundary-types': 'off',
		'@typescript-eslint/no-explicit-any': 'warn',

		// Règles React
		'react/prop-types': 'off', // Inutile avec TypeScript
		'react/react-in-jsx-scope': 'off', // Inutile avec les nouvelles versions de React

		// Règles des Hooks (essentiel)
		'react-hooks/rules-of-hooks': 'error',
		'react-hooks/exhaustive-deps': 'warn',

		// Règle pour un tri "élégant" et automatique des imports
		'import/order': [
			'error',
			{
				groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
				pathGroups: [
					{
						pattern: 'react',
						group: 'external',
						position: 'before',
					},
				],
				pathGroupsExcludedImportTypes: ['react'],
				'newlines-between': 'always',
				alphabetize: {
					order: 'asc',
					caseInsensitive: true,
				},
			},
		],
	},
	settings: {
		react: {
			version: 'detect',
		},
		'import/resolver': {
			node: {
				extensions: ['.js', '.jsx', '.ts', '.tsx'],
			},
		},
	},
};
