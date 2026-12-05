# ==============================================================================
# Security Groups: Zero-Trust Network Boundary (Strict Rule 1.2)
# ==============================================================================
# Module: terraform-aws-modules/security-group/aws (v6.0.0, AWS provider v6
# rule model). Schemas verified against the module's tf-docs — no guessed keys.
# In v6 the SG-to-SG form is `referenced_security_group_id` inside
# `ingress_rules`; the older `ingress_with_source_security_group_id` is gone.
#
# Security Guardrails:
#   1. Zero Public Ingress: no rule in this file references a CIDR for ingress.
#      Cloudflare Tunnel (cloudflared) dials outbound to the edge, so there is
#      no public listener and no inbound rule to maintain.
#   2. Internal Port Cloaking: Ports 8000 (FastAPI), 8080 (Nginx), and 11434
#      (Ollama, local profile) only exist on the private Docker bridge network.
#   3. Scrape Path: the monitoring host is the ONLY source allowed to reach
#      node_exporter (:9100) and backend /metrics (:8000), expressed as
#      security-group-to-security-group rules — never as a CIDR.
#   4. Egress is explicit all-outbound (tunnel, SSM agent, GHCR pulls, Groq API,
#      OS updates). The v6 module creates NO implicit egress — it is declared
#      here on purpose.
#   5. enable_exclusive_rules (module default: true) reverts any out-of-band
#      rule added via the console, keeping the zero-ingress guarantee enforced.
#
# State-migration note: use_name_prefix stays false so the SG name is byte-for-
# byte identical to the pre-module resource, allowing a clean
# `terraform state mv` without replacing the SG or the EC2 instance.
# ==============================================================================

module "web_sg" {
  source  = "terraform-aws-modules/security-group/aws"
  version = "~> 6.0"

  name        = "${var.project_name}-web-sg"
  description = "Cloudflare Tunnel origin - no public ingress; monitoring SG may scrape"
  vpc_id      = module.vpc.vpc_id

  use_name_prefix = false

  # No CIDR-based ingress. The only inbound rules come from the monitoring
  # security group, so traffic is confined to the VPC.
  ingress_rules = {
    prometheus_node_exporter = {
      ip_protocol                  = "tcp"
      from_port                    = 9100
      to_port                      = 9100
      referenced_security_group_id = module.monitoring_sg.id
      description                  = "Prometheus scrapes node_exporter"
    }
    prometheus_backend_metrics = {
      ip_protocol                  = "tcp"
      from_port                    = 8000
      to_port                      = 8000
      referenced_security_group_id = module.monitoring_sg.id
      description                  = "Prometheus scrapes backend /metrics"
    }
  }

  egress_rules = {
    all = {
      ip_protocol = "-1"
      cidr_ipv4   = "0.0.0.0/0"
      description = "Allow all outbound traffic"
    }
  }

  tags = {
    Name = "${var.project_name}-web-sg"
  }
}

module "monitoring_sg" {
  source  = "terraform-aws-modules/security-group/aws"
  version = "~> 6.0"

  name        = "${var.project_name}-monitoring-sg"
  description = "Monitoring host - accepts nothing inbound, dials out for the tunnel"
  vpc_id      = module.vpc.vpc_id

  use_name_prefix = false

  # Ingress: NONE. Prometheus, Grafana, and cloudflared all initiate outbound.

  egress_rules = {
    all = {
      ip_protocol = "-1"
      cidr_ipv4   = "0.0.0.0/0"
      description = "Allow all outbound traffic"
    }
  }

  tags = {
    Name = "${var.project_name}-monitoring-sg"
  }
}

