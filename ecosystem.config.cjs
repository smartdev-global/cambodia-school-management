const path = require('path');

const ROOT_DIR = __dirname;

module.exports = {
  apps: [
    {
      name: 'cambodia-school-api',
      cwd: path.join(ROOT_DIR, 'apps', 'api'),
      script: 'src/server.js',
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      kill_timeout: 5000,
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      out_file: path.join(ROOT_DIR, 'logs', 'api-out.log'),
      error_file: path.join(ROOT_DIR, 'logs', 'api-error.log'),
      merge_logs: true,
      time: true,
    },
    {
      name: 'cambodia-school-web',
      cwd: path.join(ROOT_DIR, 'apps', 'web'),
      script: 'node_modules/next/dist/bin/next',
      args: 'start -H 127.0.0.1 -p 3000',
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      kill_timeout: 5000,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        API_PORT: 5000,
      },
      out_file: path.join(ROOT_DIR, 'logs', 'web-out.log'),
      error_file: path.join(ROOT_DIR, 'logs', 'web-error.log'),
      merge_logs: true,
      time: true,
    },
  ],
};
