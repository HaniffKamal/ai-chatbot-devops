# 🤖 AI Chatbot Microservice & MLOps Infrastructure Platform

[![CI](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/ci.yaml/badge.svg)](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/ci.yaml)
[![CD](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/deploy.yaml/badge.svg)](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/deploy.yaml)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com)
[![Ollama](https://img.shields.io/badge/Ollama-NVIDIA_GPU-black?style=flat&logo=ollama&logoColor=white)](https://ollama.ai)
[![Terraform](https://img.shields.io/badge/Terraform-AWS_IaC-7B42BC?style=flat&logo=terraform&logoColor=white)](https://www.terraform.io)
[![Ansible](https://img.shields.io/badge/Ansible-Automation-EE0000?style=flat&logo=ansible&logoColor=white)](https://www.ansible.com)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-DNS_%26_SSL-F38020?style=flat&logo=cloudflare&logoColor=white)](https://www.cloudflare.com)

An enterprise-grade, containerized AI Chatbot Microservice featuring **Retrieval-Augmented Generation (RAG)**, dual-engine LLM inference (Local Ollama GPU / Cloud Groq fallback), and a complete DevOps/MLOps delivery pipeline.

### Architectural Model: Decoupled Microservice
This repository operates as an **independent, embeddable AI microservice**. The chat widget is served by this stack and can be embedded in any external frontend via an `<iframe>`; the public entry point is `chatbot.haniffkamal.my`. Keeping the API separate from the consuming site means either can be deployed, restarted or rebuilt without touching the other.

---

## 🏛️ System Architecture

```
        [ Any embedding site ]              [ Direct browser / local client ]
        (iframe → chatbot host)              (opens the public hostname)
                     │                                        │
                     └───────────────────┬────────────────────┘
                                         │ HTTPS / REST API
                                         ▼
        ┌───────────────────────────────────────────────────────┐
        │                   CLOUDFLARE EDGE                     │
        │  • chatbot.haniffkamal.my  → tunnel A                 │
        │  • grafana.haniffkamal.my  → tunnel B                 │
        │  • Outbound-only tunnels, zero open ports, edge TLS   │
        └──────────┬─────────────────────────────┬──────────────┘
                   │ tunnel A                    │ tunnel B
                   ▼                             ▼
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ AWS VPC — public subnet + IGW    │  │                                  │
│                                  │  │                                  │
│ ┌──────────────────────────────┐ │  │ ┌──────────────────────────────┐ │
│ │ EC2 m7i-flex.large — APP     │ │  │ │ EC2 c7i-flex.large — MONITOR │ │
│ │ SG web-sg: no CIDR ingress   │ │  │ │ SG monitoring-sg: zero       │ │
│ │                              │ │  │ │ ingress                      │ │
│ │  Nginx :8080 → FastAPI :8000 │◀┼──┼─┤  Prometheus :9090 (loopback) │ │
│ │  node_exporter      :9100    │◀┼──┼─┤  Grafana    :3000            │ │
│ │  cloudflared (tunnel A)      │ │  │ │  cloudflared (tunnel B)      │ │
│ │                              │ │  │ │  node_exporter      :9100    │ │
│ └──────────────────────────────┘ │  │ └──────────────────────────────┘ │
│   scrapes :9100 and :8000 allowed│  │                                  │
│   only from monitoring-sg        │  │                                  │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

> **Two hosts, on purpose.** The app host is stopped nightly by the cost-saver Lambda and
> manually with `make stop`; the monitoring host runs 24/7 so Prometheus and Grafana stay
> available while the app is down. Scraping crosses the VPC using **security-group-to-security-group**
> rules on `9100` and `8000` — never a CIDR — and the app SG keeps zero public ingress.
> Each host has its **own Cloudflare Tunnel**, so either can go down independently.
> Ollama is a local-development profile; production uses the Groq API
> (`openai/gpt-oss-20b`) because the app host is CPU-only with 8 GiB RAM.
> Monitoring UIs are also reachable via SSM port forwarding.

---

## 🌟 Key Engineering Highlights

### 1. 🧠 MLOps & Dual-Engine Resilience
* **Hardware-Accelerated Inference:** Native NVIDIA GPU pass-through (`capabilities: [gpu]`) for local development on an RTX 3060 laptop GPU.
* **Dual-Provider, One Interface:** Locally, FastAPI targets Ollama (`llama3.2:1b`) as primary and falls back to the ultra-low latency **Groq API** (`openai/gpt-oss-20b`). In production the provider is Groq only — the EC2 host is CPU-only — and a failure degrades gracefully instead of returning a 500.
* **In-Process RAG (Zero Extra Containers):** Context retrieval powered by an embedded ChromaDB instance reading structured knowledge bases directly from Markdown files.

### 2. 🛡️ Production Security & Guardrails
* **Non-Root Execution:** The backend runs as `appuser:appgroup` (UID/GID `10001`); the frontend image runs as the unprivileged Nginx user (UID 101).
* **Zero Inbound Ports:** The Security Group has no ingress rules at all. Public traffic arrives through a Cloudflare Tunnel (`cloudflared`, outbound-only) and shell access is IAM-gated through SSM Session Manager.
* **Origin Cloaking:** The tunnel publishes `chatbot.haniffkamal.my` without exposing the EC2 IP or any listening port.
* **Zero Secret Leakage:** Production secrets live in SSM `SecureString` (KMS-encrypted, IAM-gated, CloudTrail-audited) and are rendered into 0600 env files at deploy time. No secret enters Git, an image, or user-data.

### 3. ⚙️ Idempotent Infrastructure as Code (IaC)
* **Terraform:** Official `terraform-aws-modules` for VPC, security group, IAM, Lambda, EventBridge, and EC2; direct resources only where no module fits (Cloudflare tunnel is manual/out-of-band).
* **Ansible:** Docker Engine + Compose plugin via the pinned `geerlingguy.docker` Galaxy role; node_exporter via `prometheus.prometheus`; idempotent host directories and rendered production `.env`.
* **Cost Optimization:** The app EC2 runs on-demand and is stopped nightly by the EventBridge + Lambda FinOps job. No NAT Gateway and no idle Elastic IP. The monitoring host is a `c7i-flex.large` (free-tier eligible), deliberately always-on so Grafana survives the app being stopped.
* **Two-Host Split:** The app host and a dedicated monitoring host live in the same VPC. Cross-host scraping uses **security-group-to-security-group** ingress on `9100`/`8000` — no CIDR rule and no public ingress. Each host runs its own Cloudflare Tunnel connector.

### 4. 📊 Observability Stack

* **Prometheus:** Runs on the dedicated monitoring host. Scrapes itself, its own node_exporter, the app host's node_exporter, and the backend `/metrics` (15s interval), with a 5 GB TSDB cap.
* **node_exporter:** Host system metrics (CPU, memory, disk, network) installed by Ansible on **both** hosts.
* **Grafana:** Runs on the monitoring host; public via `grafana.haniffkamal.my` (login required) through its own tunnel, or SSM. The Prometheus datasource and the `Chatbot Overview` dashboard are created from `monitoring/dashboards/*.json` by `monitoring.yaml`.
* **Backend `/metrics`:** FastAPI instrumented (request count, latency, status) plus a `chatbot_rag_indexed_chunks` gauge; scraped over the VPC private IP.
* **Alerts:** provisioned from `monitoring/grafana/provisioning/alerting/rules.yaml` — backend target down, RAG index empty, host node_exporter down — delivered to Discord via a provisioned contact point and root notification policy.

### 5. 📷 Verified Evidence

Screenshots and a screen recording captured from the running stack. Every image below is
from the deployed system, not a mockup.

**Dashboard — all targets healthy**

![Chatbot Overview dashboard with 4 targets up, RAG chunks 15, backend UP](assets/screenshots/dashboard-healthy.png)

`Targets UP = 4`, `RAG Indexed Chunks = 15`, `Backend Reachable = UP`. The Host filter
shows both `app` and `monitoring`, so the two-host split is visible in the legends.

**Dashboard — app host stopping (the point of the split)**

![Dashboard at 20:26 showing app metrics ending while monitoring continues](assets/screenshots/dashboard-app-stopping.png)

At 20:26 the `app` series stop while `monitoring` keeps recording. A co-located
monitoring stack would have gone dark here — that is precisely what the two-host design
prevents.

**Dashboard — app host stopped**

![Dashboard showing Targets UP 2 and Backend Reachable DOWN](assets/screenshots/dashboard-app-stopped.png)

`Targets UP` drops to `2` (only `prometheus` and `node-self` remain) and
`Backend Reachable` flips to `DOWN`. The monitoring host is unaffected and keeps
serving Grafana through its own Cloudflare Tunnel.

**Dashboard — app host recovering**

![Dashboard showing Targets UP back to 4 as the app starts](assets/screenshots/dashboard-app-recovering.png)

After `make start`, the app's targets return and `Targets UP` recovers to `4` within one
scrape interval.

**Alert delivery — Firing**

![Discord message: [FIRING:1] Backend scrape target is down critical](assets/screenshots/discord-firing.png)

Two alerts fired together: `Backend scrape target is down` (critical) and
`Host node_exporter is down` (warning). Note `Value: A=0, B=0, C=1` — the three-step
query → reduce → threshold pipeline evaluating to a firing state. Labels include
`host = app` and `job = backend`, and the `Source` link points at the public Grafana URL.

**Alert delivery — Resolved**

![Discord message: [RESOLVED] Backend scrape target is down critical](assets/screenshots/discord-resolved.png)

`Value: A=1, B=1, C=0` — the inverse, confirming both transitions are delivered.
`disableResolveMessage: false` is what makes the resolved notification appear.

**CI/CD — GitHub Actions deploying over OIDC and SSM**

[![CD - Deploy to EC2](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/deploy.yaml/badge.svg)](https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/deploy.yaml)

https://github.com/HaniffKamal/ai-chatbot-devops/actions/workflows/deploy.yaml

![CI then CD: lint, format check, pytest, GHCR push, then OIDC role assumption, ephemeral SSH key, Ansible over SSM](assets/videos/cicd-deploy.gif)

CI runs lint, `ruff format --check`, and `pytest`, pushes both images to GHCR, then the CD
workflow assumes an IAM role via GitHub OIDC, publishes a 60-second EC2 Instance Connect
key, and runs `ansible-playbook deploy.yaml` over SSM Session Manager. No stored AWS
credentials and no port 22.

> Full-quality recording (1280×720, 65 s, with the GitHub UI animation):
> [`assets/videos/cicd-deploy.mp4`](assets/videos/cicd-deploy.mp4) — 3.7 MB, downloadable.

---

## 🧰 Technology Stack

| Domain | Technology | Purpose |
|---|---|---|
| **Frontend** | Vanilla HTML5 / CSS3 / ES6 | Dedicated Chatbot UI & embeddable web widget |
| **Reverse Proxy** | Unprivileged Nginx (`alpine`) | Static assets baked into `chatbot-frontend`; `/api` proxy; TLS terminates at Cloudflare |
| **Backend API** | FastAPI (`python:3.10-slim`) | Async HTTP connection pooling, RAG orchestration |
| **LLM Engine (local)** | Ollama (`llama3.2:1b`) | GPU-accelerated private inference during local development |
| **LLM Engine (prod)** | Groq Cloud LPU (`openai/gpt-oss-20b`) | CPU-free inference on EC2; no Ollama container |
| **Edge Ingress** | Cloudflare Tunnel (`cloudflared`, 2 connectors) | Outbound-only connectors; origins expose no inbound ports |
| **Vector Store** | ChromaDB (Embedded) | In-process vector database for resume context search |
| **Infrastructure** | Terraform | VPC, SG (incl. SG-to-SG), IAM, 2× EC2, Lambda, EventBridge (official modules) |
| **Configuration** | Ansible | Host setup (Docker Galaxy role), secrets, deploys, monitoring |
| **CI/CD** | GitHub Actions | Automated linting, formatting, testing, and image publishing |
| **Metrics** | Prometheus, Grafana, node_exporter | Host and system telemetry |

---

## 📁 Repository Structure

```
ai-chatbot-devops/
├── .github/workflows/
│   ├── ci.yaml                 # CI: Ruff lint/format -> pytest -> GHCR push
│   └── deploy.yaml             # CD: OIDC -> SSM -> Ansible deploy
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI entrypoint, async client, /health, /api/chat
│   │   ├── config.py           # Pydantic Settings environment schema
│   │   ├── llm_client.py       # Dual-engine router (Ollama + Groq fallback)
│   │   └── rag.py              # Chunking, embeddings, ChromaDB search
│   ├── data/                   # Knowledge base documents for RAG
│   │   ├── about.md
│   │   ├── experience.md
│   │   ├── projects.md
│   │   └── skills.md
│   ├── tests/                  # Unit and integration test suites
│   ├── Dockerfile              # Multi-stage, non-root, slim Python build
│   └── requirements.txt        # Production dependencies
├── frontend/
│   ├── Dockerfile              # Unprivileged Nginx image; assets + config baked in
│   ├── index.html              # Dedicated Chatbot Web Client & Widget UI
│   ├── style.css               # Modern dark-mode styling
│   ├── script.js               # Async fetch client with suggestion pills
│   └── nginx.conf              # Reverse proxy routing rules
├── terraform/
│   ├── provider.tf             # AWS provider and version constraints
│   ├── backend.tf              # S3 remote state (encrypted, versioned)
│   ├── vpc.tf                  # VPC, public subnet, IGW, route table
│   ├── security_groups.tf      # web-sg + monitoring-sg, SG-to-SG scrape rules
│   ├── ec2.tf                  # App EC2 module: m7i-flex.large, gp3 root, SSM profile
│   ├── iam.tf                  # SSM role/profile + Lambda inline permissions
│   ├── cost_saver.tf           # EventBridge + Lambda auto-stop (app host only)
│   ├── monitoring.tf           # Dedicated always-on monitoring EC2
│   ├── github_oidc.tf          # GitHub OIDC deploy role + instance-id parameter
│   ├── inventory.tf            # Renders ansible/inventory.ini (two groups)
│   ├── userdata.sh             # First-boot SSM Agent bootstrap (both hosts)
│   ├── variables.tf            # Configurable AWS inputs
│   ├── outputs.tf              # Both instance IDs/IPs and SSM connect command
│   └── terraform.tfvars.example
├── ansible/
│   ├── playbook.yaml           # Host setup: base packages, Docker role, app directories
│   ├── deploy.yaml             # Release: render .env, pull image, restart, health gate
│   ├── monitoring.yaml         # Monitoring host: Prometheus + Grafana + tunnel + node_exporter
│   └── inventory.ini           # [chatbot] + [monitoring] (rendered by Terraform)
├── monitoring/
│   ├── compose.yaml            # Prometheus + Grafana + tunnel connector
│   ├── prometheus.yaml.j2      # Scrape config: app host IP from inventory + own IP
│   ├── dashboards/*.json       # Dashboard definitions imported by monitoring.yaml
│   └── grafana/provisioning/   # Alert rules + Discord contact point (from Git)
│       └── alerting/*.yaml
├── scripts/
│   ├── inspect_db.py           # ChromaDB inspector & semantic search CLI
│   ├── test_rate_limit.sh      # Verifies Nginx returns 429 past the burst
│   ├── start-server.sh         # Start app or monitoring host, wait for SSM Online
│   └── stop-server.sh          # Stop app or monitoring host (EBS data persists)
├── assets/
│   ├── screenshots/            # Verified dashboard + Discord alert evidence
│   └── videos/                 # CI/CD pipeline screen recording
├── Makefile                    # Dev, Terraform, Ansible, monitoring shortcuts
├── docker-compose.yaml         # Core service definitions (Frontend, Backend, Ollama profile)
├── docker-compose.dev.yaml     # Local dev overrides (NVIDIA GPU runtime)
├── docker-compose.prod.yaml    # Production: Groq-only, cloudflared, restart, limits
└── README.md                   # Project documentation
```

---

## 🚀 Quickstart: Local Development

### Prerequisites
* Docker Engine 24.0+ and Docker Compose v2
* NVIDIA Container Toolkit (for local GPU acceleration; optional, falls back to CPU)

### 1. Clone the Repository
```bash
git clone https://github.com/HaniffKamal/ai-chatbot-devops.git
cd ai-chatbot-devops
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env if configuring optional Groq API keys or custom models
```

### 3. Start the Stack
```bash
# Start all containers in the background with GPU acceleration
docker compose -f docker-compose.yaml -f docker-compose.dev.yaml up -d --build

# or simply
make up
```

### 4. Pull the LLM Model into Ollama
```bash
# Pull the model configured by DEFAULT_MODEL in .env
docker exec -it chatbot-ollama ollama pull llama3.2:1b
```

### 5. Verify Health & Inference
```bash
# Check service health (proxied through Nginx)
curl -s http://localhost/health | jq .

# Send a sample prompt through the chat API
curl -s -X POST http://localhost/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What technical skills does Haniff have?"}' | jq .
```

Access the frontend portfolio directly at: **`http://localhost`**

### 6. Run Linting, Formatting & Tests Locally

```bash
# One-time: install dev tooling (ruff, pytest, coverage)
pip install -r backend/requirements.txt -r backend/requirements-dev.txt

cd backend
ruff check .           # lint (add --fix to auto-correct)
ruff format --check .  # verify formatting (drop --check to apply)
pytest                 # run the test suite
pytest --cov=app       # same, plus a coverage report (what CI prints)
```

These are the exact commands CI runs, so a clean local run means a green pipeline.

---

## 🛠️ Make Targets

`make` (or `make help`) lists every shortcut:

| Target | What it does |
|---|---|
| `make up` / `make down` / `make logs` | Local dev stack (build, stop, follow logs) |
| `make test` / `make fmt` | `ruff check` + `ruff format --check` + `pytest`; auto-fix variant |
| `make tf-init` / `make tf-plan` / `make tf-apply` | Terraform |
| `make tf-apply-all` | Apply `../devops/terraform` first (it owns the shared GitHub OIDC provider), then this stack |
| `make tf-output` | Show every Terraform output (both instance IDs, IPs, role ARN) |
| `make tf-destroy` | Destroy all Terraform resources (prompts; deletes both EC2 + EBS data) |
| `make start` / `make stop` | Start/stop the **app** host and wait for SSM Online |
| `make start-monitoring` / `make stop-monitoring` | Start/stop the **monitoring** host |
| `make setup` / `make deploy` | First-time app host setup; application release |
| `make monitoring` | Prometheus + Grafana + tunnel on the **monitoring** host |
| `make resize` | Grow root partition + filesystem to the EBS size (both hosts) |
| `make grafana` / `make prometheus` | SSM port-forward the UIs (monitoring host) to localhost |
| `make shell` / `make shell-monitoring` | Interactive SSM shell on the app or monitoring host |

`make stop` does **not** stop the monitoring host — that is the point of the split. Use
`make stop-monitoring` when you want to pay for nothing.

Shell scripts behind the power targets live in `scripts/` (`start-server.sh`, `stop-server.sh`);
both accept an optional Terraform output name (`ec2_instance_id` default, or
`monitoring_instance_id`).

---

## 🚢 Production Deployment Workflow

### 0. Cloudflare Tunnels (one-time, manual)

Two tunnels, one per host, both **outside Terraform** so they survive
`terraform destroy`. Each tunnel maps one hostname to one origin, which is
unambiguous and lets either host go down independently.

| Tunnel | Hostname | Origin |
|---|---|---|
| A (app) | `chatbot.haniffkamal.my` | `http://frontend:8080` |
| B (monitoring) | `grafana.haniffkamal.my` | `http://grafana:3000` |

1. Zero Trust → Networks → Tunnels → Create a tunnel for each, copy each token.
2. Add the public hostname to each tunnel as above. Cloudflare creates the
   proxied CNAME automatically.
3. Store every production secret as an SSM `SecureString` parameter:

```bash
aws ssm put-parameter --name /chatbot/tunnel-token \
  --type SecureString --value '<APP_TUNNEL_TOKEN>' --region ap-southeast-1 --overwrite

aws ssm put-parameter --name /chatbot/monitoring-tunnel-token \
  --type SecureString --value '<MONITORING_TUNNEL_TOKEN>' --region ap-southeast-1 --overwrite

aws ssm put-parameter --name /chatbot/groq-api-key \
  --type SecureString --value '<GROQ_API_KEY>' --region ap-southeast-1 --overwrite
```

### 1. Infrastructure Provisioning (Terraform)
```bash
cd terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan

# Terraform provisions AWS only (VPC, SG, IAM, EC2, Lambda, EventBridge).
# ansible/inventory.ini is rendered automatically on apply — no manual step.
```

### 2. Server Configuration & Deployment (Ansible)

Requires `ansible-core >= 2.17`.

Install the pinned Galaxy dependencies once per controller:

```bash
ansible-galaxy role install geerlingguy.docker,8.0.1
ansible-galaxy collection install 'community.docker:==5.4.0'
```

Then:

```bash
cd ../ansible
ansible-playbook playbook.yaml   # first-time host setup (Docker, dirs)
ansible-playbook deploy.yaml     # render env files, pull images, restart
```

`deploy.yaml` reads both production secrets from SSM Parameter Store
(`/chatbot/groq-api-key`, `/chatbot/tunnel-token`), so the AWS CLI on the
controller must be authenticated. It renders `.env` and `cloudflared.env`
(0600), runs `docker compose pull`, and gates on `http://127.0.0.1:8080/health`.

```bash
curl -s https://chatbot.haniffkamal.my/health
```

If an old `api.haniffkamal.my` A record still exists in Cloudflare, delete it — the
tunnel's CNAME is the only record that should point at the chatbot.

### 3. Monitoring

Prometheus + Grafana run as a separate Compose project in `/opt/monitoring`;
node_exporter is installed on the host by the Ansible role, and Ansible renders
the host's private IP into `prometheus.yaml` at deploy time. Prometheus scrapes
`node_exporter` (`:9100`) and the backend (`/metrics` on `:8000`) over that
private IP; the backend port is reachable only from the monitoring host's security group (SG-to-SG rule, no CIDR).

```bash
cd ansible
ansible-galaxy collection install 'prometheus.prometheus:==0.30.2'
ansible-playbook monitoring.yaml
```

Access:

- **Grafana:** `https://grafana.haniffkamal.my` through the Cloudflare Tunnel.
  Protected by **Cloudflare Access (email OTP)** in front of Grafana's own admin
  login, or `http://localhost:3000` via SSM port forwarding (which bypasses Access).
- **Prometheus:** SSM port forwarding only — never exposed through the tunnel.

The monitoring host's tunnel maps `grafana.haniffkamal.my` to `http://grafana:3000`
on the monitoring Compose network. Neither Security Group admits a CIDR in ingress.

> Two independent gates: Cloudflare Access verifies your email before the request
> reaches AWS, then Grafana asks for the admin password. Access is configured in
> Cloudflare Zero Trust (not in Terraform), so it survives `terraform destroy`.

```bash
aws ssm start-session --target <instance-id> \
  --document-name AWS-StartPortForwardingSession \
  --parameters '{"portNumber":["9090"],"localPortNumber":["9090"]}'
```

Add the Prometheus datasource `http://prometheus:9090` in Grafana, build
dashboards in the UI, then export them to `monitoring/dashboards/<name>.json`.

`monitoring/dashboards/*.json` is imported automatically by `monitoring.yaml`
(via the Grafana HTTP API, `overwrite: true`), and the Prometheus datasource is
created on first run — so `make monitoring` is enough to get the
`Chatbot Overview` dashboard. The admin password is read from SSM
(`/chatbot/grafana-admin-password`); create it once:

```bash
aws ssm put-parameter --name /chatbot/grafana-admin-password \
  --type SecureString --value '<YOUR_GRAFANA_PASSWORD>' \
  --region ap-southeast-1 --overwrite
```

Shortcut: `make grafana` and `make prometheus` run the port-forward commands for you —
they target the **monitoring host**, not the app host.

The monitoring stack lives on its own `c7i-flex.large` so it stays up while the app host is
stopped (`make stop`, or the nightly Lambda). `make stop-monitoring` stops it too.

### 4. Automated CI/CD (GitHub Actions)
Every push to `main` and every pull request targeting it executes:
1. **Linting & Formatting:** `ruff check` and `ruff format --check`.
2. **Automated Testing:** `pytest` on FastAPI routes and RAG logic, with coverage reporting.
3. **Container Image Build & Push:** On `main`, builds the affected images and pushes both `:latest` and an immutable `:<commit-sha>` to GHCR using the built-in `GITHUB_TOKEN` — `chatbot` when `backend/**` changes, `chatbot-frontend` when `frontend/**` changes.
4. **Deployment (CD):** After CI succeeds on `main`, `.github/workflows/deploy.yaml` assumes an IAM role via GitHub OIDC (no stored AWS keys), pushes a 60-second EC2 Instance Connect key, and runs `ansible-playbook deploy.yaml` over SSM. It fails fast if the instance is stopped and gates on `/health` + `rag_indexed_chunks > 0`.

Changes under `ansible/**` also trigger CI, so a playbook fix deploys automatically. Terraform stays local: run `terraform fmt -recursive` and `validate` before `apply`, which is never automated. `monitoring/**` also stays manual (`make monitoring`) because CD only runs `deploy.yaml`.

One-time CD setup: `terraform apply` creates the OIDC role and `/chatbot/instance-id`; set the repository variable `AWS_DEPLOY_ROLE_ARN` to `terraform output -raw github_deploy_role_arn`.

---

## 👤 Author

**Haniff Kamal**
* Focus: DevOps, Cloud Infrastructure & MLOps Engineering
* GitHub: [github.com/HaniffKamal](https://github.com/HaniffKamal)
* LinkedIn: [linkedin.com/in/haniff-kamal](https://www.linkedin.com/in/haniff-kamal)

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
