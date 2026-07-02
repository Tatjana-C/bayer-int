# Skill: Bayer Vibe Platform Deployment

> **Purpose:** When you clone a repo created from the Bayer VibeCoding template, this skill tells you how the platform works so you can write code that deploys successfully on first push.
>
> **When to use:** Every time you start coding in a freshly cloned VibeCoding template repo. Read this BEFORE writing any code.
>
> **What this is:** The template provides a pre-wired Docker + Traefik deployment pipeline. You just write code in the right places, follow the rules, and `git push`. The platform builds containers and deploys automatically.

---

## How the Platform Works

```
You push to GitHub (bayer-int)
       |
GitHub Actions workflow (.github/workflows/deploy.yml) triggers
       |
Builds Docker containers for frontend + backend (+ optional database)
       |
Deploys to Bayer cloud with Traefik reverse proxy
       |
Live at: https://<REPO_NAME>.vibe.992872368362.cloud.bayer.com
```

No local testing, no manual Docker builds, no CI/CD configuration needed — it's all in the template already.

---

## Project Structure (REQUIRED)

```
your-repo/
├── frontend/
│   ├── Dockerfile              ← MUST exist (copy from template)
│   ├── nginx.conf              ← Already configured, do not modify
│   └── [your HTML/CSS/JS]      ← Your frontend code here
│
├── backend/
│   ├── Dockerfile              ← MUST exist (copy from template)
│   └── [your server code]      ← server.js or app.py
│
├── database/                   ← OPTIONAL
│   ├── Dockerfile              ← Copy from template if needed
│   └── init/init.sql           ← Database schema
│
├── snippets/                   ← Code snippets/examples (reference only)
├── docs/                       ← Documentation
├── .github/workflows/          ← Deploy workflow (already configured)
└── AI-REQUIREMENTS.md          ← Platform rules
```

---

## Step 1: First Thing After Cloning — Copy Dockerfile Templates

The template ships with multiple Dockerfile variants. You must copy the right one to create the actual `Dockerfile` the build expects.

### Frontend (pick one)

```bash
# For vanilla HTML/CSS/JS (no build step)
cp frontend/Dockerfile.vanilla frontend/Dockerfile

# For React (runs npm run build)
cp frontend/Dockerfile.react frontend/Dockerfile
```

### Backend (pick one)

```bash
# For Node.js / Express
cp backend/Dockerfile.node backend/Dockerfile

# For Python / FastAPI
cp backend/Dockerfile.python backend/Dockerfile
```

### Database (optional, pick one)

```bash
cp database/Dockerfile.postgres database/Dockerfile   # PostgreSQL
cp database/Dockerfile.mysql database/Dockerfile       # MySQL
cp database/Dockerfile.pgvector database/Dockerfile    # PostgreSQL + pgvector
cp database/Dockerfile.chroma database/Dockerfile      # ChromaDB
cp database/Dockerfile.qdrant database/Dockerfile      # Qdrant
```

**If you skip this step, the build WILL fail.** The workflow looks for `frontend/Dockerfile` and `backend/Dockerfile` (the exact names, not the templates).

---

## Step 2: The 5 Critical Rules

### Rule 1: Health Endpoints are MANDATORY

The platform health-checks each container. If it doesn't respond, the container is killed.

**Frontend** — already handled in `nginx.conf`:
```nginx
location /health {
    return 200 'OK';
    add_header Content-Type text/plain;
}
```

**Backend — YOU MUST ADD THIS:**

Node.js/Express:
```javascript
app.get('/health', (req, res) => res.json({ status: 'ok' }));
```

Python/FastAPI:
```python
@app.get("/health")
def health():
    return {"status": "ok"}
```

### Rule 2: Ports are FIXED

| Component | Port | Why |
|-----------|------|-----|
| Frontend (nginx) | **80** | Configured in nginx.conf, Traefik expects it |
| Backend | **3000** | Traefik routes to this port |

```javascript
// Backend MUST use 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT);
```

### Rule 3: API Routing — The #1 Deployment Mistake

