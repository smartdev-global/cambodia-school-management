#!/usr/bin/env bash
set -euo pipefail

# One-time Ubuntu/Debian server bootstrap for Contabo VPS + Cloudflare + Nginx + PM2
# Usage (as root or with sudo):
#   sudo DOMAIN=robotechacademysiemreap.com bash deploy/setup-server.sh

DOMAIN="${DOMAIN:-robotechacademysiemreap.com}"
APP_DIR="${APP_DIR:-/var/www/cambodia-school-management}"
APP_USER="${APP_USER:-${SUDO_USER:-$USER}}"
REPO_URL="${REPO_URL:-https://github.com/chhamgit/cambodia-school-management.git}"

if [[ "$EUID" -ne 0 ]]; then
  echo "Please run this script with sudo: sudo DOMAIN=school.yourdomain.com bash deploy/setup-server.sh"
  exit 1
fi

echo "==> Updating apt packages and installing prerequisites..."
apt-get update -y
apt-get install -y curl git nginx ufw ca-certificates gnupg

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  echo "==> Installing Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

echo "==> Installing pnpm@9 and pm2..."
npm install -g pnpm@9 pm2

echo "==> Configuring UFW firewall (SSH, HTTP, HTTPS)..."
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> Preparing application directory: $APP_DIR (owner: $APP_USER)"
mkdir -p "$APP_DIR"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

if [[ ! -d "$APP_DIR/.git" ]]; then
  echo "==> Cloning repository into $APP_DIR..."
  sudo -u "$APP_USER" git clone --branch main "$REPO_URL" "$APP_DIR"
fi

mkdir -p "$APP_DIR/logs" /etc/ssl/cloudflare
chown -R "$APP_USER:$APP_USER" "$APP_DIR/logs"
chmod 700 /etc/ssl/cloudflare

echo "==> Configuring Nginx for domain: $DOMAIN"
NGINX_SRC="$APP_DIR/deploy/nginx/cambodia-school.conf"
NGINX_DEST="/etc/nginx/sites-available/cambodia-school"

sed "s/__DOMAIN__/${DOMAIN}/g" "$NGINX_SRC" > "$NGINX_DEST"
ln -sf "$NGINX_DEST" /etc/nginx/sites-enabled/cambodia-school
rm -f /etc/nginx/sites-enabled/default

echo "==> Enabling PM2 systemd startup for user: $APP_USER"
env PATH="$PATH:/usr/bin" pm2 startup systemd -u "$APP_USER" --hp "$(eval echo "~$APP_USER")" || true

cat <<EOF

====================================================================
Contabo server bootstrap complete!
====================================================================

Next steps before your first auto-deploy:

1. Install your Cloudflare Origin Certificate on this server:
   - Cloudflare Dashboard -> SSL/TLS -> Origin Server -> Create Certificate
   - Save certificate to: /etc/ssl/cloudflare/origin.pem
   - Save private key to: /etc/ssl/cloudflare/origin.key
   - Run:
       sudo chmod 600 /etc/ssl/cloudflare/origin.key
       sudo nginx -t && sudo systemctl reload nginx

2. Create production environment files on this server:
   - $APP_DIR/apps/api/.env
   - $APP_DIR/apps/web/.env.local
   (See deploy/README.md for exact templates.)

3. Run the first deploy manually as $APP_USER:
   cd $APP_DIR && bash deploy/deploy.sh main

4. Add GitHub Actions secrets (VPS_HOST, VPS_USER, VPS_SSH_KEY, etc.)
   so pushes to branch 'main' deploy automatically.
====================================================================
EOF
