# User Management API

Deploy the Docker image to Amazon ECR and create the Lambda and API resources:

```powershell
cd terraform
terraform init
terraform apply -var="image_tag=v1"
```

Build and push the image separately before running Terraform. For local deployments, AWS CLI and Docker credentials must be configured and the `image_tag` must identify an existing immutable ECR image.

## GitHub Actions CI/CD

The repository includes:

- `.github/workflows/ci.yml`: runs Node.js checks, builds the Docker image, and validates Terraform for pull requests and non-main branches.
- `.github/workflows/deploy.yml`: deploys the application to AWS when `main` is updated or the workflow is run manually.

### AWS and GitHub setup

1. Create an S3 bucket for Terraform state and, optionally, a DynamoDB table for state locking.
2. Create a GitHub Actions OIDC IAM role in AWS whose trust policy allows the GitHub repository and which has permissions for ECR, Lambda, API Gateway, DynamoDB, CloudWatch Logs, IAM, and S3 state access.
3. In GitHub, open **Settings > Secrets and variables > Actions** and add:

   | Name | Value |
   | --- | --- |
   | `AWS_ROLE_ARN` | IAM role ARN assumed by GitHub Actions |
   | `TF_STATE_BUCKET` | S3 bucket name for Terraform state |
   | `TF_STATE_LOCK_TABLE` | DynamoDB lock table name (optional) |

4. Create a GitHub **production** environment before allowing deployments.
5. Push the repository to GitHub and merge changes into `main`.

The deployment workflow tags the image with the GitHub commit SHA, so every deployment uses an immutable and traceable ECR image.