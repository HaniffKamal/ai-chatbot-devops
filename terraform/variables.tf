# ==============================================================================
# Input Variables: AI Chatbot DevOps Infrastructure
# ==============================================================================
# Grouped by purpose, in the order you are likely to change them.
# Everything has a default, so an empty terraform.tfvars is valid.
# ==============================================================================

# ------------------------------------------------------------------------------
# Project identity
# ------------------------------------------------------------------------------

variable "project_name" {
  description = "Name prefix and identifier tag for every resource"
  type        = string
  default     = "ai-chatbot-devops"
}

variable "environment" {
  description = "Deployment lifecycle environment (dev, staging, prod)"
  type        = string
  default     = "prod"
}

variable "aws_region" {
  description = "AWS region for all infrastructure resources"
  type        = string
  default     = "ap-southeast-1"
}

# ------------------------------------------------------------------------------
# Network
# ------------------------------------------------------------------------------

variable "vpc_cidr" {
  description = "Base CIDR block for the custom VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidr" {
  description = "CIDR block for the single public subnet (Rule 2.1: no NAT Gateway)"
  type        = string
  default     = "10.0.1.0/24"
}

# ------------------------------------------------------------------------------
# App host (chatbot stack, stopped nightly)
# ------------------------------------------------------------------------------

variable "instance_type" {
  description = "App host EC2 instance type"
  type        = string
  default     = "m7i-flex.large" # 2 vCPU, 8 GiB
}

variable "root_volume_size" {
  description = "App host root EBS size in GB (EBS cannot be shrunk in place)"
  type        = number
  default     = 16
}

variable "auto_stop_cron" {
  description = "EventBridge cron that stops the app host (Rule 2.3)"
  type        = string
  default     = "cron(0 14 * * ? *)" # Daily 14:00 UTC = 22:00 MYT
}

# ------------------------------------------------------------------------------
# Monitoring host (always on, never auto-stopped)
# ------------------------------------------------------------------------------

variable "monitoring_instance_type" {
  description = "Monitoring host EC2 instance type"
  type        = string
  default     = "c7i-flex.large" # 2 vCPU, 4 GiB, free-tier eligible
}

variable "monitoring_root_volume_size" {
  description = "Monitoring host root EBS size in GB (EBS cannot be shrunk in place)"
  type        = number
  default     = 32
}

# ------------------------------------------------------------------------------
# Access
# ------------------------------------------------------------------------------

variable "ssh_public_key_path" {
  description = "Local path to the SSH public key used for SSM-tunneled auth (Rule 1.2)"
  type        = string
  default     = "~/.ssh/id_ed25519.pub"
}
