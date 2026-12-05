output "lambda_function_url" {
  description = "GitHub webhook target URL (workflow_job)."
  value       = aws_lambda_function_url.dispatcher.function_url
}

output "ecs_cluster_name" {
  description = "ECS cluster name for ephemeral runners."
  value       = aws_ecs_cluster.runner.name
}

output "ecs_task_definition" {
  description = "Runner task definition ARN."
  value       = aws_ecs_task_definition.runner.arn
}

output "runner_ecr_repository_url" {
  description = "ECR repository URL for custom runner image builds."
  value       = aws_ecr_repository.runner.repository_url
}

output "runner_nat_eip" {
  description = "Static outbound Elastic IP used by Fargate tasks via NAT EC2 instance."
  value       = aws_eip.nat.public_ip
}

output "dev_bot_webhook_url" {
  description = "Telegram webhook URL of the dev worker bot (setup-telegram.mjs of the ai-dev-bot template)."
  value       = module.stack.dev_bot_webhook_url
}

output "dev_worker_ecr_repository_url" {
  description = "ECR repository of the dev worker image (built by the gate from the ai-dev-bot template)."
  value       = module.stack.dev_worker_ecr_repository_url
}

output "fast_lane_function_name" {
  description = "Fast lane Lambda of the dev chat (ai-dev-bot template, docs/DEV_WORKER.md)."
  value       = module.stack.fast_lane_function_name
}

output "fast_lane_queue_url" {
  description = "FIFO queue of the owner's messages for the fast lane (dev-bot sends, the fast lane reads)."
  value       = module.stack.fast_lane_queue_url
}
