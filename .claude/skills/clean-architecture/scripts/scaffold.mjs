#!/usr/bin/env node
// Creates a new clean-architecture project (backend or frontend) and installs this skill into it at
// <target>/.claude/skills/<skill-name>/, so every project carries its own local copy (nothing global).
//
// Usage:
//   node scaffold.mjs <target-dir> [--type backend|frontend] [--no-composition] [--name <project-name>]
//
//   --type            backend (Express API, default) or frontend (React + Vite)
//   --no-composition  no central src/app.composition.*; each module wires itself in <module>/<module>.composition.*
//   --name            package name (defaults to the target directory name)
//
// It refuses to overwrite existing files, and stops before writing anything if a file would be clobbered.

import {cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const args = process.argv.slice(2);
const option = (flag) => {
    const index = args.indexOf(flag);
    return index === -1 ? undefined : args[index + 1];
};
const targetArg = args.find((arg, i) => !arg.startsWith('--') && !['--type', '--name'].includes(args[i - 1]));
const type = option('--type') ?? 'backend';
const noComposition = args.includes('--no-composition');

if (!targetArg || !['backend', 'frontend'].includes(type)) {
    console.error('Usage: node scaffold.mjs <target-dir> [--type backend|frontend] [--no-composition] [--name <project-name>]');
    process.exit(1);
}

const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const templateDir = join(skillDir, 'assets', `${type}-template`);
const variantDir = join(skillDir, 'assets', 'variants', `${type}-no-composition`);
const target = resolve(targetArg);
const projectName = (option('--name') ?? basename(target)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
const skillTarget = join(target, '.claude/skills', basename(skillDir));

function listFiles(dir) {
    return readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry);
        return statSync(full).isDirectory() ? listFiles(full) : [full];
    });
}

// Template files, minus the central composition root when --no-composition is set.
// The template stores `.gitignore` as `gitignore` so packaging tools don't drop it.
const planned = new Map();
for (const file of listFiles(templateDir)) {
    const rel = relative(templateDir, file);
    if (noComposition && /^src\/app\.composition\.tsx?$/.test(rel)) continue;
    planned.set(rel === 'gitignore' ? '.gitignore' : rel, file);
}
// The variant overlay replaces files (e.g. main.ts/main.tsx that mounts modules directly).
if (noComposition) {
    for (const file of listFiles(variantDir)) planned.set(relative(variantDir, file), file);
}
const projectFiles = [...planned].map(([rel, from]) => ({from, to: join(target, rel)}));
const skillFiles = listFiles(skillDir)
    .filter((file) => !file.startsWith(join(skillDir, 'evals')))
    .map((file) => ({from: file, to: join(skillTarget, relative(skillDir, file))}));
const copies = [...projectFiles, ...skillFiles];

const clashes = copies.filter(({to}) => existsSync(to)).map(({to}) => relative(target, to));
if (clashes.length) {
    console.error('Refusing to overwrite existing files:\n  ' + clashes.join('\n  '));
    process.exit(1);
}

for (const {from, to} of copies) {
    mkdirSync(dirname(to), {recursive: true});
    cpSync(from, to);
}

// Fill in placeholders: the project name everywhere, and the chosen wiring style in AGENTS.md.
const ext = type === 'frontend' ? 'tsx' : 'ts';
const wiringMode = noComposition
    ? `per-module composition (\`src/<module>/<module>.composition.${ext}\`, mounted from \`src/main.${ext}\`)`
    : `a central composition root (\`src/app.composition.${ext}\`)`;
for (const {to} of projectFiles) {
    const content = readFileSync(to, 'utf8');
    if (!content.includes('__PROJECT_NAME__') && !content.includes('__WIRING_MODE__')) continue;
    writeFileSync(to, content.replaceAll('__PROJECT_NAME__', projectName).replaceAll('__WIRING_MODE__', wiringMode));
}

console.log(`Scaffolded a ${type} project (${noComposition ? 'per-module composition' : 'central composition root'}) `
    + `with ${projectFiles.length} files into ${target} (package name: ${projectName}).`);
console.log(`Installed the skill locally at ${relative(target, skillTarget)} (${skillFiles.length} files).`);
console.log(`Next: cd into it, run \`npm install\`, then \`npx tsc\` and \`npm test\`${type === 'frontend' ? ' (and `npm run build`)' : ''}.`);
