# CLAUDE.md

This file provides project-specific guidance to Claude Code for this repository.

## Architecture Overview

This is an Nx monorepo containing an Angular portfolio website and reusable Angular libraries. The main application `tehwolfde` showcases three custom libraries published under the `@tehw0lf` namespace:

- **git-portfolio**: Customizable Git repository portfolio supporting GitHub/GitLab
- **wordlist-generator**: Cartesian product-based wordlist generator
- **contact-form**: Flexible contact form using ngx-formly

### Monorepo Structure

- `apps/tehwolfde/`: Main Angular application (portfolio website)
- `apps/tehwolfde-e2e/`: E2E tests using Playwright
- `libs/*/`: Publishable Angular libraries with independent versioning
- Path mapping in `tsconfig.base.json` allows importing libs as `@tehw0lf/library-name`

## Commands

### Development

```bash
npm start                    # Serve the main application
nx serve tehwolfde          # Alternative serve command
nx serve tehwolfde --port 4300  # Override the default port (4215)
```

### Building

```bash
npm run build               # Build main application
nx build tehwolfde         # Build specific application
nx build git-portfolio     # Build specific library
```

`npm run build` and `npm run affected:build` then run `entry-points:check`, which
fails on a circular import between the built library bundles. A plain `nx build`
does not run it.

### Testing

```bash
npm test                   # Run all tests with --detect-open-handles
nx test tehwolfde         # Test specific project
nx test git-portfolio     # Test specific library
```

### Linting & Formatting

```bash
npm run lint              # Lint all projects
nx lint tehwolfde        # Lint specific project
npm run format           # Format all files
```

### E2E Testing

```bash
npm run e2e              # Run E2E tests
nx e2e tehwolfde-e2e    # Alternative E2E command
```

### Nx-specific Commands

```bash
nx affected:build        # Build only affected projects
nx affected:test        # Test only affected projects
nx affected:lint        # Lint only affected projects
nx dep-graph           # View dependency graph
```

## Project-specific conventions

- Component prefix: `tehw0lf`
- Styling: SCSS with Angular Material (purple-green theme)
- Testing: Jest for unit tests, Playwright for E2E
- Libraries are built with the `@nx/angular:library` executor and published from `dist/libs`

## Library Development

Each library in `libs/` is independently publishable with its own:

- `package.json` with version and dependencies
- `project.json` with build/test/lint targets
- TypeScript configs for library and production builds
- Jest configuration for testing

When working on libraries, test integration with the main app by importing via the path mapping.

## Design Tokens

The brand lives in `apps/tehwolfde/src/assets/styles/_tokens.scss` as CSS custom
properties: colour per theme under `body.dark` and `body.light`, and the
palette-independent values — type, weight, spacing, radius — on `:root`. It is
the single source of truth. Never hardcode a colour, and never put one in a Sass
variable: Sass compiles to one fixed value and cannot follow the theme.

The publishable libraries reference tokens with a fallback, in SCSS and in the
TypeScript style inputs alike: `var(--tw-accent, #cc7832)`,
`var(--tw-space-3, 12px)`. Keep the fallback (the dark value for colour) so
consumers without the token layer render as the component shipped.

Three rules that are easy to get wrong:

- Controls use `--tw-control-text`, not `--tw-accent`. The accent is tuned for the
  page ground and only reaches 3.79:1 on the control surface.
- Measure contrast against the surface a colour actually sits on, not against the page.
- Spacing is a 4px scale. Every spacing value in the app and the libraries sits
  on it; the only other lengths left are blur radii, which are not spacing.

**Every view of the tokens is generated, not written.** After changing
`_tokens.scss`, run:

```bash
npm run style-guide          # regenerate tools/style-guide/brand-tokens.html
npm run design-tokens        # regenerate the design system's tokens.css + tokens.json
npm run style-guide:check    # fails if the guide is stale
npm run design-tokens:check  # fails if either design-system file is stale
```

Both checks run ahead of `nx affected:lint`, so CI fails on a token change whose
generated output was never regenerated. Commit the regenerated files alongside
the tokens; all three are in `.prettierignore` because the checks compare bytes
and the formatter would rewrite them.

`tools/design-system/notes.json` is hand-written and holds one usage note per
token — the sentence the design system shows a reader. A token with no note, or
a note whose token no longer exists, fails `design-tokens:check`, so a new token
cannot reach the published system undescribed.

Republishing is manual for both — CI can reach neither of them. After a token
change: regenerate, commit, then republish to the same URLs so the shared links
stay current.

- Style guide: https://claude.ai/artifact/MFNLXbxcYzfEV1pa56mMwF
- Design system: https://claude.ai/artifact/N8SfD9v1qXKPjYuEA4LiPk

The design system reads `project/tokens.json`, not `tokens.css`. Publish the
generated `tools/design-system/tokens.json` to that path — the design system
keeps its files under `project/`, so the publish call names it
`project/tokens.json` with the artifact's URL.

`tools/design-system/sheet-chrome.css` is hand-written and appended verbatim to
the generated tokens. Editing it is correct; editing `tokens.css` is not.

## Version Bump Requirement

**IMPORTANT**: Every PR in this repository **must** include a version bump in `package.json`. CI uses the version tag for Docker artifact naming via `nx affected`. Without a bump, the security scan step fails because it cannot find a uniquely tagged artifact.

Steps required on every PR branch:

1. Bump the `version` field in `package.json` (patch increment unless the change warrants minor/major)
2. Run `npm install` immediately after to update `package-lock.json`
3. Commit both `package.json` and `package-lock.json` together
4. Never open a PR without this — CI will fail at the security scan step

## Pre-commit Validation Commands

The workspace rule — never commit what does not pass — applies here; these are
this repository's concrete commands for it.

### Primary Validation

```bash
npm run lint && npm run test && npm run build
```

### E2E Validation

```bash
npm run e2e
```

### Alternative Nx-specific Validation

```bash
npx nx run-many -t lint,test,build
npm run e2e
```

## Project-specific Instructions

Rules that apply to every repository — critical review, pre-commit validation,
`.gitignore` hygiene, feature-branch workflow — live in the global and workspace
`CLAUDE.md` and are not repeated here.

### Nx MCP server

This workspace has the Nx MCP server available. Use it for project-graph
inspection, generator runs, and task/CI troubleshooting instead of guessing at
workspace layout.

### Documentation lookups

Angular, Nx, Jest, Playwright and Angular Material move fast. Prefer Context7
over recalled knowledge when implementing against them, and check it for
migration notes when bumping those dependencies.
