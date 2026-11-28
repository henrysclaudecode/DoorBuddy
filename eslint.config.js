// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'supabase/*'],
  },
  {
    rules: {
      // Quotes inside <Text> are fine in React Native; this rule targets HTML.
      'react/no-unescaped-entities': 'off',
    },
  },
]);
