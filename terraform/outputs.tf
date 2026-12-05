# ==============================================================================
# Infrastructure Outputs: Operational & DNS Exports
# ==============================================================================

output "ec2_instance_id" {
  description = "The APP EC2 instance ID (used for AWS SSM Session Manager and Ansible inventory)"
  value       = module.ec2.id
}

output "monitoring_instance_id" {
  description = "The monitoring host instance ID (SSM port forwarding for Grafana/Prometheus)"
  value       = module.monitoring_ec2.id
}

output "monitoring_private_ip" {
  description = "The monitoring host private IPv4"
  value       = module.monitoring_ec2.private_ip
}

output "aws_region" {
  description = "AWS region used by all resources (consumed by scripts/)"
  value       = var.aws_region
}

output "ec2_public_ip" {
  description = "The EC2 public IPv4 (egress only; no DNS record or inbound rule depends on it)"
  value       = module.ec2.public_ip
}

output "ec2_private_ip" {
  description = "The APP EC2 private IPv4 (scraped by the monitoring host)"
  value       = module.ec2.private_ip
}

output "vpc_id" {
  description = "The ID of the custom VPC"
  value       = module.vpc.vpc_id
}

output "public_subnet_id" {
  description = "The ID of the public subnet"
  value       = module.vpc.public_subnets[0]
}

output "security_group_id" {
  description = "The ID of the app security group (no public ingress; monitoring SG may scrape)"
  value       = module.web_sg.id
}

output "cost_saver_lambda_name" {
  description = "Name of the automated FinOps Lambda shutdown function"
  value       = module.lambda.lambda_function_name
}

output "ssm_connect_command" {
  description = "Command to connect directly into the EC2 instance via AWS SSM Session Manager"
  value       = "aws ssm start-session --target ${module.ec2.id} --region ${var.aws_region}"
}
