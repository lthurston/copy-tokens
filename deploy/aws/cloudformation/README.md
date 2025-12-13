# AWS CloudFormation Deployment

This directory contains CloudFormation templates for deploying Copy Tokens to AWS using nested stacks.

## Architecture

The deployment uses nested CloudFormation stacks:

1. **Main Stack** (`main.yaml`) - Orchestrates all nested stacks
2. **S3 Stack** (`s3-stack.yaml`) - Creates S3 bucket for static file hosting
3. **CloudFront Stack** (`cloudfront-stack.yaml`) - Creates CDN distribution
4. **Route53 Stack** (`route53-stack.yaml`) - Optional DNS configuration

## Prerequisites

1. **AWS CLI** installed and configured
   ```bash
   aws configure
   ```

2. **S3 Bucket** for storing CloudFormation templates (optional but recommended)
   - Create a bucket for storing nested stack templates
   - Or use local files (less recommended for production)

3. **ACM Certificate** (if using custom domain)
   - Request certificate in `us-east-1` region
   - Must be validated before deployment

4. **Route53 Hosted Zone** (if using custom domain)
   - Hosted zone must exist for your domain

## Quick Start

### 1. Basic Deployment (No Custom Domain)

```bash
export PROJECT_NAME=copy-tokens
export ENVIRONMENT=prod
export AWS_REGION=us-east-1
export S3_BUCKET=your-cf-templates-bucket

./deploy.sh
```

### 2. Deployment with Custom Domain

```bash
export PROJECT_NAME=copy-tokens
export ENVIRONMENT=prod
export AWS_REGION=us-east-1
export S3_BUCKET=your-cf-templates-bucket
export DOMAIN_NAME=copytokens.example.com
export CERTIFICATE_ARN=arn:aws:acm:us-east-1:123456789012:certificate/abc123...
export HOSTED_ZONE_ID=Z1234567890ABC

./deploy.sh
```

### 3. Upload Application Files

After deployment, upload your static files:

```bash
./upload-files.sh
```

## Manual Deployment

If you prefer to deploy manually:

### Step 1: Upload Nested Stack Templates to S3

```bash
aws s3 cp s3-stack.yaml s3://your-bucket/cloudformation/s3-stack.yaml
aws s3 cp cloudfront-stack.yaml s3://your-bucket/cloudformation/cloudfront-stack.yaml
```

### Step 2: Update main.yaml Template URLs

Edit `main.yaml` and update the `TemplateURL` values to point to your S3 bucket URLs.

### Step 3: Deploy Main Stack

```bash
aws cloudformation create-stack \
  --stack-name copy-tokens-prod \
  --template-body file://main.yaml \
  --parameters \
    ParameterKey=ProjectName,ParameterValue=copy-tokens \
    ParameterKey=Environment,ParameterValue=prod \
  --capabilities CAPABILITY_NAMED_IAM \
  --region us-east-1
```

### Step 4: Wait for Stack Creation

```bash
aws cloudformation wait stack-create-complete \
  --stack-name copy-tokens-prod \
  --region us-east-1
```

### Step 5: Upload Files

```bash
BUCKET_NAME=$(aws cloudformation describe-stacks \
  --stack-name copy-tokens-prod \
  --query 'Stacks[0].Outputs[?OutputKey==`S3BucketName`].OutputValue' \
  --output text)

aws s3 sync ../../src s3://$BUCKET_NAME/ \
  --exclude "*" \
  --include "index.html" \
  --include "*.css" \
  --include "*.js" \
  --delete
```

## Stack Parameters

### Main Stack Parameters

- `ProjectName` - Project name for resource naming (default: `copy-tokens`)
- `Environment` - Environment name: `dev`, `staging`, or `prod` (default: `prod`)
- `DomainName` - Optional custom domain name
- `CertificateArn` - Optional ACM certificate ARN (must be in us-east-1)

### Route53 Stack Parameters

- `DomainName` - Domain name to configure
- `HostedZoneId` - Route53 hosted zone ID
- `CloudFrontDistributionDomain` - CloudFront distribution domain

## Stack Outputs

The main stack provides:

- `WebsiteURL` - CloudFront distribution URL
- `S3BucketName` - S3 bucket name
- `CloudFrontDistributionId` - CloudFront distribution ID

## Cost Estimation

Approximate monthly costs:

- **S3 Storage**: ~$0.023 per GB (minimal for static files)
- **S3 Requests**: ~$0.005 per 1,000 requests
- **CloudFront**: 
  - Data transfer: ~$0.085 per GB (first 10TB)
  - Requests: ~$0.0075 per 10,000 HTTPS requests
- **Route53**: ~$0.50 per hosted zone + $0.40 per million queries

**Estimated total**: ~$1-5/month for low traffic, scales with usage.

## Updating the Application

1. **Update files locally**
2. **Upload to S3**:
   ```bash
   ./upload-files.sh
   ```
3. **Invalidate CloudFront cache** (handled automatically by upload script)

## Cleanup

To delete all resources:

```bash
# Delete Route53 stack (if deployed)
aws cloudformation delete-stack \
  --stack-name copy-tokens-prod-route53 \
  --region us-east-1

# Delete main stack (deletes nested stacks)
aws cloudformation delete-stack \
  --stack-name copy-tokens-prod \
  --region us-east-1

# Wait for deletion
aws cloudformation wait stack-delete-complete \
  --stack-name copy-tokens-prod \
  --region us-east-1
```

## Troubleshooting

### Stack Creation Fails

- Check CloudFormation events in AWS Console
- Verify S3 bucket exists and templates are accessible
- Ensure IAM permissions are sufficient
- Check certificate is validated (if using custom domain)

### Files Not Updating

- CloudFront cache may need invalidation
- Check S3 bucket contents
- Verify CloudFront distribution is enabled

### Custom Domain Not Working

- Verify certificate is in `us-east-1` region
- Check Route53 records are created
- Ensure certificate is validated
- DNS propagation can take up to 48 hours

## Security Notes

- S3 bucket is private (not publicly accessible)
- CloudFront uses Origin Access Control (OAC) to access S3
- HTTPS is enforced via CloudFront
- No public IPs or open security groups

## Environment Variables

The deployment scripts use these environment variables:

- `PROJECT_NAME` - Project name (default: `copy-tokens`)
- `ENVIRONMENT` - Environment: `dev`, `staging`, `prod` (default: `prod`)
- `AWS_REGION` - AWS region (default: `us-east-1`)
- `S3_BUCKET` - S3 bucket for CloudFormation templates
- `DOMAIN_NAME` - Custom domain name (optional)
- `CERTIFICATE_ARN` - ACM certificate ARN (optional)
- `HOSTED_ZONE_ID` - Route53 hosted zone ID (optional)

