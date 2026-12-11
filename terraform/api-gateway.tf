resource "aws_apigatewayv2_api" "users_api" {
  name          = "${var.project_name}-http-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]

    allow_methods = [
      "GET",
      "POST",
      "PUT",
      "DELETE",
      "OPTIONS"
    ]

    allow_headers = [
      "content-type",
      "authorization"
    ]
  }

  tags = {
    Project = var.project_name
  }
}

resource "aws_apigatewayv2_integration" "lambda" {
  api_id = aws_apigatewayv2_api.users_api.id

  integration_type   = "AWS_PROXY"
  integration_method = "POST"
  integration_uri    = aws_lambda_function.users.invoke_arn

  payload_format_version = "2.0"
}

locals {
  routes = {
    create_user = "POST /users"
    list_users  = "GET /users"
    get_user    = "GET /users/{id}"
    update_user = "PUT /users/{id}"
    delete_user = "DELETE /users/{id}"
  }
}

resource "aws_apigatewayv2_route" "users" {
  for_each = local.routes

  api_id    = aws_apigatewayv2_api.users_api.id
  route_key = each.value

  target = "integrations/${aws_apigatewayv2_integration.lambda.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.users_api.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.users.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.users_api.execution_arn}/*/*"
}