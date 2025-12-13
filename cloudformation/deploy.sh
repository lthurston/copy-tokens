#!/bin/bash

# Deploy Copy Tokens to AWS using CloudFormation nested stacks
# This script handles uploading nested stack templates and deploying the main stack

set -e

# Configuration
PROJECT_NAME="${PROJECT_NAME:-copy-tokens}"
ENVIRONMENT="${ENVIRONMENT:-prod}"
REGION="${AWS_REGION:-us-east-1}"
S3_BUCKET="${S3_BUCKET:-}"  # S3 bucket for storing CloudFormation templates
STACK_NAME="${PROJECT_NAME}-${ENVIRONMENT}"

# Optional parameters
DOMAIN_NAME="${DOMAIN_NAME:-}"
CERTIFICATE_ARN="${CERTIFICATE_ARN:-}"
HOSTED_ZONE_ID="${HOSTED_ZONE_ID:-}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Deploying Copy Tokens to AWS${NC}"
echo ""

# Check AWS CLI
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI not found. Please install it first.${NC}"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ AWS credentials not configured. Please run 'aws configure'${NC}"
    exit 1
fi

# Get the directory of this script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
TEMPLATE_DIR="$SCRIPT_DIR"

# If S3_BUCKET is provided, upload nested stacks to S3
if [ -n "$S3_BUCKET" ]; then
    echo -e "${YELLOW}📦 Uploading nested stack templates to S3...${NC}"
    
    # Create bucket if it doesn't exist
    if ! aws s3 ls "s3://${S3_BUCKET}" 2>&1 > /dev/null; then
        echo "Creating S3 bucket: ${S3_BUCKET}"
        aws s3 mb "s3://${S3_BUCKET}" --region "${REGION}"
    fi
    
    # Upload nested stack templates
    aws s3 cp "${TEMPLATE_DIR}/s3-stack.yaml" "s3://${S3_BUCKET}/cloudformation/s3-stack.yaml"
    aws s3 cp "${TEMPLATE_DIR}/cloudfront-stack.yaml" "s3://${S3_BUCKET}/cloudformation/cloudfront-stack.yaml"
    
    if [ -n "$DOMAIN_NAME" ] && [ -n "$HOSTED_ZONE_ID" ]; then
        aws s3 cp "${TEMPLATE_DIR}/route53-stack.yaml" "s3://${S3_BUCKET}/cloudformation/route53-stack.yaml"
    fi
    
    echo -e "${GREEN}✅ Templates uploaded${NC}"
    echo ""
    
    # Update template URLs in main.yaml to use S3
    MAIN_TEMPLATE="${TEMPLATE_DIR}/main.yaml"
    TEMP_TEMPLATE="${TEMPLATE_DIR}/main-temp.yaml"
    
    sed "s|s3-stack.yaml|https://${S3_BUCKET}.s3.${REGION}.amazonaws.com/cloudformation/s3-stack.yaml|g" \
        "${MAIN_TEMPLATE}" | \
    sed "s|cloudfront-stack.yaml|https://${S3_BUCKET}.s3.${REGION}.amazonaws.com/cloudformation/cloudfront-stack.yaml|g" > \
        "${TEMP_TEMPLATE}"
    
    DEPLOY_TEMPLATE="${TEMP_TEMPLATE}"
else
    echo -e "${YELLOW}⚠️  No S3_BUCKET specified. Using local template files.${NC}"
    echo "   Note: Nested stacks require templates to be in S3 or accessible via HTTPS"
    echo ""
    DEPLOY_TEMPLATE="${TEMPLATE_DIR}/main.yaml"
fi

# Prepare parameters
PARAMETERS="ParameterKey=ProjectName,ParameterValue=${PROJECT_NAME}"
PARAMETERS="${PARAMETERS} ParameterKey=Environment,ParameterValue=${ENVIRONMENT}"

if [ -n "$DOMAIN_NAME" ]; then
    PARAMETERS="${PARAMETERS} ParameterKey=DomainName,ParameterValue=${DOMAIN_NAME}"
fi

if [ -n "$CERTIFICATE_ARN" ]; then
    PARAMETERS="${PARAMETERS} ParameterKey=CertificateArn,ParameterValue=${CERTIFICATE_ARN}"
fi

