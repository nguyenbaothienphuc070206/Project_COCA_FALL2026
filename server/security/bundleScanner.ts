/**
 * Test-only static bundle & client source scanner for secret leaks and dangerouslySetInnerHTML.
 * Kept separate from runtime securityControls.ts so Next.js standalone NFT never traces fs.readdirSync(process.cwd()) into API routes.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getServerEnv } from '../config/env';

export function scanClientBundleForSecrets(rootDir: string = process.cwd()): {
  passed: boolean;
  secretViolations: string[];
  xssViolations: string[];
  filesScanned: number;
} {
  const secretViolations: string[] = [];
  const xssViolations: string[] = [];
  let filesScanned = 0;

  const forbiddenEnvRefs = [
    'process.env.GEMINI_API_KEY',
    'process.env.GOOGLE_BOOKS_API_KEY',
    'process.env.EVAL_ADMIN_TOKEN',
    'process.env.BOT_PROTECTION_SECRET_KEY',
    'process.env.FIREBASE_SERVICE_ACCOUNT_TOKEN',
    'NEXT_PUBLIC_GEMINI_API_KEY',
    'NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY',
    'NEXT_PUBLIC_EVAL_ADMIN_TOKEN',
  ];

  const googleApiKeyRegex = /AIzaSy[A-Za-z0-9_-]{33}/;

  const env = getServerEnv();
  const runtimeSecretValues = [
    env.geminiApiKey,
    env.googleBooksApiKey,
    env.evalAdminToken,
    env.botProtectionSecretKey,
    process.env.FIREBASE_SERVICE_ACCOUNT_TOKEN || '',
  ].filter(
    (v) =>
      v &&
      v.length >= 10 &&
      v !== 'MY_GEMINI_API_KEY' &&
      !v.startsWith('test-'),
  );

  function walkClientFiles(
    dirPath: string,
    isClientOnlyTree: boolean,
    checkXssProperty: boolean,
  ): void {
    if (!fs.existsSync(dirPath)) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name === 'node_modules' ||
          entry.name === 'api' ||
          entry.name === '.git'
        ) {
          continue;
        }
        walkClientFiles(fullPath, isClientOnlyTree, checkXssProperty);
      } else if (
        entry.isFile() &&
        /\.(ts|tsx|js|mjs)$/.test(entry.name) &&
        !entry.name.endsWith('.test.ts')
      ) {
        let content = '';
        try {
          content = fs.readFileSync(fullPath, 'utf8');
        } catch {
          continue;
        }
        const isClientFile =
          isClientOnlyTree ||
          content.startsWith("'use client'") ||
          content.startsWith('"use client"');

        if (!isClientFile) continue;
        filesScanned += 1;
        const relPath = path.relative(rootDir, fullPath);

        for (const forbidden of forbiddenEnvRefs) {
          if (content.includes(forbidden)) {
            secretViolations.push(`${relPath}: contains forbidden '${forbidden}'`);
          }
        }

        for (const secretVal of runtimeSecretValues) {
          if (content.includes(secretVal)) {
            secretViolations.push(
              `${relPath}: contains leaked runtime secret value`,
            );
          }
        }

        if (googleApiKeyRegex.test(content)) {
          secretViolations.push(
            `${relPath}: contains hardcoded Google API key pattern (AIzaSy...)`,
          );
        }

        if (checkXssProperty && content.includes('dangerouslySetInnerHTML')) {
          xssViolations.push(
            `${relPath}: contains forbidden dangerouslySetInnerHTML`,
          );
        }
      }
    }
  }

  walkClientFiles(path.join(rootDir, 'src'), true, true);
  walkClientFiles(path.join(rootDir, 'app'), false, true);

  const nextStaticChunksDir = path.join(rootDir, '.next', 'static', 'chunks');
  if (fs.existsSync(nextStaticChunksDir)) {
    walkClientFiles(nextStaticChunksDir, true, false);
  }

  return {
    passed: secretViolations.length === 0 && xssViolations.length === 0,
    secretViolations,
    xssViolations,
    filesScanned,
  };
}
