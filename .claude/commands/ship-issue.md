---
description: Take a GitHub issue end to end. Implements it on a branch, opens a PR, reviews the PR's structure, applies the findings, then settles what was left untested.
argument-hint: "<issue number>"
disable-model-invocation: true
---

# Ship an issue

Issue: `#$ARGUMENTS`

First read `.claude/common.md` and follow it, then `CLAUDE.md`.

Run the five stages in order without stopping between them. Stop and ask only when the issue is genuinely ambiguous, when a stage fails in a way you can't fix, or when `common.md` says to ask.

## Stage 1: Work on the issue

### Preflight
- No issue number given → stop and ask for one.
- `gh issue view <n> --comments --json number,title,body,labels,state,comments`. If it's closed, or an open PR already references it (`gh pr list --search "<n> in:body" --state open`), stop and say so.
- `git worktree list` and `git branch -a --list "*/<n>-*"`. If a branch or worktree for this issue already exists, another session may be on it: stop and say where.

### Branch
- Name it `<type>/<n>-<slug>`: `feat`, `fix` or `chore` from the issue's labels and content, and 2–5 kebab-case words from the title.
- `git fetch origin`, then, by default, branch in the current checkout: `git checkout --no-track -b <branch> origin/<base>`. The tree must be clean first (`git status --porcelain`); if it isn't, stop and say what's dirty.
- If another session is using this checkout, work in a worktree instead: `git worktree add --no-track -b <branch> .claude/worktrees/<n>-<slug> origin/<base>`. Then use absolute paths for edits and `git -C <worktree>` for git until the end.

### Implement
- Read the issue and its comments fully. The acceptance criteria are what "done" means. If they leave a real design choice open, ask once before writing code.
- Follow `CLAUDE.md`. Before styling a component, read `.claude/commands/style-guide.md` and follow it, including adding the classes that are missing. Before writing or changing a test, read `docs/unit-tests.md` or `docs/playwright-tests.md` and follow it. Read the files around the change before writing it.
- Keep the change scoped to the issue. Anything adjacent worth fixing goes in the PR body as a follow-up, not into the diff.
- Update the docs that describe what you rename, move or remove. If the change alters the layout or an import rule, update `docs/architecture.md` with the reason in the same PR.
- Don't write new unit tests unless the issue asks for them. Write new Playwright tests only when the issue is about nothing else. Existing tests still have to pass: update the ones the change legitimately breaks. Stage 5 settles the rest.

### Verify
- `npx nx affected -t lint test build --base=origin/<base>`. `build` also type-checks the code and templates it compiles.
- `npm run format:check`, and `npx nx affected -t e2e --base=origin/<base>`. CI runs both. If Playwright's browser isn't installed, ask before downloading it, or say in the PR body that only CI ran these tests.
- If the change is visible in the web app, look at it there: at desktop and phone width, in the dark and the light theme, with the keyboard only, in Polish and in English (`npm start -- --configuration=english`), next to the images in `docs/mockups/`.
- If you change dependencies, check that a clean `npm ci` works in a scratch copy. An old `node_modules` can hide a missing package.
- Fix failures before moving on. Don't open a PR on a red build. If something was already failing on `<base>`, show that it was, and say so in the PR body.
- If there is nothing to run yet, say so in the PR body rather than claiming it was verified.

### Commit
Make one commit per logical step. Write the subject in the imperative with the issue as a suffix, e.g. `Add the tender list (#4)`.

## Stage 2: Open the PR

- Push the branch as `common.md` says.
- Write the body to a scratch file:
  ```
  Closes #<n>

  ## What
  <1–3 bullets: the change>

  ## Why
  <the problem from the issue, one or two sentences>

  ## Verification
  <each check run and its result>

  ## Done when
  <each "Done when" item of the issue, as it is there:>
  - [x] <item>: <how it was checked, and what it showed>
  - [ ] <item>: not verified, <why, such as "needs the deployment">

  ## Rollout
  <what has to be done by hand after the merge: migrations, env keys, a redeploy, a change in another repo. Or "Nothing manual.">

  ## Follow-ups
  <out-of-scope things noticed, or "None">
  ```
- `gh pr create --base <base> --head <branch> --title "<issue title, imperative>" --body-file <path>`.
- In the desktop app, check that the session shows the PR (`get_status`), and bind it with `bind_pr` if it doesn't.

## Stage 3: Review it

Read `.claude/commands/pr-review.md` and follow it, with the PR number as its `$ARGUMENTS`. It commits its fixes locally without pushing.

## Stage 4: Update the PR

You wrote this code, so act on the review rather than just relaying it:
- **Hits:** apply each suggested move, one commit per check.
- **Smells:** decide each one. Make the change, or keep the code and say why in the PR body.
- Run the Stage 1 checks again, then push.
- Rebuild the PR body from its current text (`gh pr edit <n> --body-file <path>`) and add a `## Structure review` section: the verdict, what was fixed with commit hashes, and each smell's decision. Update `## Rollout` if the fixes changed it.
- In the desktop app, turn on Auto-fix for the PR (`set_monitor` with `auto_fix`). Running this command is the user's go-ahead for that. If it can't be turned on, say so in the report. When it wakes the session:
  - **A failed check or a conflict:** fix the cause, run the Stage 1 checks and push. Never skip or weaken a check to make it pass.
  - **A review comment:** make the change if it's clear and within the issue, then push. Otherwise ask the user. Don't reply on GitHub or resolve threads unless the user asks.

## Stage 5: Settle the tests

Do this last, once the code is final.

- List the PR's files (`git diff --name-only origin/<base>...HEAD`) and keep the ones with logic a test would pin. Drop tests, styles, config, docs and plain type declarations, and any file whose changed behaviour a test already covers.
- **Nothing left:** file nothing and say so in the report.
- **Otherwise:** file one issue, titled `<Area>: unit tests for <what #<n> shipped>`, with the `test` label if the repo has it:
  ```
  Follow-up to #<n> (PR #<pr>), which shipped without unit tests.

  ## Files
  - [ ] `<path>`: <the functions added or changed, and the cases worth covering: boundaries, missing input, error paths>
  ```
- **The change is visible in the web app:** also file one issue for its Playwright tests and accessibility checks, titled `<Area>: Playwright tests for what #<n> shipped`, with the flows to cover.

## Report

End with:
- the PR link, and the worktree path if there is one;
- the commits on the branch (`git log --oneline origin/<base>..HEAD`);
- the results of the checks;
- the rollout notes;
- the "Done when" items that are not verified, and why;
- the test issue's link, or why there is none;
- anything left open: undecided smells, follow-ups, failures you couldn't fix.

Don't merge, don't enable auto-merge, don't poll CI, and don't remove the worktree.
