# The dev worker, its fast lane, the gate, the on-call / Claude Code update schedules and the budget come from the
# ai-dev-bot template (docs: https://github.com/dmitroderkach/ai-dev-bot/tree/v0.1.2/docs). youtube-pip keeps its own
# self-hosted runners (main.tf) and passes their network, image repository and GitHub App in. A new template version
# arrives as a PR changing the ref below (docs/TEMPLATE_UPDATES.md of the template).

module "stack" {
  source = "git::https://github.com/dmitroderkach/ai-dev-bot.git//modules/stack?ref=v0.1.2"

  project_name = var.project_name
  environment  = var.environment
  aws_region   = var.aws_region
  github_owner = var.github_owner
  github_repo  = var.github_repo

  # The worker runs in the runners' network (public subnet, egress-only security group)
  create_network            = false
  worker_subnet_ids         = [aws_subnet.public.id]
  worker_security_group_ids = [aws_security_group.runner.id]

  dev_worker_cpu                    = var.dev_worker_cpu
  dev_worker_memory                 = var.dev_worker_memory
  dev_worker_tts_monthly_budget_usd = var.dev_worker_tts_monthly_budget_usd
  dev_worker_idle_alert_minutes     = var.dev_worker_idle_alert_minutes
  dev_worker_idle_timeout_seconds   = var.dev_worker_idle_timeout_seconds
  dev_worker_state_retention_days   = var.dev_worker_state_retention_days
  dev_worker_state_noncurrent_days  = var.dev_worker_state_noncurrent_days
  dev_worker_git_user_name          = var.dev_worker_git_user_name
  dev_worker_git_user_email         = var.dev_worker_git_user_email
  dev_ops_test_principal_arn        = var.dev_ops_test_principal_arn
  # Project-specific: auth-backed e2e on the self-hosted runner
  dev_worker_extra_environment = [{ name = "SKIP_AUTH_E2E_ON_CI", value = "true" }]

  # Whose GitHub text (PR titles and bodies, workflow runs) the worker and the fast lane take as the project's own: the
  # owner and this project's Apps by their real names (the template's default would trust `youtube-pip-automation[bot]`,
  # which nobody registered, and miss the runner App)
  trusted_github_logins = [
    "dmitroderkach",
    "youtube-pip-dev-worker[bot]",
    "youtube-pip-fargate-runner[bot]",
    "youtube-pip-gate[bot]",
  ]

  # The gate may also build / publish the self-hosted runner image (scripts/build-runner-image.sh of this repository)
  runner_ecr_repository_name = aws_ecr_repository.runner.name
  runner_ecr_repository_arn  = aws_ecr_repository.runner.arn

  # The automation role is played by the runner GitHub App (it dispatches the on-call and opens update PRs)
  automation_github_app_id              = var.github_app_id
  automation_github_app_installation_id = var.github_app_installation_id

  oncall_enabled                   = true
  oncall_workflow                  = "e2e-manual.yml"
  oncall_branch                    = var.oncall_branch
  oncall_schedule                  = var.oncall_schedule
  oncall_schedule_timezone         = var.oncall_schedule_timezone
  oncall_transcript_retention_days = var.oncall_transcript_retention_days
  claude_code_update_enabled       = true
  # Claude Code updates come from the template's releases now: the moved schedule is kept but not fired
  claude_code_update_paused   = true
  claude_code_update_schedule = var.claude_code_update_schedule

  # The on-call keeps running on the self-hosted on-call runner (main.tf), not on GitHub-hosted runners with OIDC
  ci_oidc_enabled = false

  # The worker image and telegram-setup come from the template at the ref above
  template_repository  = "dmitroderkach/ai-dev-bot"
  template_source_file = "terraform/stack.tf"
  # Subscription to template releases: off in this change (its schedule would be the only added resource)
  template_update_enabled = false

  project_monthly_budget_usd             = var.project_monthly_budget_usd
  project_budget_alert_threshold_percent = var.project_budget_alert_threshold_percent

