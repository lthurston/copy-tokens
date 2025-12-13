# EC2 Deployment - Copy Tokens

Simple deployment to a free-tier EC2 instance using nginx to serve static files.

## Prerequisites

1. **AWS CLI** installed and configured
   ```bash
   aws configure
   ```

2. **EC2 Key Pair** created in your AWS account
   - Go to EC2 Console → Key Pairs → Create Key Pair
   - Download the `.pem` file
   - Save it to `~/.ssh/` with appropriate permissions

3. **AWS Free Tier Eligibility**
   - New AWS accounts get 750 hours/month of t2.micro instances
   - Must be in a region that supports free tier

## Quick Deployment

### 1. Set Environment Variables

```bash
export PROJECT_NAME=copy-tokens
export ENVIRONMENT=prod
export AWS_REGION=us-east-1
export KEY_PAIR_NAME=your-key-pair-name
```

### 2. Deploy

```bash
cd cloudformation/ec2
./deploy.sh
```

The script will:
- Create CloudFormation stack with EC2 instance
- Install and configure nginx
- Upload your application files
- Provide the public IP address

### 3. Access Your Application

The script will output the public IP. Access your application at:
```
http://<PUBLIC_IP>
```

## Manual Deployment

If you prefer to deploy manually:

### Step 1: Create Stack

```bash
aws cloudformation create-stack \
  --stack-name copy-tokens-prod \
  --template-body file://main.yaml \
  --parameters \
    ParameterKey=ProjectName,ParameterValue=copy-tokens \
    ParameterKey=Environment,ParameterValue=prod \
    ParameterKey=KeyPairName,ParameterValue=your-key-pair-name \
  --region us-east-1
```

### Step 2: Wait for Stack Creation

```bash
aws cloudformation wait stack-create-complete \
  --stack-name copy-tokens-prod \
  --region us-east-1
```

### Step 3: Get Public IP

```bash
PUBLIC_IP=$(aws cloudformation describe-stacks \
  --stack-name copy-tokens-prod \
  --region us-east-1 \
  --query 'Stacks[0].Outputs[?OutputKey==`PublicIP`].OutputValue' \
  --output text)

echo "Public IP: ${PUBLIC_IP}"
```

### Step 4: Upload Files

```bash
# From project root directory
scp -i ~/.ssh/your-key.pem \
  src/index.html src/styles.css src/app.js \
  ec2-user@${PUBLIC_IP}:/tmp/

# SSH and move files
ssh -i ~/.ssh/your-key.pem ec2-user@${PUBLIC_IP}
sudo cp /tmp/*.html /tmp/*.css /tmp/*.js /usr/share/nginx/html/
sudo chown nginx:nginx /usr/share/nginx/html/*
sudo systemctl restart nginx
exit
```

## Updating the Application

To update files after initial deployment:

```bash
# Get public IP from stack
PUBLIC_IP=$(aws cloudformation describe-stacks \
  --stack-name copy-tokens-prod \
  --region us-east-1 \
  --query 'Stacks[0].Outputs[?OutputKey==`PublicIP`].OutputValue' \
  --output text)

# Upload new files (from project root)
scp -i ~/.ssh/your-key.pem \
  src/index.html src/styles.css src/app.js \
  ec2-user@${PUBLIC_IP}:/tmp/

# Move and restart
ssh -i ~/.ssh/your-key.pem ec2-user@${PUBLIC_IP} << 'EOF'
sudo cp /tmp/*.html /tmp/*.css /tmp/*.js /usr/share/nginx/html/
sudo chown nginx:nginx /usr/share/nginx/html/*
sudo systemctl restart nginx
EOF
```

## Stack Parameters

- `ProjectName` - Project name for resource naming (default: `copy-tokens`)
- `Environment` - Environment name: `dev`, `staging`, or `prod` (default: `prod`)
- `KeyPairName` - **Required** - EC2 Key Pair name for SSH access
- `InstanceType` - EC2 instance type (default: `t2.micro` - free tier eligible)
- `AllowedCIDR` - CIDR block for security group (default: `0.0.0.0/0` for public)

## Stack Outputs

- `InstanceId` - EC2 Instance ID
- `PublicIP` - Elastic IP address
- `WebsiteURL` - Full website URL
- `SSHCommand` - SSH command to connect

## Cost

**Free Tier Eligible:**
- t2.micro instance: 750 hours/month free (first 12 months)
- Elastic IP: Free when attached to running instance
- Data transfer: 1 GB/month free outbound

**After Free Tier:**
- t2.micro: ~$8-10/month (depending on region)
- Elastic IP: Free when attached
- Data transfer: ~$0.09/GB

**Estimated total**: $0/month (free tier) or ~$8-10/month after

## Security Notes

- Security group allows HTTP (80), HTTPS (443), and SSH (22) from anywhere
- Consider restricting SSH access to your IP address
- Instance uses default VPC (creates new VPC if needed)
- nginx serves files directly (no application server)

## Troubleshooting

### Cannot Connect via SSH

- Verify key pair name is correct
- Check security group allows SSH (port 22)
- Ensure key file has correct permissions: `chmod 400 ~/.ssh/your-key.pem`
- Check instance status in EC2 console

### Website Not Loading

- Check nginx is running: `sudo systemctl status nginx`
- Verify files are in `/usr/share/nginx/html/`
- Check nginx error logs: `sudo tail -f /var/log/nginx/error.log`
- Verify security group allows HTTP (port 80)

### Files Not Updating

- Ensure files are uploaded to correct location
- Check file permissions: `ls -la /usr/share/nginx/html/`
- Restart nginx: `sudo systemctl restart nginx`
- Clear browser cache

## Cleanup

To delete all resources:

```bash
aws cloudformation delete-stack \
  --stack-name copy-tokens-prod \
  --region us-east-1

# Wait for deletion
aws cloudformation wait stack-delete-complete \
  --stack-name copy-tokens-prod \
  --region us-east-1
```

## SSH Access

To SSH into the instance:

```bash
PUBLIC_IP=$(aws cloudformation describe-stacks \
  --stack-name copy-tokens-prod \
  --region us-east-1 \
  --query 'Stacks[0].Outputs[?OutputKey==`PublicIP`].OutputValue' \
  --output text)

ssh -i ~/.ssh/your-key.pem ec2-user@${PUBLIC_IP}
```

Once connected, you can:
- Check nginx status: `sudo systemctl status nginx`
- View nginx logs: `sudo tail -f /var/log/nginx/access.log`
- Edit files: `sudo nano /usr/share/nginx/html/index.html`
- Restart nginx: `sudo systemctl restart nginx`