Traefik sits between frontend and backend as a reverse proxy. It **strips the `/api` prefix** before forwarding to the backend.

```
Frontend calls:   fetch('/api/users')     ← WITH /api prefix
                        |
                   Traefik strips /api
                        |
Backend receives: GET /users              ← WITHOUT /api prefix
```

**NEVER put `/api` in backend route definitions:**

```javascript
// CORRECT
app.get('/users', (req, res) => { ... });
app.post('/data', (req, res) => { ... });

// WRONG — will return 404
app.get('/api/users', (req, res) => { ... });
```

**ALWAYS use `/api` prefix in frontend fetch calls:**

```javascript
// CORRECT
fetch('/api/users')
fetch('/api/data', { method: 'POST', body: ... })

// WRONG — bypasses Traefik routing
fetch('/users')
```

### Rule 4: nginx.conf Format

The nginx.conf must contain ONLY a `server {}` block. The Docker image provides the outer `http {}` and `events {}` wrapper.

```nginx
# CORRECT — just the server block
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location /health {
        return 200 'OK';
        add_header Content-Type text/plain;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```nginx
# WRONG — will crash the container
events { }
http {
    server {
        listen 80;
    }
}
```

### Rule 5: WebSocket Connections

If using Socket.IO or WebSockets:

```javascript
// Frontend — use this EXACTLY
const socket = io(window.location.origin);
```

---

## Step 3: Where to Put Your Code

### Frontend (Vanilla HTML/CSS/JS)

Put files directly in `frontend/`:

```
frontend/
├── Dockerfile           ← copied from template
├── nginx.conf           ← do not modify
├── index.html           ← your main page
├── styles.css
├── app.js
└── images/
```

### Frontend (React)

```
frontend/
├── Dockerfile           ← copied from Dockerfile.react
├── nginx.conf
├── package.json
├── src/
│   ├── App.js
│   ├── index.js
│   └── ...
└── public/
```

The React Dockerfile runs `npm run build` and serves the build output via nginx.

### Backend (Node.js/Express)

```
backend/
├── Dockerfile           ← copied from Dockerfile.node
├── package.json
├── src/
│   └── index.js         ← entry point (must have /health endpoint)
└── ...
```

### Backend (Python/FastAPI)

```
backend/
├── Dockerfile           ← copied from Dockerfile.python
├── requirements.txt
├── app.py               ← or main.py (must have /health endpoint)
└── ...
```

---

## Step 4: Secrets / Environment Variables

For API keys and secrets, use GitHub Actions secrets. The template maps them to container environment variables.

| GitHub Secret Name | Available in Backend Code As |
|--------------------|------------------------------|
| `APP_OPENAI_KEY` | `process.env.OPENAI_KEY` |
| `APP_API_KEY` | `process.env.API_KEY` |
| `APP_SECRET_1` | `process.env.SECRET_1` |

**How to add:** GitHub → Your Repo → Settings → Secrets and variables → Actions → New repository secret

**Note:** The `APP_` prefix in the GitHub secret name is stripped when passed to the container. So `APP_OPENAI_KEY` becomes `OPENAI_KEY` in `process.env`.

---

## Step 5: Git Push Workflow

### Basic Push

```bash
git add .
git commit -m "feat: description of changes"
git push origin master
```

Wait 2-3 minutes. Your app is live at:
`https://<REPO_NAME>.vibe.992872368362.cloud.bayer.com`

### Important: Auto-Workflows Create Commits

The template has automated workflows (like "Bump Template Version") that create commits after each push. This means the remote may be ahead of your local after you push.

**Always sync before pushing:**

```bash
# Fetch latest from remote
git fetch origin

# Rebase your changes on top
git rebase origin/master

# Push
git push -v origin master
```

**Or simply wait ~30 seconds** after your last push before pushing again.

### Verify Push Succeeded

```bash
git status
```

- "Your branch is up to date with 'origin/master'" = success
- "Your branch is ahead of 'origin/master' by X commit(s)" = push didn't go through, try again

**Always use `-v` (verbose) flag** to see actual push output: `git push -v origin master`

---

