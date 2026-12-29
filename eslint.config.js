import astro from 'eslint-plugin-astro';
import tsParser from '@typescript-eslint/parser';

const rules = {
  'no-undef': 'off', // TypeScript covers this for .ts and .astro
  'no-unused-vars': 'off',
  'no-var': 'error',
  'prefer-const': 'error',
  eqeqeq: 'error',
  'no-console': 'error',
};

export default [
  { ignores: ['dist', '.astro', 'node_modules', 'public/demos/studysync', 'test-results'] },
  ...astro.configs.recommended,
  ...astro.configs['jsx-a11y-recommended'] ?? [],
  { files: ['**/*.{js,mjs}'], rules: { ...rules, 'no-unused-vars': 'error' } },
  // Grouped declarations are kept as they are in the shared scene and motion scripts.
  { files: ['src/scripts/*.js'], rules: { 'prefer-const': 'off' } },
  { files: ['**/*.ts'], languageOptions: { parser: tsParser }, rules },
];