  # The userscript release: github-gate copies the asset to the protected branch Greasy Fork reads
  release_asset_name = "youtube-pip.user.js"
  release_branch     = "release"
}

# The gate reads these two from the root plan (its report): keep them under these names
output "dev_worker_gate_addresses" {
  value = module.stack.dev_worker_gate_addresses
}

output "dev_worker_permissions_boundary" {
  value = module.stack.dev_worker_permissions_boundary
}

# ------------------------------------------------------------------------------------------------ moved into the module

moved {
  from = aws_budgets_budget.project_monthly
  to   = module.stack.aws_budgets_budget.project_monthly[0]
}

moved {
  from = aws_cloudwatch_event_rule.dev_worker_idle_watch
  to   = module.stack.aws_cloudwatch_event_rule.dev_worker_idle_watch
}

moved {
  from = aws_cloudwatch_event_rule.dev_worker_stopped
  to   = module.stack.aws_cloudwatch_event_rule.dev_worker_stopped
}

moved {
  from = aws_cloudwatch_event_target.dev_worker_idle_watch
  to   = module.stack.aws_cloudwatch_event_target.dev_worker_idle_watch
}

moved {
  from = aws_cloudwatch_event_target.dev_worker_stopped
  to   = module.stack.aws_cloudwatch_event_target.dev_worker_stopped
}

moved {
  from = aws_cloudwatch_log_group.dev_ops
  to   = module.stack.aws_cloudwatch_log_group.dev_ops
}

moved {
  from = aws_cloudwatch_log_group.dev_worker
  to   = module.stack.aws_cloudwatch_log_group.dev_worker
}

moved {
  from = aws_cloudwatch_log_group.fast_lane
  to   = module.stack.aws_cloudwatch_log_group.fast_lane
}

moved {
  from = aws_codebuild_project.github_gate
  to   = module.stack.aws_codebuild_project.github_gate
}

moved {
  from = aws_codebuild_project.image_build
  to   = module.stack.aws_codebuild_project.image_build
}

moved {
  from = aws_codebuild_project.image_publish
  to   = module.stack.aws_codebuild_project.image_publish
}

moved {
  from = aws_codebuild_project.telegram_setup
  to   = module.stack.aws_codebuild_project.telegram_setup
}

moved {
  from = aws_codebuild_project.tf_apply
  to   = module.stack.aws_codebuild_project.tf_apply
}

moved {
  from = aws_codebuild_project.tf_plan
  to   = module.stack.aws_codebuild_project.tf_plan
}

moved {
  from = aws_ecr_lifecycle_policy.dev_worker
  to   = module.stack.aws_ecr_lifecycle_policy.dev_worker
}

moved {
  from = aws_ecr_lifecycle_policy.image_candidates
  to   = module.stack.aws_ecr_lifecycle_policy.image_candidates
}

moved {
  from = aws_ecr_repository.dev_worker
  to   = module.stack.aws_ecr_repository.dev_worker
}

moved {
  from = aws_ecr_repository.image_candidates
  to   = module.stack.aws_ecr_repository.image_candidates
}

moved {
  from = aws_ecr_repository_policy.dev_worker_lambda
  to   = module.stack.aws_ecr_repository_policy.dev_worker_lambda
}

moved {
  from = aws_ecs_cluster.dev_worker
  to   = module.stack.aws_ecs_cluster.dev_worker
}

moved {
  from = aws_ecs_task_definition.dev_worker
  to   = module.stack.aws_ecs_task_definition.dev_worker
}

moved {
  from = aws_iam_policy.project_apply
  to   = module.stack.aws_iam_policy.project_apply
}

moved {
  from = aws_iam_policy.project_boundary
  to   = module.stack.aws_iam_policy.project_boundary
}

moved {
  from = aws_iam_policy.project_read
  to   = module.stack.aws_iam_policy.project_read
}

moved {
  from = aws_iam_role.dev_bot
  to   = module.stack.aws_iam_role.dev_bot
}

