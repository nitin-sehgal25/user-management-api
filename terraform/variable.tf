variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "user-management-api"
}

variable "image_tag" {
  type        = string
  description = "Immutable ECR image tag"
}