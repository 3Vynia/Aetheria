import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Rules that catch mistakes, not style: formatting is left to the code as it is
export default [
  { ignores: ['dist/**', 'dist-single/**', 'node_modules/**', 'unl/**', 'docs/**'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      'vue/multi-word-component-names': 'off',
      // `let ok = false; try { ok = check() } catch { ok = false }` is how risky checks are written here
      'no-useless-assignment': 'off',
    },
  },
  { files: ['scripts/**', '*.config.js', 'public/sw.js'], languageOptions: { globals: { ...globals.node, ...globals.serviceworker } } },
  { files: ['tests/**'], languageOptions: { globals: { ...globals.node } } },
  // TypeScript: .ts files, and components written with <script lang="ts">
  // TypeScript itself finds undefined names in .ts files (and knows the DOM's types, which no-undef does not)
  { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, rules: { 'no-undef': 'off' } },
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: { ts: tseslint.parser } } } },
  {
    files: ['**/*.ts', '**/*.vue'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: { 'no-unused-vars': 'off', '@typescript-eslint/no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }] },
  },
]
