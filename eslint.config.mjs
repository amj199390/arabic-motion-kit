import {makeConfig} from '@remotion/eslint-config-flat';

export default [
  {ignores: ['node_modules/**', 'out/**', 'dist/**', '.amk-cache/**', 'public/**', 'coverage/**']},
  // ESLint + typescript-eslint + React rules everywhere, Remotion rules for the video code.
  ...makeConfig({remotionDir: 'src/**/*.{ts,tsx}'}),
  {
    // Plain Node scripts.
    files: ['scripts/**/*.mjs', 'bin/**/*.mjs'],
    languageOptions: {globals: {process: 'readonly', console: 'readonly'}},
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_'},
      ],
    },
  },
];
