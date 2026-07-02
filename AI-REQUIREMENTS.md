# AI Requirements

- Always expose a `/health` endpoint on the backend.
- Run the backend on port 3000.
- Use `/api/...` in frontend requests and keep backend route definitions without the `/api` prefix.
- Keep frontend nginx config to a single `server {}` block.
- Ensure the frontend Dockerfile exists as `frontend/Dockerfile` and the backend Dockerfile exists as `backend/Dockerfile`.
