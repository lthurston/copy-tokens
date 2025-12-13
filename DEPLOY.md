# Deploying to DigitalOcean App Platform

This application can be deployed to DigitalOcean App Platform with minimal configuration.

## Option 1: Deploy via DigitalOcean Dashboard (Easiest)

1. **Push your code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```

2. **Deploy via DigitalOcean Dashboard:**
   - Go to [DigitalOcean App Platform](https://cloud.digitalocean.com/apps)
   - Click "Create App"
   - Connect your GitHub repository
   - DigitalOcean will auto-detect the Dockerfile
   - Configure:
     - **Name**: copy-tokens
     - **Region**: Choose your preferred region
     - **Resource Type**: Basic ($5/month minimum)
     - **Instance Size**: Basic XXS (512MB RAM)
   - Click "Create Resources"
   - Your app will be deployed automatically

## Option 2: Deploy via DigitalOcean CLI (doctl)

1. **Install doctl** (if not already installed):
   ```bash
   # macOS
   brew install doctl
   
   # Or download from: https://github.com/digitalocean/doctl/releases
   ```

2. **Authenticate doctl:**
   ```bash
   doctl auth init
   ```

3. **Deploy the app:**
   ```bash
   doctl apps create --spec .do/app.yaml
   ```

   Note: You'll need to update `.do/app.yaml` with your GitHub repository details first.

## Option 3: Deploy as Static Site (Alternative)

If you prefer to deploy as a static site instead of using Docker:

1. Go to DigitalOcean App Platform
2. Create a new Static Site
3. Connect your GitHub repository
4. Configure:
   - **Build Command**: (leave empty - no build needed)
   - **Output Directory**: `/` (root)
   - **Index Document**: `index.html`
5. Deploy

## Environment Variables

No environment variables are required for this application.

## Custom Domain

After deployment, you can add a custom domain in the App Platform dashboard:
1. Go to your app settings
2. Navigate to "Domains"
3. Add your custom domain
4. Follow the DNS configuration instructions

## Updating the App

Once deployed, any push to your connected GitHub branch will automatically trigger a new deployment.

## Cost

- **Basic XXS**: ~$5/month (512MB RAM, 1 vCPU)
- **Basic XS**: ~$12/month (1GB RAM, 1 vCPU) - recommended for better performance

## Troubleshooting

- **Build fails**: Ensure all files (index.html, styles.css, app.js) are in the repository
- **App not loading**: Check the health check path is set to `/`
- **Port issues**: The Dockerfile exposes port 80, which App Platform handles automatically

