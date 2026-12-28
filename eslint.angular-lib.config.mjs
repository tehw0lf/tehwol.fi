import nxEslintPlugin from '@nx/eslint-plugin';
import jsoncParser from 'jsonc-eslint-parser';
import baseConfig from './eslint.config.mjs';

const webmcpImport = {
  regex: '^@tehw0lf/[^/]+/webmcp$',
  message:
    'A library source must not import a webmcp entry point by package name. Files of the same library are imported by relative path.'
};

const mainImport = {
  regex: '^@tehw0lf/(contact-form|git-portfolio|wordlist-generator)$',
  message:
    'webmcp/index.ts must not import a main entry point by package name. Files of the same library are imported by relative path.'
};

// `no-restricted-imports` does not look at `import()`. A template literal
// without placeholders names a module just like a string does.
const dynamicImports = ({ regex, message }) => {
  const pattern = `/${regex.replaceAll('/', '\\u002F')}/`;
  return [
    `ImportExpression[source.value=${pattern}]`,
    `ImportExpression > TemplateLiteral.source[expressions.length=0] > TemplateElement[value.cooked=${pattern}]`
  ].map((selector) => ({ selector, message }));
};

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
    // neither its own nor that of another library. With `exports` in
    // package.json the module boundaries rule only knows the `index.ts` of each
    // entry point, so it does not report the files next to `webmcp/index.ts`
    // importing that entry point.
    files: ['**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [webmcpImport] }],
      'no-restricted-syntax': ['error', ...dynamicImports(webmcpImport)]
    }
  },
  {
    // `webmcp/index.ts` must not import a main entry point by package name
    // either: the main entry point can reach `webmcp` by a relative path, so
    // this would allow a cycle between the two. The other files in `webmcp` are
    // covered by the module boundaries rule. A later block replaces the options
    // of a rule, so the `webmcp` entry is repeated.
    files: ['**/src/lib/webmcp/index.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [webmcpImport, mainImport] }
      ],
      'no-restricted-syntax': [
        'error',
        ...dynamicImports(webmcpImport),
        ...dynamicImports(mainImport)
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
