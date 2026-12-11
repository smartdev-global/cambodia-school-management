import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const webPort = String(process.env.PORT || '3000');
const apiPort = String(process.env.API_PORT || (webPort === '5000' ? '5001' : '5000'));

function startProcess(name, command, args, cwd, envOverrides) {
  const child = spawn(command, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      ...envOverrides,
    },
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      console.error(`[${name}] exited with signal ${signal}`);
      process.exit(1);
    }
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      process.exit(code);
    }
  });

  return child;
}

const apiProc = startProcess(
  'api',
  'node',
  ['src/server.js'],
  path.join(rootDir, 'apps', 'api'),
  {
    PORT: apiPort,
    CORS_ORIGIN: process.env.CORS_ORIGIN || process.env.RENDER_EXTERNAL_URL || `http://localhost:${webPort}`,
    NEXT_REVALIDATE_URL: process.env.NEXT_REVALIDATE_URL || `http://127.0.0.1:${webPort}/api/revalidate`,
  }
);

const webProc = startProcess(
  'web',
  'pnpm',
  ['--filter', 'web', 'start'],
  rootDir,
  {
    PORT: webPort,
    API_PORT: apiPort,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${webPort}`,
  }
);

function shutdown(signal) {
  apiProc.kill(signal);
  webProc.kill(signal);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
