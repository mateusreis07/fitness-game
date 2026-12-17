// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'supabase/functions/**'],
  },
  {
    // Elementos do three.js (mesh, group, luzes) usam props próprias do react-three-fiber.
    files: ['src/modules/avatar/three/**'],
    rules: { 'react/no-unknown-property': 'off' },
  },
]);