## VPN & Proxy (Bayer Corporate Network)

Git commands will fail on VPN without proxy configuration.

### Set Proxy

```bash
# Bash (per session)
export HTTPS_PROXY="http://CWID:Password@10.185.190.100:8080"

# PowerShell (per session)
$env:HTTPS_PROXY = "http://CWID:Password@10.185.190.100:8080"

# Persistent for git
git config --global http.proxy "http://CWID:Password@10.185.190.100:8080"
git config --global https.proxy "http://CWID:Password@10.185.190.100:8080"
```

Replace `CWID` and `Password` with your Bayer credentials.

### Remove Proxy (off VPN)

```bash
git config --global --unset http.proxy
git config --global --unset https.proxy
```

### Symptoms When Proxy is Missing

- `git fetch` / `git push` hangs indefinitely
- `Recv failure: Connection was reset`
- `fatal: unable to access 'https://github.com/bayer-int/...'`

> **Note:** This applies to Cisco AnyConnect VPN. If you have Netskope, proxy may not be needed.

---

## OneDrive Pitfalls

If your repo is cloned inside OneDrive-synced folders:

| Problem | Solution |
|---------|----------|
| File deletion fails | Use `-ErrorAction SilentlyContinue` (PowerShell) |
| Git shows stale state | OneDrive caches git objects — use `cmd /c "git command 2>&1"` |
| `.git` folder locked | Wait a few seconds, or use absolute paths |
| `git push` exits 0 but didn't push | Always verify with `git status` after push |

---

## Git Troubleshooting

| Problem | Solution |
|---------|----------|
| `git fetch` produces no output | `git update-ref -d refs/remotes/origin/master` then `git pull origin master --rebase` |
| Push rejected (non-fast-forward) | `git pull origin master --rebase` then push |
| Tracking refs outdated | `git fetch origin +refs/heads/master:refs/remotes/origin/master` |
| `npm ci` failed in build | Use `npm install --omit=dev` in Dockerfile instead |
| Repo not authorized | Contact Platform Admin to whitelist the repo |

---

## Common Build/Deploy Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Health check failed | No `/health` endpoint on backend | Add `app.get('/health', ...)` |
| 502 Bad Gateway | Backend not on port 3000 | Set `PORT = 3000` |
| Container won't start | `events {}` or `http {}` in nginx.conf | Remove them — only `server {}` allowed |
| API returns 404 | Backend routes include `/api` | Remove `/api` from route definitions |
| Build failed | `frontend/Dockerfile` or `backend/Dockerfile` missing | Copy from template file |
| `npm ci` failed | Missing `package-lock.json` | Change Dockerfile to use `npm install --omit=dev` |

---

## Pre-Push Checklist

Before every `git push`:

- [ ] `frontend/Dockerfile` exists (copied from template, not just template files)
- [ ] `backend/Dockerfile` exists (copied from template)
- [ ] Backend has `GET /health` endpoint returning `{ "status": "ok" }`
- [ ] Backend listens on port **3000**
- [ ] Backend routes do **NOT** include `/api` prefix
- [ ] Frontend API calls **DO** use `/api/*` prefix
- [ ] nginx.conf has only `server {}` block (no `events {}` or `http {}`)
- [ ] `git fetch origin && git rebase origin/master` done before push (avoid conflicts with auto-workflows)

---

## Quick Reference

| What | Value |
|------|-------|
| Template source | `bayer-int/VibeCodingRepository` (GitHub template) |
| Default branch | `master` |
| Frontend port | 80 (nginx, inside container) |
| Backend port | 3000 |
| Deploy workflow | `.github/workflows/deploy.yml` |
| Live URL pattern | `https://<REPO_NAME>.vibe.992872368362.cloud.bayer.com` |
| Proxy (VPN) | `http://CWID:Password@10.185.190.100:8080` |
| Health endpoint (backend) | `GET /health` → `{ "status": "ok" }` |
| Health endpoint (frontend) | `GET /health` → `OK` (in nginx.conf) |
| Secrets prefix mapping | GitHub `APP_X` → container `process.env.X` |
