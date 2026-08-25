# Multi-Tenant SaaS Platform — Backend

Document & report management platform with multi-tenancy, RBAC, an async file upload
pipeline (BullMQ), and tenant-scoped dashboard reporting.

> ⚙️ This README assumes a Node.js + Express + Sequelize (PostgreSQL) + Redis + BullMQ
> stack, matching the current codebase. Adjust package/script names below if yours differ.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20.x |
| Framework | Express |
| ORM | Sequelize (PostgreSQL) |
| Queue | BullMQ (Redis-backed) |
| File Storage | AWS S3 (LocalStack for local dev) |
| Auth | JWT (access + refresh, HTTP-only cookie) |
| Containerization | Docker / Docker Compose |

---

## 2. Prerequisites

- Node.js `>=20.x` and npm
- Docker & Docker Compose
- PostgreSQL client (optional, for manual DB inspection)
- An AWS account (for production S3 / deployment — not required for local dev)

---

## 3. Environment Variables

Copy the example file and fill in the values:

```bash
cp .env.example .env
```

`.env.example`:

```bash
# App
NODE_ENV=development
PORT=4000
API_PREFIX=/api/v1

# Database (Postgres)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=saas_platform
DB_USER=postgres
DB_PASSWORD=postgres

# Redis / BullMQ
REDIS_HOST=localhost
REDIS_PORT=6379

# Auth
JWT_ACCESS_SECRET=change_me_access
JWT_REFRESH_SECRET=change_me_refresh
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# AWS / S3 (use LocalStack values for local dev)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
S3_BUCKET_NAME=saas-platform-files
S3_ENDPOINT=http://localhost:4566   # LocalStack endpoint; remove in production

# Email (invites)
SES_FROM_EMAIL=no-reply@yourdomain.com
```

---

## 4. Local Setup (without Docker)

```bash
npm install

# Run pending migrations
npx sequelize-cli db:migrate

# Seed the database (creates a demo tenant, roles, and users)
npx sequelize-cli db:seed:all

# Start the API in dev mode
npm run dev

# Start the BullMQ worker (separate process)
npm run worker
```

---

## 5. Migrations & Seeders

Migrations and seeders are managed with `sequelize-cli`.

### Common commands

```bash
# Create a new migration
npx sequelize-cli migration:generate --name add-status-to-files

# Run all pending migrations
npx sequelize-cli db:migrate

# Undo the last migration
npx sequelize-cli db:migrate:undo

# Undo ALL migrations (careful — dev only)
npx sequelize-cli db:migrate:undo:all

# Create a new seeder
npx sequelize-cli seed:generate --name demo-tenant-and-users

# Run all seeders
npx sequelize-cli db:seed:all

# Undo all seeders
npx sequelize-cli db:seed:undo:all
```

### What the seed data creates

The seeder (`seeders/*-demo-tenant-and-users.js`) provisions one demo tenant/organization
with four users — one per role — so you can log in and exercise RBAC immediately after
setup.

---

## 6. Seed / Demo Login Credentials

After running `db:seed:all`, use any of the following to log in at `POST /api/v1/auth/login`:
 
 Owner
 email:harshikarabadiya@gmail.com
 password:Harshi@123

> Replace these with your actual seeded values before sharing the repo — the point of
> this table is so reviewers don't have to dig through seeder files to log in.

**Example login request:**


---

## 7. Docker & Docker Compose (Local Dev)

`docker-compose.yml` spins up the API, worker, Postgres, Redis, and LocalStack (S3
emulation) with a single command:

```bash
docker compose up --build
```

This starts:

| Service | Description | Port |
|---|---|---|
| `api` | Express API server | `4000` |
| `worker` | BullMQ background worker | — |
| `postgres` | PostgreSQL database | `5432` |
| `redis` | Redis (BullMQ + cache) | `6379` |
| `localstack` | S3 emulation for local dev | `4566` |

The API container waits for Postgres and Redis health checks to pass before accepting
traffic, and automatically runs migrations + seeders on first boot via an entrypoint
script (`docker/entrypoint.sh`):

```bash
#!/bin/sh
set -e
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all --seeders-path seeders --skip-seed-if-seeded
node dist/server.js
```

**Useful commands:**

```bash
# Rebuild after dependency changes
docker compose up --build

# Run migrations manually inside a running container
docker compose exec api npx sequelize-cli db:migrate

# View logs
docker compose logs -f api
docker compose logs -f worker

# Tear down (keep volumes)
docker compose down

# Tear down and wipe DB volume
docker compose down -v
```

**Multi-stage Dockerfile summary** (`Dockerfile`):

