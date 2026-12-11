resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.project_name}"
  retention_in_days = 14
}

resource "aws_lambda_function" "users" {
  function_name = var.project_name
  role          = aws_iam_role.lambda_role.arn

  package_type = "Image"
  image_uri    = "${aws_ecr_repository.app.repository_url}:${var.image_tag}"

  timeout     = 30
  memory_size = 512

  architectures = ["x86_64"]

  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.users.name
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.logs,
    aws_iam_role_policy.dynamodb,
    aws_cloudwatch_log_group.lambda
  ]

  tags = {
    Project = var.project_name
  }
}