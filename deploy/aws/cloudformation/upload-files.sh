#!/bin/bash

# Upload static files to S3 bucket after CloudFormation deployment
# This script syncs the application files to the S3 bucket

set -e

# Configuration
PROJECT_NAME="${PROJECT_NAME:-copy-tokens}"
ENVIRONMENT="${ENVIRONMENT:-prod}"
REGION="${AWS_REGION:-us-east-1}"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

STACK_NAME="${PROJECT_NAME}-${ENVIRONMENT}"

echo -e "${GREEN}📤 Uploading files to S3...${NC}"

# Get S3 bucket name from stack outputs
BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs[?OutputKey==`S3BucketName`].OutputValue' \
    --output text)

if [ -z "$BUCKET_NAME" ]; then
    echo "❌ Could not find S3 bucket name in stack outputs"
    exit 1
fi

echo "Bucket: ${BUCKET_NAME}"
echo ""

# Get the project root directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "${SCRIPT_DIR}/../../.." && pwd )"
SRC_DIR="${PROJECT_ROOT}/src"

# Upload files with proper content types and cache control
echo "Syncing files from ${SRC_DIR}..."

aws s3 sync "${SRC_DIR}" "s3://${BUCKET_NAME}/" \
    --exclude "*" \
    --include "index.html" \
    --include "*.css" \
    --include "*.js" \
    --delete \
    --region "${REGION}"

# Set proper content types and cache headers
aws s3 cp "${SRC_DIR}/index.html" "s3://${BUCKET_NAME}/index.html" \
    --cache-control "public, max-age=3600" \
    --content-type "text/html" \
    --region "${REGION}"

aws s3 cp "${SRC_DIR}/styles.css" "s3://${BUCKET_NAME}/styles.css" \
    --cache-control "public, max-age=31536000, immutable" \
    --content-type "text/css" \
    --region "${REGION}"

aws s3 cp "${SRC_DIR}/app.js" "s3://${BUCKET_NAME}/app.js" \
    --cache-control "public, max-age=31536000, immutable" \
    --content-type "application/javascript" \
    --region "${REGION}"

# Invalidate CloudFront cache
echo ""
echo -e "${YELLOW}🔄 Invalidating CloudFront cache...${NC}"

DISTRIBUTION_ID=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs[?OutputKey==`CloudFrontDistributionId`].OutputValue' \
    --output text)

if [ -n "$DISTRIBUTION_ID" ]; then
    INVALIDATION_ID=$(aws cloudfront create-invalidation \
        --distribution-id "${DISTRIBUTION_ID}" \
        --paths "/*" \
        --query 'Invalidation.Id' \
        --output text)
    
    echo "Invalidation ID: ${INVALIDATION_ID}"
    echo "Cache invalidation in progress..."
fi

echo ""
echo -e "${GREEN}✅ Files uploaded successfully!${NC}"

