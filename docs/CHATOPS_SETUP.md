# Cloud / ChatOps Architecture (claude-code-action + OAuth Token)

Replaces the previous gh-aw version (gh-aw does not support `CLAUDE_CODE_OAUTH_TOKEN`).

## Operation

Comment on **Control Issue #2** (repository owner only; the mobile GitHub App works):
`/status` · `/continue` · `/research <topic>` · `/analyze <topic>` · `/finalize`

Three jobs in `.github/workflows/control.yml`:

| Job | Permissions | Behavior |
|---|---|---|
| `gate` | `{}` | Verify issue #2, commenter = owner, and command allowlist; parse arguments |
| `status` | contents: read, issues: write | Read-only: tools limited to Read/Glob/Grep; reply via comment |
| `work` | contents: write, pull-requests: write, issues: write | Model can only edit files and make local commits; push / draft PR / comment run through **fixed steps** |

## Controls Replacing gh-aw Safe Outputs

- The model cannot push: checkout uses `persist-credentials: false`, and `git push`, `gh`, `curl`, `env`, etc. are blocked by `--disallowedTools`. The guard step pushes only to branch `agent/<cmd>-<run_id>`, never main.
- Before pushing, the guard checks: no changes → no PR; changes to `.github/` or `AGENTS.md` → block; OAuth token or patterns such as `sk-ant-` in diff/commit/summary → block.
- Open only **draft PRs**. No merge step; merge manually.
- Workflow-level controls: default `permissions: {}`, single-run concurrency, timeout, `show_full_output: false`, and actions pinned to commit SHA.
- **Weaker than gh-aw:** no network firewall (runner can access the external network), no threat-detection step. WebFetch/WebSearch remain exposed to prompt-injection risk. Compensating controls are no model push permission, content scanning, and manual PR review. The repo is public; agent branches and PR contents are public too—**review before merging**.

## GitHub UI Configuration Required from the Owner

1. **Secret:** https://github.com/DevonForlan/ai-opportunity-to-revenue/settings/secrets/actions → New repository secret → Name: `CLAUDE_CODE_OAUTH_TOKEN`; Secret: enter the token you retained from `claude setup-token` → Add secret. Verify that `gh secret list -R DevonForlan/ai-opportunity-to-revenue` lists the name.
2. **Allow Actions to Create PRs:** …/settings/actions → Workflow permissions → select "Allow GitHub Actions to create and approve pull requests" → Save. Without it, `work` can push a branch but cannot create the PR; Issue comments will report the failure.
3. **Remove the previous secret (if configured):** `ANTHROPIC_API_KEY` is no longer needed.
4. **Recommended:** …/settings/branches or Rulesets: require PRs for `main`, prohibit force pushes (available free for public repositories).

## First `/status` E2E Test

1. After merging this PR, comment `/status` on Issue #2.
2. Expected: within 1–3 minutes Actions shows "Control Agent (ChatOps)", `gate` → `status` succeeds, and the Issue receives a summary reply.
3. Troubleshooting: inspect that run's `status` job log (token is not printed); common causes are an absent or invalid secret.
4. Complete item 2 above before testing `/continue`.

## Known Limitations

- End-to-end live test not performed (the token is held by the owner); only YAML structure, command parsing, and leak detection functions were verified.
- The OAuth token is associated with a WebComm Team account: usage draws on that subscription. Additional charges and whether the company permits its use in a personal public repository remain UNVERIFIED; confirm organizational policy.
- Exposure of a company Team account token can allow others to use the subscription. If exposure is suspected, revoke it immediately and run `setup-token` again.
