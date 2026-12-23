#!/usr/bin/env node
// Scans src/ of a clean-architecture project (backend or frontend) and reports imports that break the
// dependency rule or the TypeScript conventions. Exit code 1 when violations are found.
// Usage: node check-architecture.mjs [project-root]   (defaults to the current directory)
//
// Layout understood:
//   src/main.ts(x), src/app.composition.ts(x)       entry point / optional central composition root: may import anything
//   src/<module>/<module>.composition.ts(x)         optional per-module composition: own module + shared + platform
//   src/<module>/<layer>/...                         layer = domain | application | infrastructure | presentation
//   src/shared/...                                   shared kernel, importable by every module
//   src/app/... (Next.js, Expo Router)               the framework's route files: entry points, may import anything
//   src/server/... (backend), src/ui/... (frontend)  delivery platform, importable by presentation and composition
//
// Rules checked:
//   - domain imports only domain; application imports only domain/application; neither imports packages
//     (express, zod, react, ...) or touches fetch / window / document / localStorage / sessionStorage
//     A monorepo that keeps shared entities, contracts and errors in a package of its own names it in package.json,
//     and domain and application may import it: "cleanArchitecture": {"sharedDomainPackages": ["@scope/domain"]}
//   - infrastructure never imports application or presentation
//   - a feature module never imports another feature module
//   - relative imports end in .ts/.tsx (stylesheets aside); nothing imports the entry point or the central composition root
//   - use cases never instantiate concrete classes or call new Date() / crypto.randomUUID()
//   - use case constructors take one destructured `<Action>Dependencies` object, never positional parameters
//   - no enums, no constructor parameter properties

import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {basename, dirname, join, relative, resolve, sep} from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const srcDir = join(root, 'src');
if (!existsSync(srcDir)) {
    console.error(`No src/ directory found in ${root}`);
    process.exit(2);
}

const packageFile = join(root, 'package.json');
const sharedDomainPackages = existsSync(packageFile)
    ? JSON.parse(readFileSync(packageFile, 'utf8')).cleanArchitecture?.sharedDomainPackages ?? []
    : [];

const PLATFORM_MODULES = ['server', 'ui'];
const LAYERS = ['domain', 'application', 'infrastructure', 'presentation'];

function listSources(dir) {
    return readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) return listSources(full);
        return /\.tsx?$/.test(full) && !full.endsWith('.d.ts') ? [full] : [];
    });
}

// src/payments/domain/x.ts           -> {module: 'payments', layer: 'domain'}
// src/payments/payments.composition.ts -> {module: 'payments', layer: 'composition'}
// src/main.ts, src/app.composition.ts, src/app/** -> {module: null, layer: 'root'}
function locate(file) {
    const parts = relative(srcDir, file).split(sep);
    if (parts.length < 2 || parts[0] === 'app') return {module: null, layer: 'root'};
    if (parts.length === 2) {
        return /\.composition\.tsx?$/.test(parts[1])
            ? {module: parts[0], layer: 'composition'}
            : {module: parts[0], layer: 'module-root'};
    }
    return {module: parts[0], layer: parts[1]};
}

const importRe = /^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm;
const allowedLayers = {
    domain: ['domain'],
    application: ['domain', 'application'],
    infrastructure: ['domain', 'infrastructure'],
    presentation: ['domain', 'application', 'presentation'],
    composition: [...LAYERS, 'composition'],
};
const violations = [];

for (const file of listSources(srcDir)) {
    const rel = relative(root, file);
    const from = locate(file);
    if (from.layer === 'root') continue; // entry point and central composition root may import anything

    // Strip comments so commented-out examples are not reported.
    const code = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');

    const isInner = ['domain', 'application'].includes(from.layer);

    for (const match of code.matchAll(importRe)) {
        const spec = match[1] ?? match[2];

        if (!spec.startsWith('.')) {
            if (isInner && !spec.startsWith('node:') && !sharedDomainPackages.includes(spec)) {
                violations.push(`${rel}: ${from.layer} imports external package "${spec}"`);
            }
            continue;
        }
        if (/\.css$/.test(spec)) continue;
        if (!/\.tsx?$/.test(spec)) violations.push(`${rel}: relative import "${spec}" must end in .ts or .tsx`);

        const to = locate(resolve(dirname(file), spec));
        if (to.layer === 'root') {
            violations.push(`${rel}: imports the entry point/central composition root "${spec}"`);
            continue;
        }

        const sameOrShared = to.module === from.module || to.module === 'shared';
        const usesPlatform = PLATFORM_MODULES.includes(to.module)
            && (['presentation', 'composition'].includes(from.layer) || PLATFORM_MODULES.includes(from.module));
        if (!sameOrShared && !usesPlatform) {
            violations.push(`${rel}: module "${from.module}" imports module "${to.module}" ("${spec}")`);
        }

        const allowed = allowedLayers[from.layer];
        if (allowed && !allowed.includes(to.layer)) {
            violations.push(`${rel}: ${from.layer} imports ${to.layer} ("${spec}")`);
        }
    }

    if (isInner && /\b(fetch|window|document|localStorage|sessionStorage)\s*[.(]/.test(code)) {
        violations.push(`${rel}: ${from.layer} touches the browser or network directly (use a repository/service interface)`);
    }
    if (from.layer === 'application') {
        if (/new\s+(InMemory|Http|Postgres|Mongo|Prisma|Sql|Crypto|System)\w*\s*\(/.test(code)) {
            violations.push(`${rel}: use case instantiates a concrete dependency (inject an interface instead)`);
        }
        if (/new Date\(\s*\)|crypto\.randomUUID\(/.test(code)) {
            violations.push(`${rel}: use case reads time/ids directly (inject Clock / IdGenerator)`);
        }
        const ctorParams = /constructor\s*\(([^)]*)\)/.exec(code)?.[1].trim();
        if (file.endsWith('.use-case.ts') && ctorParams && !ctorParams.startsWith('{')) {
            violations.push(`${rel}: use case constructor takes positional parameters (take one destructured <Action>Dependencies object)`);
        }
    }
    if (/constructor\s*\(\s*(private|public|protected|readonly)\s/.test(code)) {
        violations.push(`${rel}: constructor parameter properties are not allowed (erasableSyntaxOnly)`);
    }
    if (/^\s*(export\s+)?(declare\s+)?(const\s+)?enum\s/m.test(code)) {
        violations.push(`${rel}: enums are not allowed; use a const array + union type`);
    }
    if (from.layer === 'module-root') {
        violations.push(`${rel}: only <module>.composition.ts(x) may sit directly in a module folder (found "${basename(file)}")`);
    }
}

if (violations.length) {
    console.log(`Found ${violations.length} architecture violation(s):`);
    for (const v of violations) console.log('  - ' + v);
    process.exit(1);
}
console.log('No architecture violations found.');
