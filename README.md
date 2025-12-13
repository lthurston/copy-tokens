# Copy Tokens

A web application for tokenizing text files and copying individual tokens to the clipboard.

## Deployment Options

### Deploy to DigitalOcean App Platform

The easiest way to deploy this application is via DigitalOcean App Platform:

#### Automated Setup
```bash
./deploy.sh
```

This will check your git setup and guide you through the deployment process.

#### Manual Setup

1. Push this code to a GitHub repository
2. Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
3. Click "Create App" and connect your GitHub repo
4. DigitalOcean will auto-detect the Dockerfile
5. Deploy!

See [deploy/digitalocean/DEPLOY.md](./deploy/digitalocean/DEPLOY.md) for detailed deployment instructions.

### Deploy to AWS

#### Option 1: EC2 (Free Tier Eligible - Simplest)

Deploy to a free-tier EC2 instance with nginx:

```bash
cd deploy/aws/cloudformation/ec2
export KEY_PAIR_NAME=your-key-pair-name
./deploy.sh
```

See [deploy/aws/cloudformation/ec2/README.md](./deploy/aws/cloudformation/ec2/README.md) for detailed EC2 deployment instructions.

#### Option 2: S3 + CloudFront (Scalable)

Deploy to AWS using CloudFormation nested stacks:

```bash
cd deploy/aws/cloudformation
export PROJECT_NAME=copy-tokens
export ENVIRONMENT=prod
export S3_BUCKET=your-cf-templates-bucket
./deploy.sh
./upload-files.sh
```

See [deploy/aws/cloudformation/README.md](./deploy/aws/cloudformation/README.md) for detailed S3/CloudFront deployment instructions.

## Project Structure

```
copy-tokens/
├── src/              # Application source files
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── docker/           # Docker configuration
│   ├── Dockerfile
│   └── docker-compose.yml
├── deploy/           # Deployment configurations
│   ├── aws/          # AWS CloudFormation templates
│   └── digitalocean/ # DigitalOcean deployment scripts
└── docs/             # Additional documentation
```

## Running Locally

### Using Docker Compose (Recommended)

```bash
cd docker
docker-compose up --build
```

The application will be available at `http://localhost:8080`

### Using Docker directly

```bash
# Build the image (from project root)
docker build -f docker/Dockerfile -t copy-tokens .

# Run the container
docker run -p 8080:80 copy-tokens
```

The application will be available at `http://localhost:8080`

### Running without Docker

Simply open `src/index.html` in your web browser.

