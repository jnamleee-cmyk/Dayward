const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  globalIgnores(['dist/*', 'ios/*', 'coverage/*', '.expo/*', 'src/database/migrations/*']),
  expoConfig,
  prettierRecommended,
  {
    // Covered by TypeScript. The rule misses some re-exported enums.
    files: ['**/*.ts', '**/*.tsx'],
    rules: { 'import/namespace': 'off' },
  },
  {
    // UI reaches the database only through repositories.
    files: [
      'app/**',
      'src/shared/**',
      'src/features/**/components/**',
      'src/features/**/screens/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'expo-sqlite',
                'drizzle-orm',
                'drizzle-orm/*',
                '@/database/client',
                '@/database/schema*',
              ],
              message: 'Use a feature repository or hook instead of accessing the database here.',
            },
          ],
        },
      ],
    },
  },
]);
