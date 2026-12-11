output "api_url" {
  value = aws_apigatewayv2_api.users_api.api_endpoint
}

output "lambda_function_name" {
  value = aws_lambda_function.users.function_name
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.users.name
}

output "ecr_repository_url" {
  value = aws_ecr_repository.app.repository_url
}