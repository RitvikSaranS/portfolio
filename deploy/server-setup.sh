#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu 24.04 (ARM64) EC2 instance.
# Run on the server: bash deploy/server-setup.sh
set -euo pipefail

# 2 GB swap: a t4g.small has 2 GB RAM, and the Next.js build needs headroom.
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

# Docker Engine + Compose plugin
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

# Keep Docker's logs from filling the disk
sudo tee /etc/docker/daemon.json >/dev/null <<'JSON'
{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" } }
JSON
sudo systemctl restart docker

echo
echo "Done. Log out and back in (so the docker group applies), then:"
echo "  cp deploy/env.production.example deploy/.env && nano deploy/.env"
echo "  bash deploy/deploy.sh"
