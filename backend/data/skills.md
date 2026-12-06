# Haniff Kamal - Technical Skills & Competencies

## Core Technical Skills Summary
- **DevOps & Cloud:** Docker, Docker Compose, AWS (EC2, VPC, S3, IAM/OIDC, SSM, Lambda, EventBridge), Terraform, Ansible, GitHub Actions CI/CD, Nginx reverse proxy, Prometheus & Grafana observability, Cloudflare Tunnel & Zero Trust Access.
- **AI, Deep Learning & MLOps:** Local LLM inference (Ollama, Qwen 3.5 4B), Vector RAG (ChromaDB), Cloud inference (Groq), PyTorch, Torchaudio, Hugging Face Transformers, CTranslate2, Scikit-learn, Audio Deepfake Detection, model benchmarking and evaluation.
- **Programming & Systems:** Python (FastAPI, Asyncio, Pydantic), TypeScript, React, Linux system administration (Ubuntu/Debian), Bash automation scripting, Git trunk-based development.
- **Security:** Splunk SIEM, MITRE ATT&CK-aligned SOC triage and incident reporting, network hardening, least-privilege IAM.

## Cloud & Infrastructure as Code (IaC)
- **Amazon Web Services (AWS):** EC2, VPC, Internet Gateways, Route 53, Security Groups (including security-group-to-security-group rules), IAM least privilege and GitHub OIDC federation, S3, SSM Session Manager, Lambda, EventBridge. Focus on AWS Free Tier preservation and strict cost minimization.
- **Terraform:** Declarative infrastructure provisioning, official AWS modules, remote state in S3 with native locking, modular architecture, idempotency (`terraform fmt`, `terraform validate`).
- **Ansible:** Automated server configuration, multi-host inventories, Galaxy roles, multi-service provisioning playbooks, idempotent state enforcement (`changed=0` on re-runs).

## DevOps & Containerization
- **Docker & Docker Compose:** Multi-stage minimal builds (`python:slim`, `alpine`), non-root container security (`appuser:10001`), persistent volumes, internal bridge networks, health checks, NVIDIA GPU passthrough (CUDA, NVIDIA Container Toolkit), multi-service GPU Compose stacks for air-gapped evaluation.
- **CI/CD Pipelines:** GitHub Actions for automated linting, test suites, and Docker image
  building, plus CD that deploys over AWS Systems Manager with GitHub OIDC and 60-second ephemeral SSH keys.
- **Web & Reverse Proxy:** Nginx configuration, reverse proxying, SSL/TLS termination, CORS management, custom security headers, rate limiting.

## AI, LLM & MLOps
- **Local LLM Inference:** Ollama container orchestration, Qwen 3.5 4B deployment, native NVIDIA GPU acceleration, model quantizations.
- **Vector Search & RAG:** In-process ChromaDB vector database, ONNX semantic embeddings (`all-MiniLM-L6-v2`), document chunking, prompt augmentation, contextual grounding.
- **Cloud Fallback Inference:** Groq Cloud API integration for resilient dual-engine failover.
- **Speech AI:** Automatic Speech Recognition (ASR), speaker diarization, anti-spoofing and voice liveness detection, audio forensics pipelines.
- **Model Evaluation & Benchmarking:** Word Error Rate (WER), Equal Error Rate (EER), accuracy benchmarking, real-time factor measurement, automated benchmark harnesses.
- **Audio Data Pipelines:** Large-scale Malay audio corpora (300+ hours news audio, 10,000 synthetic samples), preprocessing and dataset curation.
- **Machine Learning Tooling:** PyTorch, Torchaudio, Librosa, Scikit-learn, Hugging Face Transformers, CTranslate2.

## Programming & Software Engineering
- **Python:** Modern asynchronous programming (`asyncio`, `httpx`), FastAPI, Pydantic data validation with JSON repair and fallbacks, Uvicorn ASGI server, Pytest test suites.
- **Other languages & frameworks:** TypeScript, React, JavaScript, Flask, HTML/CSS.
- **Linux & Shell:** Linux system administration (Ubuntu/Debian), Bash automation scripting, systemd services, SSH key security, process management.
- **Git & GitHub:** Trunk-based development, semantic/conventional commits, branch protection rules.

## Observability & Monitoring
- **Prometheus:** Metrics collection, custom Prometheus FastAPI instrumentator, application latency and throughput tracking, multi-host scrape configuration.
- **Grafana:** Automated datasource and dashboard provisioning via YAML/JSON, alert rule and notification policy provisioning, real-time container health and request telemetry.

## Testing & Quality Assurance
- **Automated testing:** Pytest suites with coverage gates, Ruff linting and formatting, Playwright end-to-end QA.

## Security Operations
- **SIEM & Detection:** Splunk SIEM log monitoring, Tier-1 alert triage, APT and ransomware investigation mapped to MITRE ATT&CK, incident reporting and SOC escalation procedures.
- **Certifications:** CompTIA SecurityX/CASP+, Cisco Ethical Hacker, ISC2 Certified in Cybersecurity (CC) training.
