#!/usr/bin/env bash
# ==============================================================================
# Stop an EC2 instance. EBS volumes and all data persist; only compute stops.
# Usage: stop-server.sh [terraform-output-name]
#   default ec2_instance_id          -> app host (the chatbot stack)
#   monitoring_instance_id           -> dedicated monitoring host
# ==============================================================================

set -euo pipefail

cd "$(dirname "$0")/.."

output_name="${1:-ec2_instance_id}"
instance_id=$(terraform -chdir=terraform output -raw "${output_name}")
region=$(terraform -chdir=terraform output -raw aws_region)

echo "Stopping ${instance_id} (${region})..."
aws ec2 stop-instances --region "${region}" --instance-ids "${instance_id}" >/dev/null
aws ec2 wait instance-stopped --region "${region}" --instance-ids "${instance_id}"
echo "Stopped: ${instance_id}"
