import nxEslintPlugin from '@nx/eslint-plugin';
import jsoncParser from 'jsonc-eslint-parser';
import baseConfig from './eslint.config.mjs';

export default [
  {
    ignores: ['**/dist']
  },
  ...baseConfig,
  ...nxEslintPlugin.configs['flat/angular'].map((config) => ({
    ...config,
    files: ['**/*.ts'],
    languageOptions: {
      ...config.languageOptions,
      parserOptions: {
        ...config.languageOptions?.parserOptions,
        project: undefined
      }
    },
    rules: {
      ...config.rules,
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'tehw0lf',
          style: 'camelCase'
        }
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'tehw0lf',
          style: 'kebab-case'
        }
      ]
    }
  })),
  ...nxEslintPlugin.configs['flat/angular-template'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/prefer-standalone': 'off',
      // Newly enabled by angular-eslint tsRecommended in the flat config migration; was not enforced before the upgrade.
      '@angular-eslint/prefer-on-push-component-change-detection': 'off'
    }
  },
  {
    // No library source may import a `webmcp` entry point by package name,
    // neither its own nor that of another library. The point is the import of
    // itself: with `exports` in package.json the module boundaries rule only
    // knows the `index.ts` of each entry point, so it reports neither the files
    // next to `webmcp/index.ts` importing that entry point nor a cycle between
    // the main entry point and `webmcp`. The other direction, `webmcp`
    // importing the main entry point, stays allowed.
    files: ['**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@tehw0lf/[^/]+/webmcp$',
              message:
                'A library source must not import a webmcp entry point by package name. Files of the same library are imported by relative path.'
            }
          ]
        }
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'ImportExpression[source.value=/^@tehw0lf\\u002F[^\\u002F]+\\u002Fwebmcp$/]',
          message:
            'A library source must not import a webmcp entry point by package name. Files of the same library are imported by relative path.'
        }
      ]
    }
  },
  {
    files: ['{package,project}.json'],
    languageOptions: {
      parser: jsoncParser
    },
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          // The rule only reads TypeScript imports; @tehw0lf/mvc is consumed
          // from the component SCSS via `@use`, so it looks unused to it.
          ignoredDependencies: ['@tehw0lf/mvc']
        }
      ]
    }
  }
];