# Check if stack exists
if aws cloudformation describe-stacks --stack-name "${STACK_NAME}" --region "${REGION}" &> /dev/null; then
    echo -e "${YELLOW}📝 Stack exists. Updating...${NC}"
    OPERATION="update-stack"
else
    echo -e "${GREEN}🆕 Creating new stack...${NC}"
    OPERATION="create-stack"
fi

# Deploy the stack
echo ""
echo "Deploying CloudFormation stack: ${STACK_NAME}"
echo "Region: ${REGION}"
echo ""

aws cloudformation ${OPERATION} \
    --stack-name "${STACK_NAME}" \
    --template-body "file://${DEPLOY_TEMPLATE}" \
    --parameters ${PARAMETERS} \
    --capabilities CAPABILITY_NAMED_IAM \
    --region "${REGION}" \
    --tags "Key=Project,Value=${PROJECT_NAME}" "Key=Environment,Value=${ENVIRONMENT}"

# Wait for stack operation to complete
echo ""
echo -e "${YELLOW}⏳ Waiting for stack operation to complete...${NC}"
aws cloudformation wait stack-${OPERATION%-stack}-complete \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}"

# Get stack outputs
echo ""
echo -e "${GREEN}✅ Stack deployment complete!${NC}"
echo ""
echo "Stack Outputs:"
aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs' \
    --output table

# Clean up temp file if created
if [ -n "$TEMP_TEMPLATE" ] && [ -f "$TEMP_TEMPLATE" ]; then
    rm "$TEMP_TEMPLATE"
fi

# Deploy Route53 stack if domain is provided
if [ -n "$DOMAIN_NAME" ] && [ -n "$HOSTED_ZONE_ID" ]; then
    echo ""
    echo -e "${YELLOW}🌐 Deploying Route53 DNS configuration...${NC}"
    
    # Get CloudFront distribution domain from stack outputs
    CF_DOMAIN=$(aws cloudformation describe-stacks \
        --stack-name "${STACK_NAME}" \
        --region "${REGION}" \
        --query 'Stacks[0].Outputs[?OutputKey==`DistributionURL`].OutputValue' \
        --output text)
    
    R53_STACK_NAME="${STACK_NAME}-route53"
    
    if aws cloudformation describe-stacks --stack-name "${R53_STACK_NAME}" --region "${REGION}" &> /dev/null; then
        R53_OPERATION="update-stack"
    else
        R53_OPERATION="create-stack"
    fi
    
    if [ -n "$S3_BUCKET" ]; then
        R53_TEMPLATE="https://${S3_BUCKET}.s3.${REGION}.amazonaws.com/cloudformation/route53-stack.yaml"
        aws cloudformation ${R53_OPERATION} \
            --stack-name "${R53_STACK_NAME}" \
            --template-url "${R53_TEMPLATE}" \
            --parameters \
                "ParameterKey=ProjectName,ParameterValue=${PROJECT_NAME}" \
                "ParameterKey=Environment,ParameterValue=${ENVIRONMENT}" \
                "ParameterKey=DomainName,ParameterValue=${DOMAIN_NAME}" \
                "ParameterKey=HostedZoneId,ParameterValue=${HOSTED_ZONE_ID}" \
                "ParameterKey=CloudFrontDistributionDomain,ParameterValue=${CF_DOMAIN}" \
            --region "${REGION}"
    else
        aws cloudformation ${R53_OPERATION} \
            --stack-name "${R53_STACK_NAME}" \
            --template-body "file://${TEMPLATE_DIR}/route53-stack.yaml" \
            --parameters \
                "ParameterKey=ProjectName,ParameterValue=${PROJECT_NAME}" \
                "ParameterKey=Environment,ParameterValue=${ENVIRONMENT}" \
                "ParameterKey=DomainName,ParameterValue=${DOMAIN_NAME}" \
                "ParameterKey=HostedZoneId,ParameterValue=${HOSTED_ZONE_ID}" \
                "ParameterKey=CloudFrontDistributionDomain,ParameterValue=${CF_DOMAIN}" \
            --region "${REGION}"
    fi
    
    aws cloudformation wait stack-${R53_OPERATION%-stack}-complete \
        --stack-name "${R53_STACK_NAME}" \
        --region "${REGION}"
    
    echo -e "${GREEN}✅ DNS configuration complete!${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Deployment complete!${NC}"

