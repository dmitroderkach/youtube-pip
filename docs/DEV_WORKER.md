# Dev worker in Telegram

The dev bot of this project (the worker on ECS, the fast lane, the gate for merges, releases and infrastructure, the on-call frame and the Claude Code updates) comes from the **[ai-dev-bot](https://github.com/dmitroderkach/ai-dev-bot)** template, pinned in `terraform/stack.tf` (`module "stack"`, `?ref=v1.0.0-rc.7`). Its documentation lives there:

- [DEV_WORKER.md](https://github.com/dmitroderkach/ai-dev-bot/blob/v1.0.0-rc.15/docs/DEV_WORKER.md): the worker, the fast lane, commands, state, voice, scheduled tasks, isolation, the gate.
- [SETUP.md](https://github.com/dmitroderkach/ai-dev-bot/blob/v1.0.0-rc.15/docs/SETUP.md): accounts, GitHub Apps, secrets, the first apply.
- [TEMPLATE_UPDATES.md](https://github.com/dmitroderkach/ai-dev-bot/blob/v1.0.0-rc.15/docs/TEMPLATE_UPDATES.md): how a new template release reaches this repository.

What is specific to youtube-pip:

- The worker runs in the network of the self-hosted runners (`terraform/main.tf`: public subnet, egress-only security group), passed to the module.
- The scheduler's GitHub App is the runner App (`automation_github_app_*`); the daily on-call dispatches `e2e-manual.yml` and runs on the self-hosted on-call runner ([ONCALL.md](ONCALL.md)).
- A release copies `youtube-pip.user.js` to the protected branch `release` (`release_asset_name`, [GREASY_FORK.md](GREASY_FORK.md)).
- The worker's container gets `SKIP_AUTH_E2E_ON_CI=true` (`dev_worker_extra_environment`).