moved {
  from = aws_iam_role.dev_ops_lambda
  to   = module.stack.aws_iam_role.dev_ops_lambda
}

moved {
  from = aws_iam_role.dev_worker_execution
  to   = module.stack.aws_iam_role.dev_worker_execution
}

moved {
  from = aws_iam_role.dev_worker_task
  to   = module.stack.aws_iam_role.dev_worker_task
}

moved {
  from = aws_iam_role.fast_lane
  to   = module.stack.aws_iam_role.fast_lane
}

moved {
  from = aws_iam_role.github_gate
  to   = module.stack.aws_iam_role.github_gate
}

moved {
  from = aws_iam_role.image_build
  to   = module.stack.aws_iam_role.image_build
}

moved {
  from = aws_iam_role.image_publish
  to   = module.stack.aws_iam_role.image_publish
}

moved {
  from = aws_iam_role.oncall_schedule_lambda
  to   = module.stack.aws_iam_role.oncall_schedule_lambda
}

moved {
  from = aws_iam_role.oncall_scheduler
  to   = module.stack.aws_iam_role.oncall_scheduler
}

moved {
  from = aws_iam_role.telegram_setup
  to   = module.stack.aws_iam_role.telegram_setup
}

moved {
  from = aws_iam_role.tf_apply
  to   = module.stack.aws_iam_role.tf_apply
}

moved {
  from = aws_iam_role.tf_plan
  to   = module.stack.aws_iam_role.tf_plan
}

moved {
  from = aws_iam_role_policy.dev_bot
  to   = module.stack.aws_iam_role_policy.dev_bot
}

moved {
  from = aws_iam_role_policy.dev_ops_lambda
  to   = module.stack.aws_iam_role_policy.dev_ops_lambda
}

moved {
  from = aws_iam_role_policy.dev_worker_execution_secrets
  to   = module.stack.aws_iam_role_policy.dev_worker_execution_secrets
}

moved {
  from = aws_iam_role_policy.dev_worker_task
  to   = module.stack.aws_iam_role_policy.dev_worker_task
}

moved {
  from = aws_iam_role_policy.fast_lane
  to   = module.stack.aws_iam_role_policy.fast_lane
}

moved {
  from = aws_iam_role_policy.github_gate
  to   = module.stack.aws_iam_role_policy.github_gate
}

moved {
  from = aws_iam_role_policy.image_build
  to   = module.stack.aws_iam_role_policy.image_build
}

moved {
  from = aws_iam_role_policy.image_publish
  to   = module.stack.aws_iam_role_policy.image_publish
}

moved {
  from = aws_iam_role_policy.oncall_schedule_lambda
  to   = module.stack.aws_iam_role_policy.oncall_schedule_lambda
}

moved {
  from = aws_iam_role_policy.oncall_scheduler
  to   = module.stack.aws_iam_role_policy.oncall_scheduler
}

moved {
  from = aws_iam_role_policy.telegram_setup
  to   = module.stack.aws_iam_role_policy.telegram_setup
}

moved {
  from = aws_iam_role_policy.tf_apply
  to   = module.stack.aws_iam_role_policy.tf_apply
}

moved {
  from = aws_iam_role_policy.tf_plan
  to   = module.stack.aws_iam_role_policy.tf_plan
}

moved {
  from = aws_iam_role_policy_attachment.dev_bot_basic
  to   = module.stack.aws_iam_role_policy_attachment.dev_bot_basic
}

moved {
  from = aws_iam_role_policy_attachment.dev_ops_lambda_basic
  to   = module.stack.aws_iam_role_policy_attachment.dev_ops_lambda_basic
}

moved {
  from = aws_iam_role_policy_attachment.dev_worker_execution_default
  to   = module.stack.aws_iam_role_policy_attachment.dev_worker_execution_default
}

moved {
  from = aws_iam_role_policy_attachment.dev_worker_task_read
  to   = module.stack.aws_iam_role_policy_attachment.dev_worker_task_read
}

moved {
  from = aws_iam_role_policy_attachment.tf_apply_apply
  to   = module.stack.aws_iam_role_policy_attachment.tf_apply_apply
}

