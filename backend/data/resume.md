# Abdullah Haniff bin Kamal — Resume & Current Profile

## Contact Details
- **Full name:** Abdullah Haniff bin Kamal
- **Email:** haniffkamal.abd@gmail.com
- **Location:** Seri Kembangan, Selangor, Malaysia
- **GitHub:** github.com/HaniffKamal
- **LinkedIn:** linkedin.com/in/haniff-kamal
- **Live project:** chatbot.haniffkamal.my

## Professional Summary
Research Officer specializing in AI/ML Engineering, MLOps, and DevOps. Builds speech and language systems using pretrained models, local LLMs, and FastAPI. Experience spans automated model benchmarking, large-scale audio data pipelines, GPU Docker Compose delivery on Linux, and AWS CI/CD automation.

Currently employed full-time at MIMOS Berhad as a Research Officer in Speech AI, LLM Integration and Audio Forensics, while maintaining independent DevOps and MLOps projects.

## Education
- **Universiti Teknikal Malaysia Melaka (UTeM)**, March 2022 – July 2025
- **Bachelor of Computer Engineering (Hons.)**

## Work Experience: MIMOS Berhad (April 2026 – Present)
Role: Research Officer — Speech AI, LLM Integration & Audio Forensics. Based in Malaysia.

- Built an on-premise FastAPI speech-forensics prototype combining ASR, speaker diarization, anti-spoofing, and a local Qwen 3.5 4B LLM served through Ollama. End-to-end latency is approximately 4 seconds with roughly 120 tokens per second generation.
- Implemented schema-validated LLM outputs using Pydantic with JSON repair and layered fallbacks, and decoupled natural-language analysis from deterministic acoustic rules so the model cannot produce hallucinated verdicts.
- Packaged the TRL 4 prototype into three Docker images and a five-service GPU Compose stack for air-gapped evaluation, backed by more than 180 automated tests at roughly 87% coverage plus Playwright end-to-end QA.
- Built a model benchmark suite validating anti-spoofing performance at approximately 99% accuracy and sub-1% Equal Error Rate, and ASR at approximately 7.4% Word Error Rate and about 20x real-time throughput.
- Built Malay-language audio data pipelines covering more than 300 hours of news audio and 10,000 synthetic samples.

## Work Experience: Himex Sdn Bhd (July 2024 – September 2024)
Role: IT & System Support Intern. Based in Jasin, Melaka.

- Developed and launched the company website and its backend, and supported overall system infrastructure setup.
- Installed, configured, and validated networked CCTV and NVR systems to meet operational requirements.
- Troubleshot day-to-day IT issues, prepared technical documentation, and guided staff on system usage.

## Certifications and Training
- **Infratify Certificate of Completion — DevOps Bootcamp 2026 (Cohort 2)**, December 2026
- **CompTIA SecurityX / CASP+**, July 2026
- **Cisco Ethical Hacker**, December 2025
- **ISC2 Certificate of Completion — Certified in Cybersecurity (CC) Training**, November 2025
- **SMCT-PLC 1: Programmable Logic Controllers**, August 2025

## Core Expertise Areas
AI/ML Engineering, MLOps, DevOps and CI/CD, Observability, LLM Integration and RAG, Speech Recognition (ASR) and Speaker Diarization, Model Evaluation and Benchmarking, Audio Data Pipelines, GPU Container Delivery, Infrastructure as Code.

## Technical Skills Summary
- **Languages:** Python, TypeScript, Bash, SQL concepts
- **AI/ML:** PyTorch, Hugging Face Transformers, CTranslate2, Ollama, Playwright, model evaluation and benchmarking
- **Backend:** FastAPI, Pydantic, httpx async, Uvicorn
- **Data and retrieval:** ChromaDB vector store, ONNX embeddings, RAG pipelines
- **Containers:** Docker, Docker Compose, multi-stage builds, non-root containers, NVIDIA GPU passthrough
- **Web and proxy:** Nginx, rate limiting, security headers, React
- **Cloud and IaC:** AWS (EC2, VPC, S3, IAM and OIDC, SSM, Lambda, EventBridge), Terraform, Ansible
- **CI/CD and quality:** GitHub Actions, GHCR, pytest, Playwright, Ruff
- **Observability:** Prometheus, Grafana, alert rule provisioning
- **Edge and security:** Cloudflare Tunnel, Cloudflare Zero Trust Access, Splunk SIEM, MITRE ATT&CK
- **Operating systems:** Linux (Ubuntu/Debian), Windows

## Soft Skills and Languages
- **Soft skills:** Leadership, time management, problem-solving, teamwork, communication, critical thinking
- **Languages:** Malay (native), English (fluent)

## Career Direction
Seeking roles in DevOps Engineering, Cloud Engineering, and MLOps. The through-line across academic and professional work is taking AI models from experimental research into monitored, containerized production systems with automated delivery.

## Self-Directed Project: AI Chatbot DevOps & MLOps Platform (2026)
Stack: Terraform, Ansible, AWS, Prometheus and Grafana, Cloudflare.

- Built a containerized FastAPI and ChromaDB RAG chatbot with ONNX embeddings and dual-engine Ollama/Groq failover, using non-root containers, Nginx rate limiting, and 79% pytest coverage enforced in CI.
- Provisioned a two-host AWS VPC with Terraform using S3 remote state and native locking, plus a Lambda-based FinOps auto-stop schedule.
- Implemented keyless GitHub OIDC CI/CD that deploys Ansible over AWS SSM with 60-second ephemeral EC2 Instance Connect keys and zero inbound ports.
- Delivered observability as code: Prometheus scrape configuration, a 12-panel Grafana dashboard, three alert rules, and Discord notification routing.
- Exposed the public service through two outbound-only Cloudflare Tunnels, with Cloudflare Zero Trust Access protecting Grafana.

## Project: Security Operations Labs (Splunk and TryHackMe, SOC Level 1)
- Monitored multi-source security logs in Splunk SIEM, triaged Tier-1 alerts, and investigated APT and ransomware activity mapped against MITRE ATT&CK, producing incident reports following SOC escalation procedures.

## Final Year Project: Virtual Pneumatic Control Simulator (UTeM, October 2024 – July 2025)
- Developed a web-based pneumatic control simulator using Python Flask with HTML, CSS, and JavaScript, integrating MATLAB Simulink PID control with interactive parameter tuning for system response analysis.

## Integrated Design Project: IQRA — Intelligent Quranic Recitation System (UTeM, March 2024 – June 2024)
- Created real-time Quranic recitation recognition using Python, Speech-to-Text APIs, and a Raspberry Pi, including audio preprocessing and a Tkinter GUI.
- Received the UTeM Entrepreneurship Award for this project.
