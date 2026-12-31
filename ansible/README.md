# Ansible Deployment

Deploys the clinic booking app to three RHEL-based servers with one command.

```
Browser → web01 / web02 (nginx :80 → Node.js :3000) → db (PostgreSQL :5432)
```

## What the playbook does
| Role | Tasks |
|---|---|
| `database` | Installs PostgreSQL 16, creates the database and user, allows only the web servers |
| `backend` | Installs Node.js 22, copies the code, installs packages, runs the API as a systemd service |
| `frontend` | Builds the React app, serves it with nginx, configures SELinux and the firewall |

## Why Ansible
- Both web servers get the same configuration.
- A new server only needs an inventory entry.
- The setup is documented as code and tracked in Git.
- Secrets are kept out of the repository.

## Requirements
- Control node: Ubuntu, with Ansible installed.
- Three target servers: CentOS Stream 9 (the playbook uses `dnf`,
  so it will not run on Ubuntu targets).
- SSH key access from the control node, with passwordless sudo.

## How to run
1. Put your server IPs and SSH user in `inventory.yml`, and the key path in `ansible.cfg`.
2. Install collections:
   `ansible-galaxy collection install community.postgresql ansible.posix`
3. Create the secrets file and set `db_password`:
   `ansible-vault create group_vars/all/vault.yml`
4. Create `roles/backend/files/.env` (see `server/.env.example`).
   `DATABASE_URL` must use the database user `yousef` and the same password.
5. Set the app source path in `roles/backend/tasks/main.yml`.
6. Deploy:
   `ansible-playbook site.yml --ask-vault-pass`
7. First time only, on one web server:
   `cd /opt/clinic/server && npm run setup`, then
   `sudo systemctl restart clinic`

Open `http://<web-server-ip>`.

## Next improvements
- Rebuild the client when the code changes
- Load balancer, HTTPS and database backups