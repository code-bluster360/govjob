# Deploying GovJob on DigitalOcean

One Droplet runs everything in Docker:

- **Caddy**: serves the site and gets a free HTTPS certificate (Let's Encrypt) automatically
- **Laravel (PHP-FPM)**: the API
- **MariaDB**: the database, never exposed to the internet

Updates are one command (`make deploy`). Nightly backups cover the database and every upload, including payment screenshots.

This flow (`make prod-env` → `make deploy` → `make prod-seed`, plus backup and restore) was rehearsed end to end in production mode before this guide was written.

---

## 1. Before you start

Have these ready:

| What | Notes |
|---|---|
| A domain name | e.g. `govjob.com.bd`, with access to its DNS settings |
| A DigitalOcean account | with an SSH key added (Settings → Security) |
| BulkSMSBD account | API key and sender ID, for OTP SMS |
| Receiving numbers | your real bKash / Nagad / Rocket numbers |
| Admin login | the mobile number and a strong password for the first admin |
| GitHub access | to `code-bluster360/govjob` |

---

## 2. Create the Droplet

In the DigitalOcean control panel: **Create → Droplets**.

| Setting | Choose |
|---|---|
| Region | **Bangalore (BLR1)** (closest to Bangladesh) or Singapore (SGP1) |
| Image | **Ubuntu 24.04 (LTS) x64** |
| Size | Basic, **at least 2 GB RAM** (building the images needs it). 4 GB once traffic grows |
| Authentication | **SSH key** (not a password) |
| Extras | Enable **Monitoring** (free). **Backups** (weekly whole-server snapshots) are a good extra safety net |

Note the Droplet's **public IPv4 address**.

## 3. Point your domain at the Droplet

At your domain's DNS provider (or **Networking → Domains** in DigitalOcean), create:

| Type | Name | Value |
|---|---|---|
| A | `@` (or a subdomain such as `learn`) | the Droplet's IPv4 |

Wait until it resolves (usually minutes, sometimes hours):

```bash
dig +short govjob.example.com
```

Caddy can only get the HTTPS certificate once this shows the Droplet's IP.

## 4. Whitelist the Droplet in BulkSMSBD

In the BulkSMSBD panel, add the Droplet's **public IPv4** to the API IP whitelist. Without this, every OTP SMS fails and nobody can sign up or reset a password.

---

## 5. Prepare the server (once, as root)

```bash
ssh root@YOUR_DROPLET_IP
```

Updates, tools and Bangladesh time (so the 3 AM backup runs at 3 AM Dhaka time):

```bash
apt update && apt -y upgrade
apt -y install git make curl ufw
timedatectl set-timezone Asia/Dhaka
```

Docker Engine with the Compose plugin, from Docker's official repository:

```bash
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt update
apt -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

2 GB of swap, so image builds don't run out of memory:

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Firewall: SSH, HTTP and HTTPS only:

```bash
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
```

A non-root user for the app:

```bash
adduser --disabled-password --gecos "" govjob
usermod -aG docker govjob
mkdir -p /home/govjob/.ssh && cp ~/.ssh/authorized_keys /home/govjob/.ssh/
chown -R govjob:govjob /home/govjob/.ssh && chmod 700 /home/govjob/.ssh
mkdir -p /opt/govjob && chown govjob:govjob /opt/govjob
```

From now on, log in as that user:

```bash
ssh govjob@YOUR_DROPLET_IP
```

## 6. Get the code

If the GitHub repository is **private**, give the server a read-only deploy key:

```bash
ssh-keygen -t ed25519 -C "govjob-droplet" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
```

Add the printed key on GitHub: repository **Settings → Deploy keys → Add deploy key** (leave "Allow write access" off). Then clone, using the branch you release from:

```bash
git clone git@github.com:code-bluster360/govjob.git /opt/govjob
cd /opt/govjob
git checkout main
```

## 7. Configure

```bash
make prod-env domain=govjob.example.com
```

This creates two private files (permissions 600), never overwriting existing ones:

- `.env`: your domain, random database passwords, and `COMPOSE_FILE` set to the production stack
- `backend/.env`: Laravel production settings with a new `APP_KEY`, debug off, HTTPS-only cookies

Then fill in the remaining values:

```bash
nano backend/.env
```

| Setting | Value |
|---|---|
| `ADMIN_MOBILE` | the first admin's mobile number, e.g. `017XXXXXXXX` |
| `ADMIN_PASSWORD` | a strong password (change it again after the first login) |
| `BULKSMSBD_API_KEY` | from the BulkSMSBD panel |
| `BULKSMSBD_SENDER_ID` | from the BulkSMSBD panel |

Keep a copy of `.env` and `backend/.env` in a password manager. They hold the database passwords and the app key.

## 8. First deploy

```bash
make deploy
make prod-seed
```

- `make deploy` builds the images (the first build takes several minutes), runs the database migrations, starts everything and checks `https://your-domain/up`.
- `make prod-seed` runs **once**. It creates the admin account, the core exam categories, default settings and policy drafts, and the bKash/Nagad/Rocket entries (switched off until you add numbers).

Open `https://your-domain` and log in at `https://your-domain/login` with `ADMIN_MOBILE` / `ADMIN_PASSWORD`.

## 9. Go-live checklist (in the admin panel)

1. **Change the admin password** (Profile). Then remove `ADMIN_PASSWORD` from `backend/.env`; it is only needed for the first seed.
2. **Settings → Payment methods**: enter the real bKash / Nagad / Rocket numbers and switch them on.
3. **Settings**: contact details, social links, the default payment-form header, and review the privacy / terms / refund policy drafts.
4. Create sub-categories, **teachers**, **courses** (banner, Facebook group link, payment-form header) and free videos.
5. Create **staff** accounts for the people who verify payments.
6. Test with a real phone: sign up (the OTP must arrive), submit a payment on a test course, approve it and check the Facebook group button appears. Then archive the test course.

---

## 10. Backups

Run nightly at 3 AM. As the `govjob` user:

```bash
crontab -e
```

and add:

```cron
0 3 * * * /opt/govjob/scripts/backup.sh >> /opt/govjob/backups/backup.log 2>&1
```

Each archive in `backups/` holds the database and **all uploads, including payment screenshots** (read from the Docker volume). Archives are private (600) and kept for 14 days.

**Off-site copy (DigitalOcean Spaces).** A backup on the same server doesn't survive losing the server. Create a **private** Spaces bucket and a Spaces access key in the control panel, then:

```bash
sudo apt -y install rclone
mkdir -p ~/.config/rclone && nano ~/.config/rclone/rclone.conf
```

```ini
[spaces]
type = s3
provider = DigitalOcean
access_key_id = YOUR_SPACES_KEY
secret_access_key = YOUR_SPACES_SECRET
endpoint = sgp1.digitaloceanspaces.com
acl = private
```

Add these to `crontab -e`. They copy new archives after each backup, and every Sunday remove copies older than 60 days:

```cron
30 3 * * * rclone copy /opt/govjob/backups spaces:YOUR-BUCKET/govjob --include 'govjob_backup_*' >> /opt/govjob/backups/offsite.log 2>&1
0 4 * * 0 rclone delete --min-age 60d spaces:YOUR-BUCKET/govjob >> /opt/govjob/backups/offsite.log 2>&1
```

**Restoring** replaces the current database and all uploads with the archive's (it asks you to type `restore` first):

```bash
./scripts/restore.sh backups/govjob_backup_YYYYMMDD_HHMMSS.tar.gz
```

Do a restore drill now and then: restore a recent archive onto a test Droplet and check the site.

---

## 11. Updating the site

```bash
cd /opt/govjob
make deploy
```

This pulls the latest code (`git pull --ff-only`), rebuilds, migrates while the old version keeps serving, restarts, runs the health check and clears old images.

## 12. Day-to-day operations

| Task | Command |
|---|---|
| Service status | `make prod-ps` |
| Follow logs | `make prod-logs` (or `s=app`, `s=web`, `s=db`) |
| Laravel commands | `make prod-artisan c="migrate:status"` |
| Laravel log file | `docker compose exec app sh -c 'tail -n 100 storage/logs/laravel-*.log'` |
| Restart everything | `make prod-down && make prod-up` |
| Disk usage | `df -h` and `docker system df` |

> **Never run `docker compose down -v`.** `-v` deletes the volumes: the database, all uploads and the HTTPS certificates. `make prod-down` keeps them.

## 13. Troubleshooting

| Symptom | Check |
|---|---|
| Browser shows a certificate error | `dig +short your-domain` must show the Droplet IP, and ports 80/443 must be open. Then look at `make prod-logs s=web` |
| `make deploy` says APP_KEY / APP_ENV / APP_DEBUG problem | Fix `backend/.env` as the message says (`make prod-env` creates correct defaults) |
| OTP SMS never arrives | BulkSMSBD balance and **IP whitelist**, and `BULKSMSBD_API_KEY` / `BULKSMSBD_SENDER_ID`. Errors are logged in `storage/logs/sms.log` |
| "Server error" pages | the Laravel log file (see above) and `make prod-logs s=app` |
| Build killed / out of memory | make sure the swap file exists (`swapon --show`), or resize the Droplet to 4 GB |

## 14. Security notes

- `.env` and `backend/.env` are private (600) and never committed or copied into images.
- Keep `SMS_DRIVER=bulksmsbd`. `bypass` accepts any OTP, which would let anyone take over any account.
- The database port is never published. Only ports 80/443 (Caddy) are reachable.
- Ubuntu installs security updates automatically (unattended-upgrades). Reboot when the login message asks for it, at a quiet hour.
- Facebook group links are only sent to enrolled students and admin/staff. Payment screenshots stay private and are only streamed to admin/staff.
