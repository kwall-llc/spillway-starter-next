// Static output only (SPILLWAY_OUTPUT=static, README.md): empties what earlier builds read (.next/cache/fetch-cache) before the next
// one. A static build reads every page again (lib/spillway.ts) and Next removes nothing there, so a kept folder would only grow.
// The rest of .next/cache, which makes a build faster, stays. Runs before every build (prebuild).
import fs from 'node:fs';
import path from 'node:path';

for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(file); // never overrides a variable that is already set
  } catch {
    // no such file
  }
}

const CACHE = '.next/cache';
if ((process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase() === 'static' && fs.existsSync(CACHE)) {
  // It only saves space, so a folder that cannot be emptied does not stop the build.
  try {
    // A link to a folder outside the project may be shared with other projects: left as it is.
    const inside = path.relative(fs.realpathSync('.'), fs.realpathSync(CACHE));
    if (inside !== '..' && !inside.startsWith(`..${path.sep}`) && !path.isAbsolute(inside)) fs.rmSync(`${CACHE}/fetch-cache`, { recursive: true, force: true, maxRetries: 3 });
  } catch (err) {
    console.warn(`[spillway] ${CACHE}/fetch-cache could not be emptied (${err instanceof Error ? err.message : err}); the build goes on`);
  }
}
