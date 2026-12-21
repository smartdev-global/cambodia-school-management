# Contabo VPS + Cloudflare Auto-Deployment Guide

Every push to branch `main` triggers [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml):
1. Runs API tests (`pnpm test`) and verifies the Next.js build (`pnpm run build:web`).
2. Connects to your Contabo VPS over SSH and runs `deploy/deploy.sh main`.
3. Pulls `origin/main`, installs dependencies, builds Next.js, reloads PM2 (`ecosystem.config.cjs`), and verifies local health checks (with automatic rollback on failure).
4. Optionally purges Cloudflare cache if Cloudflare secrets are configured.

---

## 1. One-Time Contabo VPS Bootstrap

SSH into your Contabo VPS and run:

```bash
git clone https://github.com/chhamgit/cambodia-school-management.git /tmp/csm-setup
sudo DOMAIN=robotechacademysiemreap.com bash /tmp/csm-setup/deploy/setup-server.sh
rm -rf /tmp/csm-setup
```

This installs Node.js 20, `pnpm@9`, `pm2`, `nginx`, configures UFW (`22`, `80`, `443`), clones the repo into `/var/www/cambodia-school-management`, and installs the Nginx config.

---

## 2. Cloudflare DNS & Origin SSL Setup

1. **DNS Records**:
   - In Cloudflare → **DNS → Records**, add two `A` records:
     - **Name**: `@` → **IPv4**: `185.215.166.76` → **Proxied (Orange Cloud)**
     - **Name**: `www` → **IPv4**: `185.215.166.76` → **Proxied (Orange Cloud)**
2. **SSL/TLS Mode**:
   - In Cloudflare → **SSL/TLS → Overview**, select **Full (strict)**.
3. **Origin Certificate**:
   - In Cloudflare → **SSL/TLS → Origin Server → Create Certificate** (RSA 2048, 15 years).
   - Save the certificate and private key on your Contabo VPS:
     ```bash
     sudo nano /etc/ssl/cloudflare/origin.pem
     sudo nano /etc/ssl/cloudflare/origin.key
     sudo chmod 600 /etc/ssl/cloudflare/origin.key
     sudo nginx -t && sudo systemctl reload nginx
     ```
4. **Recommended Cloudflare Cache Rules**:
   - Bypass cache for `/api/*` and `/admin/*` so dynamic API and admin responses are never cached at the edge.

---

## 3. Production Environment Files on Contabo

Create these two files on your Contabo VPS (they are gitignored and preserved across deploys):

### `/var/www/cambodia-school-management/apps/api/.env`
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cambodia_school_cms?retryWrites=true&w=majority
JWT_SECRET=<generate-a-strong-random-32+char-secret>
JWT_EXPIRES_IN=1d
JWT_REFRESH_SECRET=<generate-a-different-strong-random-32+char-secret>
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=https://robotechacademysiemreap.com,https://www.robotechacademysiemreap.com
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=10
NEXT_REVALIDATE_URL=http://127.0.0.1:3000/api/revalidate
REVALIDATE_SECRET=<generate-a-strong-random-secret>
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### `/var/www/cambodia-school-management/apps/web/.env.local`
```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://robotechacademysiemreap.com/api/v1
NEXT_PUBLIC_SITE_URL=https://robotechacademysiemreap.com
REVALIDATE_SECRET=<same-value-as-api-REVALIDATE_SECRET>
```

> Generate strong secrets quickly with: `openssl rand -hex 32`

Run your first manual deploy to confirm everything starts cleanly:
```bash
cd /var/www/cambodia-school-management
bash deploy/deploy.sh main
```

---

## 4. GitHub Actions Secrets & Variables

In your GitHub repo → **Settings → Secrets and variables → Actions**:

### Repository Secrets
| Secret | Required | Description |
| --- | --- | --- |
| `VPS_HOST` | Yes | Contabo VPS IPv4 address (or non-proxied SSH hostname) |
| `VPS_USER` | Yes | SSH user on Contabo (e.g. `ubuntu` or `deploy`) |
| `VPS_SSH_KEY` | Yes | Private SSH key matching `~/.ssh/authorized_keys` on Contabo |
| `VPS_PORT` | No | SSH port (defaults to `22`) |
| `VPS_APP_DIR` | No | App path on VPS (defaults to `/var/www/cambodia-school-management`) |
| `CLOUDFLARE_ZONE_ID` | No | Cloudflare Zone ID (enables automatic cache purge after deploy) |
| `CLOUDFLARE_API_TOKEN` | No | Cloudflare API Token with `Zone.Cache Purge` permission |

### Repository Variables (optional)
| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Used during CI build check (`https://robotechacademysiemreap.com/api/v1`) |
| `NEXT_PUBLIC_SITE_URL` | Used during CI build check (`https://robotechacademysiemreap.com`) |

> **Tip (Dedicated Deploy SSH Key)**:
> On your local machine or VPS, generate a dedicated key pair with no passphrase:
> ```bash
> ssh-keygen -t ed25519 -C "github-actions-contabo" -f ~/.ssh/contabo_deploy -N ""
> cat ~/.ssh/contabo_deploy.pub >> ~/.ssh/authorized_keys
> ```
> Copy the contents of `~/.ssh/contabo_deploy` into the `VPS_SSH_KEY` GitHub secret.

---

## 5. Useful Operations Commands on Contabo

```bash
# Check running processes
pm2 status

# Tail live logs
pm2 logs cambodia-school-api
pm2 logs cambodia-school-web

# Manual re-deploy from main
cd /var/www/cambodia-school-management && bash deploy/deploy.sh main

# Test & reload Nginx
sudo nginx -t && sudo systemctl reload nginx
```
