# ==============================================================================
# Makefile: local development, infrastructure, deployment, and monitoring
# ==============================================================================
# Run `make` or `make help` for the target list.
#
# Two EC2 hosts:
#   app host         ec2_instance_id         -> chatbot stack (+ nightly shutdown)
#   monitoring host  monitoring_instance_id  -> Prometheus + Grafana, always on
# `start`/`stop` act on the APP host only. Use `start-monitoring`/`stop-monitoring`
# for the monitoring host.
# ==============================================================================

SHELL := /bin/bash
COMPOSE_DEV := docker compose -f docker-compose.yaml -f docker-compose.dev.yaml
# Last commit CI built images for. HEAD may have none: CI skips docs-only commits.
IMAGE_TAG ?= $(shell gh run list --workflow ci.yaml --branch main --status success --limit 1 --json headSha --jq '.[0].headSha')
# The ../devops stack owns the account's GitHub OIDC provider; this stack only looks it up.
DEVOPS_TF ?= ../devops/terraform

.DEFAULT_GOAL := help

.PHONY: help up down logs test fmt tf-init tf-plan tf-apply tf-apply-all tf-destroy tf-output \
	start stop start-monitoring stop-monitoring setup deploy monitoring resize \
	shell shell-monitoring grafana prometheus

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-18s %s\n", $$1, $$2}'

# --- Local development --------------------------------------------------------

up: ## Start the local dev stack
	$(COMPOSE_DEV) up -d --build

down: ## Stop the local dev stack
	$(COMPOSE_DEV) down

logs: ## Follow local stack logs
	$(COMPOSE_DEV) logs -f

test: ## Run ruff and pytest
	cd backend && ruff check . && ruff format --check . && pytest

fmt: ## Auto-fix and format backend code
	cd backend && ruff check --fix . && ruff format .

# --- Infrastructure -----------------------------------------------------------

tf-init: ## Initialize Terraform (download modules)
	terraform -chdir=terraform init

tf-plan: ## Terraform plan
	terraform -chdir=terraform plan

tf-apply: ## Terraform apply
	terraform -chdir=terraform apply

tf-apply-all: ## Apply ../devops first (owns the GitHub OIDC provider), then this stack
	terraform -chdir=$(DEVOPS_TF) apply
	terraform -chdir=terraform apply

tf-destroy: ## Destroy ALL Terraform resources (deletes both EC2 + EBS data)
	terraform -chdir=terraform destroy

tf-output: ## Show all Terraform outputs
	terraform -chdir=terraform output

start: ## Start the APP host and wait for SSM Online
	bash scripts/start-server.sh ec2_instance_id

stop: ## Stop the APP host (EBS data persists; monitoring stays up)
	bash scripts/stop-server.sh ec2_instance_id

start-monitoring: ## Start the MONITORING host and wait for SSM Online
	bash scripts/start-server.sh monitoring_instance_id

stop-monitoring: ## Stop the MONITORING host (Grafana goes offline)
	bash scripts/stop-server.sh monitoring_instance_id

# --- Deployment ---------------------------------------------------------------

setup: ## First-time app host setup (Docker, directories)
	cd ansible && ansible-playbook playbook.yaml

deploy: ## Deploy the app at IMAGE_TAG (default: last successful CI build)
	cd ansible && ansible-playbook deploy.yaml -e image_tag=$(IMAGE_TAG)

monitoring: ## Deploy Prometheus + Grafana + tunnel on the monitoring host
	cd ansible && ansible-playbook monitoring.yaml

resize: ## Grow root partition + filesystem to the EBS size (both hosts)
	cd ansible && ansible-playbook resize-disk.yaml

# --- Access -------------------------------------------------------------------

shell: ## SSM shell on the APP host
	@aws ssm start-session --target "$$(terraform -chdir=terraform output -raw ec2_instance_id)" \
	  --region "$$(terraform -chdir=terraform output -raw aws_region)"

shell-monitoring: ## SSM shell on the MONITORING host
	@aws ssm start-session --target "$$(terraform -chdir=terraform output -raw monitoring_instance_id)" \
	  --region "$$(terraform -chdir=terraform output -raw aws_region)"

grafana: ## Port-forward Grafana (monitoring host) to http://localhost:3000
	@aws ssm start-session --target "$$(terraform -chdir=terraform output -raw monitoring_instance_id)" \
	  --document-name AWS-StartPortForwardingSession \
	  --parameters '{"portNumber":["3000"],"localPortNumber":["3000"]}' \
	  --region "$$(terraform -chdir=terraform output -raw aws_region)"

prometheus: ## Port-forward Prometheus (monitoring host) to http://localhost:9090
	@aws ssm start-session --target "$$(terraform -chdir=terraform output -raw monitoring_instance_id)" \
	  --document-name AWS-StartPortForwardingSession \
	  --parameters '{"portNumber":["9090"],"localPortNumber":["9090"]}' \
	  --region "$$(terraform -chdir=terraform output -raw aws_region)"
