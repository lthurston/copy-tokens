# Copy Tokens

A web application for tokenizing text files and copying individual tokens to the clipboard.

## Running with Docker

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

## Running without Docker

Simply open `index.html` in your web browser.

