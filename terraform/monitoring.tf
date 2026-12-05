# ==============================================================================
# Dedicated Monitoring Host (Prometheus + Grafana + its own tunnel connector)
# ==============================================================================
# Why a second instance: the app host is stopped nightly by the cost-saver
# Lambda (Rule 2.3) and manually with `make stop`. Monitoring has to outlive
# that, so it lives on its own always-on host.
#
# Deliberate cost exception (Rule 2.1): t3.medium runs 24/7 at roughly $30/month
# and is intentionally excluded from the auto-stop Lambda.
#
# IAM: reuses module.ec2_ssm_role. That role carries only
# AmazonSSMManagedInstanceCore, and one instance profile can attach to many
# instances, so a second role would be the same policy under a new name.
# ==============================================================================

module "monitoring_ec2" {
  source  = "terraform-aws-modules/ec2-instance/aws"
  version = "~> 6.4"

  name          = "${var.project_name}-monitoring"
  ami           = data.aws_ami.ubuntu.id
  instance_type = var.monitoring_instance_type

  key_name               = aws_key_pair.ansible.key_name
  subnet_id              = module.vpc.public_subnets[0]
  vpc_security_group_ids = [module.monitoring_sg.id]
  iam_instance_profile   = module.ec2_ssm_role.instance_profile_name

  associate_public_ip_address = true

  create_security_group       = false
  create_iam_instance_profile = false
  create_eip                  = false

  # Conflicts with root_block_device.tags when true
  enable_volume_tags = false

  root_block_device = {
    volume_type           = "gp3"
    size                  = var.monitoring_root_volume_size
    delete_on_termination = true
    encrypted             = true
    tags                  = { Name = "${var.project_name}-monitoring-root-volume" }
  }

  # Same bootstrap as the app host: enable the SSM agent only.
  user_data = file("${path.module}/userdata.sh")

  tags = {
    Name = "${var.project_name}-monitoring"
  }
}
