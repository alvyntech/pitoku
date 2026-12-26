const { defineConfig, globalIgnores } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const prettierConfig = require('eslint-config-prettier/flat')

const SO_O_DOMINIO =
  'src/domain/ só importa de src/domain/. Receba por parâmetro o que vier de fora.'

// Fora do domínio não se importa nada, em vez de listar o que é proibido: assim uma biblioteca
// nova já nasce barrada.
const pacotesProibidos = (permitidos) => [
  'error',
  { patterns: [{ regex: `^(?!\\.{1,2}(/|$)|@/domain/${permitidos})`, message: SO_O_DOMINIO }] },
]

module.exports = defineConfig([
  globalIgnores([
    '.claude/**',
    'docs/**',
    'site/**',
    '.expo/**',
    'dist/**',
    'ios/**',
    'android/**',
    'expo-env.d.ts',
  ]),
  expoConfig,
  {
    files: ['*.config.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    files: ['src/domain/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    rules: {
      'no-restricted-imports': pacotesProibidos(''),
      // Pega os caminhos relativos que saem da pasta. Os pacotes ficam com a regra de cima.
      'import/no-restricted-paths': [
        'error',
        {
          basePath: __dirname,
          zones: [
            {
              target: './src/domain',
              from: '.',
              except: ['./src/domain', './node_modules'],
              message: SO_O_DOMINIO,
            },
          ],
        },
      ],
      // As outras formas de importar, e JSX, que traz o React sem um import escrito.
      'no-restricted-syntax': [
        'error',
        ...[
          'ImportExpression',
          'TSImportType',
          'TSImportEqualsDeclaration',
          "CallExpression[callee.name='require']",
          'JSXElement',
          'JSXFragment',
        ].map((selector) => ({ selector, message: SO_O_DOMINIO })),
      ],
    },
  },
  {
    files: ['src/domain/**/*.test.ts'],
    rules: {
      'no-restricted-imports': pacotesProibidos('|vitest$'),
    },
  },
  prettierConfig,
])
