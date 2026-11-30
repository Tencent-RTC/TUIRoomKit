// Generates src/renderer/src/config/basic-info-config.ts from the tracked example.
//
// CI usage: pass SDKAPPID and SDKSECRETKEY (both required, injected from pipeline
// variables) and the file is (re)written with those values.
// Local usage: without the env vars the file is only created when missing, so the
// developer's own credentials are never overwritten.
//
// The real file is git-ignored because it holds the secret key used to sign UserSig.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const template = resolve(root, 'src/renderer/src/config/basic-info-config.example.ts');
const target = resolve(root, 'src/renderer/src/config/basic-info-config.ts');

const sdkAppId = (process.env.SDKAPPID || '').trim();
const secretKey = (process.env.SDKSECRETKEY || '').trim();

if (!existsSync(template)) {
  console.error(`[config][ERROR] template not found: ${template}`);
  process.exit(1);
}

// No pipeline variables: keep the developer's file untouched, create it when missing.
if (!sdkAppId && !secretKey) {
  if (existsSync(target)) {
    console.log('[config] basic-info-config.ts already exists, keep as-is.');
    process.exit(0);
  }
  copyFileSync(template, target);
  console.log('[config] Created basic-info-config.ts from the example template. Fill in SDKAPPID and SDKSECRETKEY before logging in.');
  process.exit(0);
}

if (!sdkAppId || !secretKey) {
  console.error('[config][ERROR] SDKAPPID and SDKSECRETKEY must be provided together (both are required in CI).');
  process.exit(1);
}
if (!/^\d+$/.test(sdkAppId) || Number(sdkAppId) <= 0) {
  console.error(`[config][ERROR] SDKAPPID must be a positive integer, got: ${sdkAppId}`);
  process.exit(1);
}

let content = readFileSync(template, 'utf8');
const replacements = [
  [/export const SDKAPPID = .*;/, `export const SDKAPPID = ${sdkAppId};`],
  [/export const SDKSECRETKEY = .*;/, `export const SDKSECRETKEY = ''/g, "\\'")}';`],
];
for (const [pattern, value] of replacements) {
  if (!pattern.test(content)) {
    console.error(`[config][ERROR] template is missing the declaration matched by ${pattern}`);
    process.exit(1);
  }
  content = content.replace(pattern, value);
}

writeFileSync(target, content);
// Never print the secret itself.
console.log(`[config] Wrote basic-info-config.ts (SDKAPPID=${sdkAppId}, SDKSECRETKEY=**** length=${secretKey.length}).`);
