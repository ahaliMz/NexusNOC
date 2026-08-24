# Getting Started with NexusNOC

## Prerequisites

- Docker & Docker Compose
- Python 3.9+ (for local development)
- Node.js 16+ (for frontend development)
- PostgreSQL 13+ (for local development)

## Quick Start with Docker

### 1. Clone Repository
```bash
cd NexusNOC
```

### 2. Create Environment File
```bash
cp .env.example .env
# Edit .env with your settings
```

### 3. Start Services
```bash
docker-compose up -d
```

### 4. Access Application
- Frontend: http://localhost:3000
- API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Local Development

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp ../.env.example .env

# Run migrations (when database schema is ready)
# alembic upgrade head

# Start server
uvicorn app.main:app --reload
```

Server runs on http://localhost:8000

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env file (already created)

# Start development server
npm run dev
```

App runs on http://localhost:3000

## Database Setup

### Using Docker
PostgreSQL automatically starts with docker-compose.

### Local Setup
```bash
# Create database
createdb nexusnoc

# Create user
createuser nexus_user
ALTER USER nexus_user WITH PASSWORD 'nexus_password';
ALTER ROLE nexus_user CREATEDB;
```

## Testing

### Backend Tests
```bash
cd backend
pytest
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Troubleshooting

### Port Already in Use
```bash
# Change ports in docker-compose.yml or .env
docker-compose down
docker-compose up -d
```

### Database Connection Error
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# View logs
docker-compose logs postgres
```

### Frontend Not Loading
```bash
# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules
npm install
```

## Next Steps

1. Configure network credentials in settings
2. Run discovery scan on a subnet
3. View discovered devices
4. Create VLAN configurations
5. Deploy configs to devices

## Documentation

- [API Documentation](docs/API.md)
- [Discovery Engine](docs/DISCOVERY.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Vendor Commands](docs/VENDOR_COMMANDS.md)

## Support

For issues and questions:
1. Check documentation
2. Review logs: `docker-compose logs [service]`
3. Check GitHub Issues
