# AI development workflow

One owner develops, releases and operates this project from Telegram with Claude Code in the cloud, behind a gate for merges, releases and infrastructure changes. That setup is the **[ai-dev-bot](https://github.com/dmitroderkach/ai-dev-bot)** template; its overview and safety model: [AI_DEV_WORKFLOW.md](https://github.com/dmitroderkach/ai-dev-bot/blob/v1.0.0-rc.11/docs/AI_DEV_WORKFLOW.md) (pinned version: `terraform/stack.tf`).

Specific to youtube-pip: the self-hosted Fargate runners for the YouTube e2e ([SELF_HOSTED_RUNNERS.md](SELF_HOSTED_RUNNERS.md)), the YouTube steps of the on-call ([ONCALL.md](ONCALL.md)) and the userscript release to Greasy Fork ([GREASY_FORK.md](GREASY_FORK.md)).
