# Copy Tokens

A web application for tokenizing text files and copying individual tokens to the clipboard.

## Quick Deploy to DigitalOcean App Platform

The easiest way to deploy this application is via DigitalOcean App Platform:

### Automated Setup
```bash
./deploy.sh
```

This will check your git setup and guide you through the deployment process.

### Manual Setup

1. Push this code to a GitHub repository
2. Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
3. Click "Create App" and connect your GitHub repo
4. DigitalOcean will auto-detect the Dockerfile
5. Deploy!

See [DEPLOY.md](./DEPLOY.md) for detailed deployment instructions.

## Running Locally

### Using Docker Compose (Recommended)

```bash
docker-compose up --build
```

The application will be available at `http://localhost:8080`

### Using Docker directly

```bash
# Build the image
docker build -t copy-tokens .

# Run the container
docker run -p 8080:80 copy-tokens
```

The application will be available at `http://localhost:8080`

### Running without Docker

Simply open `index.html` in your web browser.