```dockerfile
# ---- Builder ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Runner ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY docker/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh
EXPOSE 4000
ENTRYPOINT ["./entrypoint.sh"]
```

This keeps the final image lean (`< 200MB`) since dev dependencies and source TypeScript
never ship in the runner stage.

---

## 8. AWS Production Setup

This section describes how the same containers are deployed to AWS at production scale.

### 8.1 Compute — ECS Fargate

- Build and push the Docker image to **ECR**:
  ```bash
  aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
  docker build -t saas-platform-api .
  docker tag saas-platform-api:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/saas-platform-api:latest
  docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/saas-platform-api:latest
  ```
- Create **two separate ECS Fargate services**: one for the API, one for the BullMQ
  worker — they scale independently (API on request load, worker on queue depth via a
  CloudWatch alarm on `ApproximateNumberOfMessagesVisible`).
- Store secrets (`JWT_*_SECRET`, `DB_PASSWORD`, AWS keys) in **AWS Secrets Manager**,
  injected into the task definition as `secrets`, not plaintext `environment` vars.

### 8.2 File Storage — S3 + CloudFront

- One S3 bucket, objects namespaced by tenant prefix: `s3://bucket/{tenantId}/{fileId}`.
- Bucket policy denies public access; all reads/writes go through pre-signed URLs
  generated by the API.
- CloudFront in front of the bucket for GET (download) URLs to reduce S3 egress cost and
  latency; PUT (upload) URLs go directly to S3.
- CORS configured on the bucket to allow the frontend origin for pre-signed PUT uploads.

### 8.3 Database — RDS (Postgres) or Aurora

- Managed **RDS PostgreSQL** (or Aurora Postgres for higher scale) in a private subnet.
- ECS tasks connect via **VPC peering / same-VPC security group rule** — DB is never
  publicly accessible.
- Run migrations as a one-off ECS task (`ecs run-task`) during deploy, not on container
  boot in production (avoids race conditions across multiple task replicas).

### 8.4 Cache / Queue — ElastiCache (Redis)

- **ElastiCache for Redis**, cluster mode disabled (single primary + replica) is enough
  for BullMQ at this scale.
- Used for: BullMQ job storage, session/token cache, per-tenant rate-limit counters
  (each tenant's counters key-namespaced as `ratelimit:{tenantId}:*`).

### 8.5 Networking — ALB

- Application Load Balancer with **host-based routing rules** to resolve tenant
  subdomains (`tenant1.app.com`, `tenant2.app.com`) to the same ECS API service — the
  tenant-resolution middleware reads the subdomain from the `Host` header.
- HTTPS via ACM certificate on the ALB listener.

### 8.6 Email — SES

- Invite emails (`POST /users/invite`) sent via **SES**.
- Domain verified and out of SES sandbox before go-live, or invites will silently fail
  to non-verified recipients.

### 8.7 Observability — CloudWatch + X-Ray

- Structured JSON logs shipped to **CloudWatch Logs** from both the API and worker
  services.
- **X-Ray** tracing enabled on the ECS task definition for distributed tracing across
  the API → S3 → BullMQ → worker flow.
- CloudWatch alarms on: 5xx rate, queue depth, DB CPU/connections.

### 8.8 Tenant Isolation at the Infrastructure Level

| Layer | Isolation mechanism |
|---|---|
| Database | `tenant_id` foreign key + compound indexes on every tenant-scoped table; app-level middleware attaches `req.tenant` on every request |
| S3 | Per-tenant key prefix; IAM policy conditions restrict presigned URL generation to the requesting tenant's prefix |
| Redis | Key namespacing (`{tenantId}:*`) for cache and rate-limit keys |
| Network | ECS tasks in private subnets; security groups restrict DB/Redis access to the ECS task security group only |
| IAM | Task role scoped to only the S3 actions/prefixes and Secrets Manager secrets it needs — no wildcard `s3:*` |

---

## 9. Scripts Reference

| Command | Description |
|---|---|
| `npm run dev` | Start API in watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |
| `npm run worker` | Start the BullMQ worker process |
| `npm run lint` | ESLint |
| `npm run test` | Jest test suite |
| `npx sequelize-cli db:migrate` | Apply migrations |
| `npx sequelize-cli db:seed:all` | Seed demo data |

---

## 10. Known Shortcuts / Notes

- Local dev uses LocalStack for S3; production uses real S3 + CloudFront.
- Rate limiting is per-tenant via Redis counters, not a global limiter.
- Dead-letter queue retry is exposed only to Admin+ roles via `GET /jobs/:id/retry`.