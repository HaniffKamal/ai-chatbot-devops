# ==============================================================================
# Ansible Inventory Generator: Dynamic .tftpl Rendering (Rule 7.2 & 8.2)
# ==============================================================================
# Purpose:
#   Automatically provisions and renders the target host inventory for Ansible
#   using Terraform's native templatefile() engine and the local_file provider.
#   Ensures zero manual copy-pasting across terraform apply / destroy cycles.
#
# Both hosts are rendered: the app host (chatbot group) and the dedicated
# monitoring host. `app_private_ip` is passed to the monitoring group so
# Prometheus knows what to scrape.
# ==============================================================================

resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content = templatefile("${path.module}/templates/inventory.ini.tftpl", {
    app_instance_id        = module.ec2.id
    monitoring_instance_id = module.monitoring_ec2.id
    app_private_ip         = module.ec2.private_ip
    ssh_user               = "ubuntu"
  })
}
