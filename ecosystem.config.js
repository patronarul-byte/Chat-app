module.exports = {
  apps: [
    {
      name: 'chatapp-api',
      script: 'src/server.js',
      instances: 'max',           // one per CPU core
      exec_mode: 'cluster',       // use cluster mode for multi-core
      watch: false,
      max_memory_restart: '512M',

      // ── Environment ──────────────────────────────────────────
      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },

      // ── Logging ──────────────────────────────────────────────
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      merge_logs: true,
      log_type: 'json',

      // ── Restart Policy ───────────────────────────────────────
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 4000,
      autorestart: true,

      // ── Graceful Shutdown ────────────────────────────────────
      kill_timeout: 10000,
      listen_timeout: 8000,
      shutdown_with_message: true,

      // ── Cluster Config ───────────────────────────────────────
      wait_ready: true,
      node_args: '--max-old-space-size=512',
    },
  ],

  deploy: {
    production: {
      user: 'deploy',
      host: 'chatapp.yourdomain.com',
      ref: 'origin/main',
      repo: 'git@github.com:arulpatron/chatapp.git',
      path: '/var/www/chatapp',
      'pre-deploy-local': '',
      'post-deploy': 'npm ci --only=production && npm run migrate && pm2 reload ecosystem.config.js --env production',
      'pre-setup': '',
    },
  },
};
