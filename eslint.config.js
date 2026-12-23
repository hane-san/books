// 目で見つけにくい間違い（使っていない変数・未定義の名前・await の書き忘れなど）だけを見る。書き方の好みは縛らない
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'data/'] },
  js.configs.recommended,
  {
    rules: {
      'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-irregular-whitespace': 'off',          // 全角空白は本文と表示で使う
      'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
      'no-shadow': 'error',
      'no-duplicate-imports': 'error',
      'array-callback-return': 'error',
      'require-atomic-updates': 'off',
      'prefer-const': 'error',
      'eqeqeq': ['error', 'always', { null: 'ignore' }]
    }
  },
  { files: ['js/**'], languageOptions: { globals: { ...globals.browser } } },
  { files: ['js/text.js'], languageOptions: { globals: Object.fromEntries(Object.keys(globals.browser).map(k => [k, 'off'])) } }, // 道具からも使うので、画面に依らない
  { files: ['sw.js'], languageOptions: { globals: globals.serviceworker, sourceType: 'script' } },
  { files: ['tools/**', 'tests/**', '*.config.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } }
];
