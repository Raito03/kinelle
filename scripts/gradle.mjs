// Runs the Android Gradle wrapper on Windows, Mac and Linux: node scripts/gradle.mjs <tasks...>
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../android/', import.meta.url));
// Full path: Windows may be set not to run programs from the current folder
const wrapper = join(cwd, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
const { status } = spawnSync(wrapper, process.argv.slice(2), { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(status ?? 1);
