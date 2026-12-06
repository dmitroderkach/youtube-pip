# The dev worker, its fast lane, the gate, the on-call / Claude Code update schedules and the budget come from the
# ai-dev-bot template (docs: https://github.com/dmitroderkach/ai-dev-bot/tree/v1.0.0-rc.10/docs). youtube-pip keeps its own
# self-hosted runners (main.tf) and passes their network, image repository and GitHub App in. A new template version
# arrives as a PR changing the ref below (docs/TEMPLATE_UPDATES.md of the template).

module "stack" {
  source = "git::https://github.com/dmitroderkach/ai-dev-bot.git//modules/stack?ref=v1.0.0-rc.10"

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
  # Claude Code is updated in the template; new versions arrive through its releases
  claude_code_update_enabled = false

  # The on-call keeps running on the self-hosted on-call runner (main.tf), not on GitHub-hosted runners with OIDC
  ci_oidc_enabled = false

  # The worker image and telegram-setup come from the template at the ref above
  template_repository  = "dmitroderkach/ai-dev-bot"
  template_source_file = "terraform/stack.tf"
  # Subscription to template releases: the scheduler Lambda opens the PR moving the ref above (automation App token)
  template_update_enabled = true
  # Release candidates too (vX.Y.Z-rc.N, offered only once the template's main contains them): youtube-pip tries them
  # before the template's final release
  template_update_prereleases = true
  # Files whose template pins the update PR moves: the module source and the links to the template's docs
  template_update_files = [
    "terraform/stack.tf",
    "docs/DEV_WORKER.md",
    "docs/AI_DEV_WORKFLOW.md",
    "docs/ONCALL.md",
    "docs/ARCHITECTURE_DECISIONS.md",
  ]

  project_monthly_budget_usd             = var.project_monthly_budget_usd
  project_budget_alert_threshold_percent = var.project_budget_alert_threshold_percent

  # Merge requests mark this project's own sensitive paths too (the userscript build config)
  merge_sensitive_paths = ["vite.config.ts"]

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
