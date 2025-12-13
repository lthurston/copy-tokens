#!/bin/bash

# Deploy Copy Tokens to EC2 using CloudFormation
# This script creates the stack and uploads files to the instance

set -e

# Configuration
PROJECT_NAME="${PROJECT_NAME:-copy-tokens}"
ENVIRONMENT="${ENVIRONMENT:-prod}"
REGION="${AWS_REGION:-us-east-1}"
KEY_PAIR_NAME="${KEY_PAIR_NAME:-}"  # Required
STACK_NAME="${PROJECT_NAME}-${ENVIRONMENT}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Deploying Copy Tokens to EC2${NC}"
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

# Check if key pair name is provided
if [ -z "$KEY_PAIR_NAME" ]; then
    echo -e "${RED}❌ KEY_PAIR_NAME environment variable is required${NC}"
    echo "   Example: export KEY_PAIR_NAME=my-key-pair"
    echo ""
    echo "Available key pairs:"
    aws ec2 describe-key-pairs --region "${REGION}" --query 'KeyPairs[*].KeyName' --output table
    exit 1
fi

# Get the directory of this script
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "${SCRIPT_DIR}/../../../../.." && pwd )"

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
echo "Key Pair: ${KEY_PAIR_NAME}"
echo ""

aws cloudformation ${OPERATION} \
    --stack-name "${STACK_NAME}" \
    --template-body "file://${SCRIPT_DIR}/main.yaml" \
    --parameters \
        "ParameterKey=ProjectName,ParameterValue=${PROJECT_NAME}" \
        "ParameterKey=Environment,ParameterValue=${ENVIRONMENT}" \
        "ParameterKey=KeyPairName,ParameterValue=${KEY_PAIR_NAME}" \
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

PUBLIC_IP=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs[?OutputKey==`PublicIP`].OutputValue' \
    --output text)

INSTANCE_ID=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs[?OutputKey==`InstanceId`].OutputValue' \
    --output text)

echo "Stack Outputs:"
aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query 'Stacks[0].Outputs' \
    --output table

# Wait for instance to be ready
echo ""
echo -e "${YELLOW}⏳ Waiting for instance to be ready...${NC}"
aws ec2 wait instance-status-ok \
    --instance-ids "${INSTANCE_ID}" \
    --region "${REGION}"

# Wait a bit more for nginx to start
echo "Waiting for nginx to start..."
sleep 10

# Upload files
echo ""
echo -e "${YELLOW}📤 Uploading application files...${NC}"

# Find the key file
KEY_FILE=""
if [ -f ~/.ssh/${KEY_PAIR_NAME}.pem ]; then
    KEY_FILE=~/.ssh/${KEY_PAIR_NAME}.pem
elif [ -f ~/.ssh/id_rsa ]; then
    KEY_FILE=~/.ssh/id_rsa
else
    echo -e "${YELLOW}⚠️  Could not find SSH key file.${NC}"
    echo "   Please upload files manually:"
    echo "   scp index.html styles.css app.js ec2-user@${PUBLIC_IP}:/tmp/"
    echo "   ssh ec2-user@${PUBLIC_IP}"
    echo "   sudo cp /tmp/*.html /tmp/*.css /tmp/*.js /usr/share/nginx/html/"
    echo "   sudo systemctl restart nginx"
    exit 0
fi

# Set correct permissions on key file
chmod 400 "${KEY_FILE}" 2>/dev/null || true

# Upload files
scp -i "${KEY_FILE}" \
    -o StrictHostKeyChecking=no \
    -o UserKnownHostsFile=/dev/null \
    "${PROJECT_ROOT}/src/index.html" \
    "${PROJECT_ROOT}/src/styles.css" \
    "${PROJECT_ROOT}/src/app.js" \
    ec2-user@${PUBLIC_IP}:/tmp/

# Move files to nginx directory and restart
ssh -i "${KEY_FILE}" \
    -o StrictHostKeyChecking=no \
    -o UserKnownHostsFile=/dev/null \
    ec2-user@${PUBLIC_IP} << 'EOF'
sudo cp /tmp/index.html /tmp/styles.css /tmp/app.js /usr/share/nginx/html/
sudo chown nginx:nginx /usr/share/nginx/html/*
sudo chmod 644 /usr/share/nginx/html/*
sudo systemctl restart nginx
rm /tmp/index.html /tmp/styles.css /tmp/app.js
EOF

echo ""
echo -e "${GREEN}✅ Files uploaded successfully!${NC}"
echo ""
echo -e "${GREEN}🎉 Deployment complete!${NC}"
echo ""
echo "Your application is available at:"
echo -e "${GREEN}http://${PUBLIC_IP}${NC}"
echo ""
echo "To SSH into the instance:"
echo "ssh -i ${KEY_FILE} ec2-user@${PUBLIC_IP}"

