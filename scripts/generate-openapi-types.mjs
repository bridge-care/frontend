import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_SPEC_SOURCE = path.resolve(
  process.cwd(),
  '../backend/docs/openapi/openapi.yaml'
);
const OUTPUT_FILE = path.resolve(process.cwd(), 'src/types/openapi.generated.ts');

function normalizeEol(content) {
  return content.replace(/\r\n/g, '\n').trimEnd() + '\n';
}

function isRemoteSource(source) {
  return source.startsWith('http://') || source.startsWith('https://');
}

async function resolveSpecFile(source, tempDir) {
  if (!isRemoteSource(source)) {
    const resolved = path.resolve(process.cwd(), source);
    if (!fs.existsSync(resolved)) {
      throw new Error(`OpenAPI spec file not found at ${resolved}`);
    }
    return resolved;
  }

  const response = await fetch(source);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch OpenAPI spec from ${source} (HTTP ${response.status})`
    );
  }
  const yamlText = await response.text();
  const downloadedPath = path.join(tempDir, 'openapi.yaml');
  fs.writeFileSync(downloadedPath, yamlText, 'utf8');
  return downloadedPath;
}

function runOpenApiGenerator(specFile, generatedOutPath) {
  const cliPath = path.resolve(
    process.cwd(),
    'node_modules/openapi-typescript/bin/cli.js'
  );
  if (!fs.existsSync(cliPath)) {
    throw new Error(`openapi-typescript CLI not found at ${cliPath}`);
  }
  execFileSync(process.execPath, [cliPath, specFile, '-o', generatedOutPath], {
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
}

async function main() {
  const isCheckMode = process.argv.includes('--check');
  const rawSource = process.env.OPENAPI_SPEC_SOURCE?.trim() || DEFAULT_SPEC_SOURCE;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bridgecare-openapi-'));

  try {
    const specFile = await resolveSpecFile(rawSource, tempDir);
    const tempOutPath = path.join(tempDir, 'openapi.generated.ts');
    runOpenApiGenerator(specFile, tempOutPath);

    const generated = normalizeEol(fs.readFileSync(tempOutPath, 'utf8'));

    if (isCheckMode) {
      if (!fs.existsSync(OUTPUT_FILE)) {
        console.error(`Generated file missing: ${OUTPUT_FILE}`);
        process.exitCode = 1;
        return;
      }
      const current = normalizeEol(fs.readFileSync(OUTPUT_FILE, 'utf8'));
      if (current !== generated) {
        console.error(
          `OpenAPI TypeScript definitions are out of sync with ${rawSource}. Run "bun run api:types".`
        );
        process.exitCode = 1;
        return;
      }
      console.log(`OpenAPI TypeScript definitions match ${rawSource}.`);
      return;
    }

    fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
    fs.writeFileSync(OUTPUT_FILE, generated, 'utf8');
    console.log(
      `Generated ${path.relative(process.cwd(), OUTPUT_FILE)} from ${rawSource}.`
    );
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
