// Fails when the built bundles of the libraries import each other in a cycle,
// or a bundle imports itself. `@nx/angular:library` builds such a package
// without an error, and lint does not see every way of writing the import.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const distLibs = join(root, 'dist/libs');

const bundles = [];
// Import specifier of an entry point, such as `@tehw0lf/x/webmcp`, to its bundle.
const entryPoints = new Map();

// A library that was not built (`affected:build`) has no directory and is left out.
for (const library of existsSync(distLibs) ? readdirSync(distLibs) : []) {
  const directory = join(distLibs, library);
  const manifest = JSON.parse(
    readFileSync(join(directory, 'package.json'), 'utf8')
  );
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    if (target.default) {
      entryPoints.set(
        join(manifest.name, subpath),
        join(directory, target.default)
      );
    }
  }
  const fesm = join(directory, 'fesm2022');
  bundles.push(
    ...readdirSync(fesm)
      .filter((file) => file.endsWith('.mjs'))
      .map((file) => join(fesm, file))
  );
}

// The builder writes `require()` of the source as `__require()`.
const requireNames = ['require', '__require', '__require.resolve'];

const isImportCall = (callee) =>
  callee.kind === ts.SyntaxKind.ImportKeyword ||
  requireNames.includes(callee.getText());

/** The module names of all static imports, re-exports, `import()` and `require` calls. */
function specifiers(file) {
  const names = [];
  const visit = (node) => {
    let name;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      name = node.moduleSpecifier;
    } else if (ts.isCallExpression(node) && isImportCall(node.expression)) {
      name = node.arguments[0];
    }
    if (name && ts.isStringLiteralLike(name)) {
      names.push(name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true
    )
  );
  return names;
}

const imports = new Map(
  bundles.map((file) => [
    file,
    specifiers(file)
      .map((name) =>
        name.startsWith('.')
          ? resolve(dirname(file), name)
          : entryPoints.get(name)
      )
      .filter(Boolean)
  ])
);

const done = new Set();
const cycles = [];
function walk(file, path) {
  if (path.includes(file)) {
    cycles.push([...path.slice(path.indexOf(file)), file]);
    return;
  }
  if (done.has(file)) {
    return;
  }
  for (const next of imports.get(file) ?? []) {
    walk(next, [...path, file]);
  }
  done.add(file);
}
bundles.forEach((file) => walk(file, []));

if (cycles.length > 0) {
  console.error('Circular imports between built library bundles:');
  for (const cycle of cycles) {
    console.error(
      `  ${cycle.map((file) => relative(root, file)).join('\n    -> ')}`
    );
  }
  process.exit(1);
}
console.log(`Entry points: no circular imports in ${bundles.length} bundles.`);
