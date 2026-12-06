# Role of the self-hosted on-call runner tasks (stays in youtube-pip with the runners; the scheduler Lambda and its
# schedules come from the template module, stack.tf).
locals {
  lambda_arn_prefix            = "arn:aws:lambda:${var.aws_region}:${data.aws_caller_identity.current.account_id}:function:"
  oncall_schedule_function_arn = "${local.lambda_arn_prefix}${module.stack.oncall_schedule_function_name}"
  dev_ops_function_arn         = "${local.lambda_arn_prefix}${module.stack.dev_ops_function_name}"
}

# Role of the on-call runner tasks (runner-oncall): only scheduled / manual / push runs of main get them (dispatcher
# check). It may get a short-lived GitHub App token for a PR (oncall-schedule Lambda, action app_token) and ask the
# owner to publish an image (dev-ops Lambda, which sends the ✅ button), put the on-call agent's transcript into the
# dev worker's state bucket (oncall/) and read the chat language there (state/settings.json).
resource "aws_iam_role" "oncall_task" {
  name                 = "${local.name_prefix}-oncall-task-role"
  permissions_boundary = module.stack.project_boundary_arn

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "oncall_task" {
  name = "${local.name_prefix}-oncall-task-policy"
  role = aws_iam_role.oncall_task.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "lambda:InvokeFunction"
        Resource = [local.oncall_schedule_function_arn, local.dev_ops_function_arn]
      },
      {
        # The on-call agent's transcript (docs/ONCALL.md, "Agent isolation"): write-only, its own prefix
        Effect   = "Allow"
        Action   = "s3:PutObject"
        Resource = "arn:aws:s3:::${module.stack.state_bucket}/oncall/*"
      },
      {
        # The owner's chat language for the report (scripts/oncall/chat-language.mjs): exactly the settings file
        Effect   = "Allow"
        Action   = "s3:GetObject"
        Resource = "arn:aws:s3:::${module.stack.state_bucket}/state/settings.json"
      }
    ]
  })
}
