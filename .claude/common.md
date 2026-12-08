# Rules for the issue and PR commands

`ship-issue`, `pr-review` and `merge` read this before their first step.

## Before starting

Read `CLAUDE.md`: the conventions, and the build, lint and test commands. Read `docs/architecture.md`: the layout, the import rules and the reasons for them. If a command disagrees with it about where code belongs, follow the doc and report the mismatch.

If they don't say how to do something, look at how the repo already does it (`git log`, recent PRs, `package.json`). Ask only when that doesn't settle it.

## Safety rules

- **Never change the commands without asking.** That covers everything in `.claude/`, on a branch or in a PR too. Show the exact change, ask, and wait for a yes to that change.
- Never commit a real env file or a secret. This also holds for tests, fixtures and docs.
- Write issues, PRs, commits and docs for any reader of this repo. Leave out personal setup, local paths, private links and other private projects.
- Never stash, discard or overwrite changes you didn't make.
- Other sessions may share the main checkout. Don't switch its branch unless the command says to.

## Base branch

- `<base>` is `master`.

## Git and gh

- Create branches with `--no-track`. With `origin/<base>` as upstream, a push of `HEAD` can update `<base>` on some git versions and settings.
- Push with the branch spelled out, `git push -u origin <branch>:<branch>`, never `HEAD`. Note `git ls-remote origin <base>` before the push and compare after it. If `<base>` moved, check whether your commits are on it; if they are, stop and tell the user.
- Write PR bodies, issue bodies and GraphQL queries to a scratch file outside the repo, and pass them with `--body-file <file>` or `-F query=@<file>`. Never use a heredoc: backticks in it can run as commands. Windows PowerShell also splits quotes inside `--jq` and `-f` arguments, so run those from Bash where you can.
- Commits and PRs end with the attribution lines the session gives, if any.
