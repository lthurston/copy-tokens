# Project Structure

This document describes the organization of the Copy Tokens project.

## Directory Structure

```
copy-tokens/
├── src/                          # Application source files
│   ├── index.html               # Main HTML file
│   ├── styles.css               # CSS styles
│   ├── app.js                   # JavaScript application logic
│   └── sample.txt               # Sample file for testing
│
├── docker/                      # Docker configuration
│   ├── Dockerfile               # Docker image definition
│   └── docker-compose.yml      # Docker Compose configuration
│
├── deploy/                      # Deployment configurations
│   ├── aws/                    # AWS deployment
│   │   └── cloudformation/    # CloudFormation templates
│   │       ├── main.yaml      # Main S3/CloudFront stack
│   │       ├── s3-stack.yaml  # S3 bucket stack
│   │       ├── cloudfront-stack.yaml  # CloudFront CDN stack
│   │       ├── route53-stack.yaml     # Route53 DNS stack
│   │       ├── ec2/           # EC2 deployment
│   │       │   ├── main.yaml  # EC2 instance stack
│   │       │   ├── deploy.sh  # EC2 deployment script
│   │       │   └── README.md  # EC2 deployment docs
│   │       ├── ecs/           # ECS deployment (optional)
│   │       ├── deploy.sh      # S3/CloudFront deployment script
│   │       ├── upload-files.sh # File upload script
│   │       └── README.md      # AWS deployment docs
│   │
│   └── digitalocean/           # DigitalOcean deployment
│       ├── deploy.sh          # Deployment helper script
│       └── DEPLOY.md          # DigitalOcean deployment docs
│
├── docs/                       # Additional documentation
│   └── PROJECT_STRUCTURE.md   # This file
│
├── .dockerignore              # Docker ignore patterns
├── .gitignore                 # Git ignore patterns
└── README.md                  # Main project documentation
```

## File Organization Principles

1. **Source Files** (`src/`): All application code (HTML, CSS, JavaScript)
2. **Docker** (`docker/`): Containerization configuration
3. **Deployment** (`deploy/`): Platform-specific deployment configs
   - Organized by cloud provider (aws, digitalocean)
   - Each provider has its own subdirectories
4. **Documentation** (`docs/`): Additional documentation files
5. **Root**: Only essential files (README, config files)

## Building and Running

### Local Development
- Source files are in `src/`
- Open `src/index.html` in a browser

### Docker
- Dockerfile and docker-compose.yml are in `docker/`
- Build context is project root
- Files are copied from `src/` directory

### Deployment
- Each deployment method has its own directory under `deploy/`
- Scripts reference `src/` for application files
- Platform-specific configs are isolated

## Adding New Files

- **Application code**: Add to `src/`
- **Docker config**: Add to `docker/`
- **Deployment config**: Add to `deploy/<platform>/`
- **Documentation**: Add to `docs/` or root `README.md`