moved {
  from = aws_iam_role_policy_attachment.tf_apply_read
  to   = module.stack.aws_iam_role_policy_attachment.tf_apply_read
}

moved {
  from = aws_iam_role_policy_attachment.tf_plan_read
  to   = module.stack.aws_iam_role_policy_attachment.tf_plan_read
}

moved {
  from = aws_lambda_function.dev_bot
  to   = module.stack.aws_lambda_function.dev_bot
}

moved {
  from = aws_lambda_function.dev_ops
  to   = module.stack.aws_lambda_function.dev_ops
}

moved {
  from = aws_lambda_function.fast_lane
  to   = module.stack.aws_lambda_function.fast_lane
}

moved {
  from = aws_lambda_function.oncall_schedule
  to   = module.stack.aws_lambda_function.oncall_schedule
}

moved {
  from = aws_lambda_function_event_invoke_config.fast_lane
  to   = module.stack.aws_lambda_function_event_invoke_config.fast_lane
}

moved {
  from = aws_lambda_function_url.dev_bot
  to   = module.stack.aws_lambda_function_url.dev_bot
}

moved {
  from = aws_lambda_layer_version.lambda_deps
  to   = module.stack.aws_lambda_layer_version.lambda_deps
}

moved {
  from = aws_lambda_permission.dev_bot_events
  to   = module.stack.aws_lambda_permission.dev_bot_events
}

moved {
  from = aws_lambda_permission.dev_bot_function_invoke_via_url
  to   = module.stack.aws_lambda_permission.dev_bot_function_invoke_via_url
}

moved {
  from = aws_lambda_permission.dev_bot_function_url_invoke
  to   = module.stack.aws_lambda_permission.dev_bot_function_url_invoke
}

moved {
  from = aws_lambda_permission.dev_bot_idle_watch
  to   = module.stack.aws_lambda_permission.dev_bot_idle_watch
}

moved {
  from = aws_s3_bucket.dev_ops
  to   = module.stack.aws_s3_bucket.dev_ops
}

moved {
  from = aws_s3_bucket.dev_worker_state
  to   = module.stack.aws_s3_bucket.dev_worker_state
}

moved {
  from = aws_s3_bucket_lifecycle_configuration.dev_ops
  to   = module.stack.aws_s3_bucket_lifecycle_configuration.dev_ops
}

moved {
  from = aws_s3_bucket_lifecycle_configuration.dev_worker_state
  to   = module.stack.aws_s3_bucket_lifecycle_configuration.dev_worker_state
}

moved {
  from = aws_s3_bucket_public_access_block.dev_ops
  to   = module.stack.aws_s3_bucket_public_access_block.dev_ops
}

moved {
  from = aws_s3_bucket_public_access_block.dev_worker_state
  to   = module.stack.aws_s3_bucket_public_access_block.dev_worker_state
}

moved {
  from = aws_s3_bucket_server_side_encryption_configuration.dev_ops
  to   = module.stack.aws_s3_bucket_server_side_encryption_configuration.dev_ops
}

moved {
  from = aws_s3_bucket_server_side_encryption_configuration.dev_worker_state
  to   = module.stack.aws_s3_bucket_server_side_encryption_configuration.dev_worker_state
}

moved {
  from = aws_s3_bucket_versioning.dev_worker_state
  to   = module.stack.aws_s3_bucket_versioning.dev_worker_state
}

moved {
  from = aws_scheduler_schedule.claude_code_update
  to   = module.stack.aws_scheduler_schedule.claude_code_update[0]
}

moved {
  from = aws_scheduler_schedule.oncall
  to   = module.stack.aws_scheduler_schedule.oncall[0]
}

moved {
  from = aws_sqs_queue.dev_worker_inbox
  to   = module.stack.aws_sqs_queue.dev_worker_inbox
}

moved {
  from = aws_sqs_queue.fast_lane_inbox
  to   = module.stack.aws_sqs_queue.fast_lane_inbox
}
