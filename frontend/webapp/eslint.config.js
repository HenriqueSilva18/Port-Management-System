// @ts-check
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config(
  {
    // Global ignores
    ignores: [
      'node_modules/**',
      'dist/**',
      '.angular/**',
      'coverage/**',
      'src/app/api/**', // Exclude generated API code
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
    rules: {},
  },
  // Onion Architecture Enforcement Rules
  {
    files: ['src/app/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@angular/*', 'rxjs/*', 'rxjs'],
              message: 'Domain layer must not depend on Angular or RxJS. Keep domain logic pure and framework-agnostic.',
            },
            {
              group: ['**/application/**', '../application/**', '../../application/**'],
              message: 'Domain layer must not import from Application layer. Domain is the innermost layer.',
            },
            {
              group: ['**/infrastructure/**', '../infrastructure/**', '../../infrastructure/**'],
              message: 'Domain layer must not import from Infrastructure layer. Domain is the innermost layer.',
            },
            {
              group: ['**/presentation/**', '../presentation/**', '../../presentation/**'],
              message: 'Domain layer must not import from Presentation layer. Domain is the innermost layer.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/**', '../infrastructure/**', '../../infrastructure/**'],
              message: 'Application layer must not import from Infrastructure layer. Application should depend only on Domain interfaces.',
            },
            {
              group: ['**/presentation/**', '../presentation/**', '../../presentation/**'],
              message: 'Application layer must not import from Presentation layer. Application should depend only on Domain.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/presentation/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/adapters/**', '../infrastructure/adapters/**', '../../infrastructure/adapters/**'],
              message: 'Presentation layer must not import Infrastructure adapters directly. Use Application layer use cases instead.',
            },
            {
              group: ['**/infrastructure/mappers/**', '../infrastructure/mappers/**', '../../infrastructure/mappers/**'],
              message: 'Presentation layer must not import Infrastructure mappers. Presentation should work with Domain entities via Application layer.',
            },
          ],
        },
      ],
    },
  }
);
