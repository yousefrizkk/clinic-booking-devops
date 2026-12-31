# Clinic Booking: DevOps Project
A clinic appointment booking app, used to practise DevOps step by step.

## Architecture
React (frontend) → Node.js API (backend) → PostgreSQL

## Project Structure
```
client/    React frontend
server/    Node.js API and database schema
```

## How to run
Requires Node.js 22.12+ and PostgreSQL.

```bash
# 1. Database (run in psql)
#    CREATE USER clinic WITH PASSWORD 'clinic';
#    CREATE DATABASE clinic OWNER clinic;

# 2. Backend
cd server
cp .env.example .env   # change the secrets
npm install
npm run setup
npm start

# 3. Frontend (second terminal)
cd client
npm install
npm run dev            # http://localhost:5173
```

## Roadmap
Each stage is checked off once it is completed and working.
Each topic will get its own `README.md`, linked from this list.

- [x] [Ansible](ansible/README.md): deploys the app to two web servers and one database server

- [ ] Docker
- [ ] CI/CD
- [ ] Terraform
- [ ] Monitoring & Logging
- [ ] Kubernetes & Helm
- [ ] EKS & Argo CD