#!/bin/bash

# Quick deployment script for DigitalOcean App Platform
# This script helps set up the repository for deployment

set -e

echo "🚀 Copy Tokens - DigitalOcean App Platform Deployment Setup"
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📦 Initializing git repository..."
    git init
    echo "✅ Git repository initialized"
fi

# Check if files are committed
if [ -z "$(git status --porcelain)" ]; then
    echo "✅ All files are committed"
else
    echo "⚠️  You have uncommitted changes. Please commit them first:"
    echo "   git add ."
    echo "   git commit -m 'Ready for deployment'"
    exit 1
fi

# Check if remote is set
if [ -z "$(git remote -v)" ]; then
    echo "⚠️  No git remote configured."
    echo "   Please add your GitHub repository:"
    echo "   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
    echo "   git push -u origin main"
    exit 1
else
    echo "✅ Git remote configured"
    git remote -v
fi

echo ""
echo "📋 Next steps:"
echo "1. Push your code to GitHub:"
echo "   git push -u origin main"
echo ""
echo "2. Go to DigitalOcean App Platform:"
echo "   https://cloud.digitalocean.com/apps"
echo ""
echo "3. Click 'Create App' and connect your GitHub repository"
echo ""
echo "4. DigitalOcean will auto-detect your Dockerfile"
echo ""
echo "5. Configure:"
echo "   - Name: copy-tokens"
echo "   - Region: Choose your preferred region"
echo "   - Instance Size: Basic XXS ($5/month)"
echo ""
echo "6. Click 'Create Resources' to deploy"
echo ""
echo "✨ Your app will be live in a few minutes!"
echo ""
echo "For more details, see deploy/digitalocean/DEPLOY.md"

