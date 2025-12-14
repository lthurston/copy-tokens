# Copy Tokens

A web application for tokenizing text files and copying individual tokens to the clipboard.

> **Note**: This project was written entirely by AI. Deployment configurations have not been tested and may require adjustments before use.

## Usage

### Getting Started

1. **Upload a file**: Drag and drop a text file onto the upload area, or click to browse and select a file. Supported file types include `.txt`, `.json`, `.md`, `.yaml`, `.yml`, `.csv`, `.log`, `.ini`, and `.conf`.

2. **View tokens**: Once uploaded, the file content is automatically tokenized and displayed with line numbers. Each token is clickable and can be copied to your clipboard.

### Copying Tokens

- **Click a token**: Click any token to copy it to your clipboard. The token will be highlighted to indicate it has been copied.
- **Keyboard navigation**: Use the **Tab** key to navigate through tokens sequentially. The currently focused token is automatically copied to your clipboard.
- **Skip ahead**: Type a number (e.g., `5`) and then press **Tab** to skip ahead that many tokens.
- **Skip back**: Type a number (e.g., `3`) and then press **Shift+Tab** to skip back that many tokens.

### Token Configuration

#### Token Splitter

After uploading a file, you can configure how tokens are split:

- **Default**: Tokens are split on whitespace (`\s+`)
- **Custom patterns**: Enter a regex pattern to split tokens differently (e.g., `,` for comma-separated values, `\t` for tab-separated)
- **Quick examples**: Click the example buttons to quickly apply common splitter patterns (comma, semicolon, pipe, etc.)

#### Token Filtering

Filter tokens using regular expressions:

- **Include filter**: Only show tokens that match the specified regex pattern
- **Exclude filter**: Hide tokens that match the specified regex pattern
- **Multiple filters**: Add multiple include/exclude rules to create complex filtering logic
- **Filter Tokens button**: Appears when filters are applied. Click to apply your filter rules.
- **Reset**: Click "Reset to Original" to remove all filters and return to the original token list

### Theme Selection

Choose your preferred theme:

- **System**: Automatically matches your system's color scheme
- **Light**: Always use light mode
- **Dark**: Always use dark mode

The theme selector appears in the top-right corner before a file is uploaded, and moves into the clipboard display box after a file is uploaded.

### Clipboard Display

Once you copy a token, a sticky clipboard box appears at the top of the page showing:
- The last copied token value
- The current theme selector
- Quick access to copy the value again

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

