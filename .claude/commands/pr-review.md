---
description: Review a PR's structure, meaning where code lives, what it reuses, layering, config in code, docs and contracts kept in step, signals, feature file roles, `tr-*` styling and tests. Then fix comments that restate the code and literal codes that should be enums, one commit each. Doesn't look for bugs.
argument-hint: "[PR number], or omit to review the current branch"
disable-model-invocation: true
---

# PR structure review

Target: `$ARGUMENTS`

First read `.claude/common.md` and follow it, then `CLAUDE.md`.

Review **where code lives and which contracts it keeps**, not whether it works. Then fix two things in place: comments that restate the code, and literals that should be enums. Bugs are `/code-review`'s job.

## Step 1: Get the change set

- PR number given → `gh pr view <n> --json title,body,baseRefName,headRefName,files` and `gh pr diff <n>`.
- Nothing given → diff the current branch against the base: `git diff origin/<base>...HEAD` after `git fetch origin`. If the current branch is the base, there's nothing to review: stop and ask for a target.

List every added or moved file, every new function, type, constant or setting that other code can use, and every changed import. Those are what the checks judge. Untouched code is out of scope unless the PR duplicates or extends it.

## Step 2: Learn the current homes

Find out what exists before judging where something belongs:
- the layout in `docs/architecture.md`, and the conventions in `CLAUDE.md`;
- the aliases in `tsconfig.base.json`, and what each shared library exports from its `index.ts`;
- how two or three neighbours of the changed files are laid out.

## Step 3: Run the checks

For each check, report every hit with `file:line`, what's wrong, and where it should go. Say "pass" for a check with no hits, and "n/a" for one the PR can't touch.

### S1: Code sits with its users
- New code in one feature that another feature also uses, or that knows nothing about its feature, belongs in the shared place.
- New shared code with a single user belongs with that user. Count the callers of each new shared function, type and field: `git grep -n "<name>"` at the PR head.
- The same shape or logic declared twice becomes one.
- A type or enum that both the web app and the backend use lives in `libs/common/interface`. An API response and the model the web app reads it into are one type, not two.
- Date and deadline arithmetic lives in `libs/common/utils`, not in a component or a service.
- An `<svg>` in a template is an icon component in `libs/web/components`, even with a single user. What changes its look, such as the theme, is an input. Detect: `git grep -n '<svg' -- 'apps/web/**' 'libs/web/**' ':!libs/web/components'`

### S2: Reuse what exists
Flag new code that does what an existing helper, constant, list, component or mode already does. Grep for the name and for the core expression before reporting. If there's an equivalent, the fix is "use it", not "move it". A new helper that repeats its neighbour in the same shared file counts too.

### S3: Layering and imports
- `libs/common/**` imports nothing from `libs/web/**` or `libs/api/**`, and no Angular, RxJS, AWS or other platform package.
- `libs/web/**` doesn't import `libs/api/**`, and the other way round. Only the backend imports the Claude and AWS SDKs.
- `libs/web/core` and `libs/web/components` don't import a feature, and one feature doesn't import another.
- `apps/` stay thin: logic, services and types added there belong in `libs/`.
- Imports between libraries use the `tsconfig.base.json` alias, never a relative path out of the library or a deep path into another one's `src/lib`. New public files are exported from the library's `index.ts`.
- A new file that nothing imports is either dead or not wired up. Say which.

### S4: Config and secrets stay out of code
Flag these in the added lines, tests included:
- a key, token or password;
- a host, IP, port, URL or machine path that belongs in config;
- an environment read with a real value as its fallback.

The fix is to read the setting and fail with its name when it's missing. A default that is product behaviour, such as a page size or a timeout, is fine as a named constant. A new setting is also listed in `.env.example`, with its value unless it's a secret. Never open a real env file to check, and never repeat a secret's value in the report.

### S5: Docs and contracts in step
- When the PR renames, moves or removes something the docs name, the docs change in the same PR.
- When it changes something other code depends on from outside (a route, a payload, a file format, a command's options), the document that describes it changes too. Name the other side that has to follow, and say whether the PR mentions it.
- When it replaces a concept, names built on the old one go with it.

### S6: Shapes without a name (smell)
Flag a public function the PR adds or changes that returns an unnamed object shape, or three or more values through out-parameters, and any group of three or more parameters that travels through several functions.

This is a **smell, not a move**: don't edit anything. Ask it as a question, with a suggested name and home. Skip private helpers, unless the same shape appears twice, and `Pick`, `Omit` or `Partial` of a named type.

### S7: Templates read signals
Only when the PR touches Angular code. Flag in the added lines:
- `| async`. Turn the observable into a signal with `toSignal` (`{ initialValue }`, or `{ requireSync: true }` for a source that emits at once), derive the rest with `computed`, and call the signal in the template.
- `@Input()`, `@Output()`, `@ViewChild()` and the other decorator queries. Use `input()`, `output()`, `model()` and `viewChild()`.
- a `BehaviorSubject` that holds state, or a `subscribe` that copies a value into a field. State is a `signal`, exposed with `asReadonly()`.
- an `effect` that sets another signal. That value is a `computed` or a `linkedSignal`.
- `NgModule`, `*ngIf`, `*ngFor` and `[ngSwitch]`. Components are standalone, and templates use `@if`, `@for` and `@switch`.

Detect: `git diff origin/<base>...HEAD -- '*.ts' '*.html' | grep -nE '^\+.*(\|\s*async\b|@(Input|Output|ViewChild|ViewChildren|ContentChild|ContentChildren)\(|BehaviorSubject|\.subscribe\(|@NgModule|\*ng(If|For)|\[ngSwitch\])'`

### S8: Feature files keep their roles
Only when the PR touches `libs/web/**`. `CLAUDE.md` says what each file in a feature does. Flag:
- `HttpClient` outside an `.infra.ts` file, or a base URL that doesn't come from the app config;
- `localStorage` outside a `.repository.ts` file;
- filtering, sorting, labels or formatting in a component or a template that belongs in a pure function in the `.vm.ts` file;
- a presentational component that injects an infra service or a repository instead of taking inputs;
- filter or sort state kept anywhere but the URL.

### S9: Styles use the `tr-*` classes
Only when the PR touches templates or styles. Read `.claude/commands/style-guide.md` and the SCSS files in `libs/styles` first. Flag:
- a CSS declaration or inline style that an existing `tr-*` class covers;
- a declaration in component CSS that has no class yet but fits the library. The fix is to add the class, as the guide's Step 3 says;
- an icon's styles in component CSS, such as its size, stroke or focus outline. They belong in a shared class in `libs/styles`, like `tr-icon`, even with a single user and even for `:focus-visible`;
- more than 20 lines of inline `styles` in a component. They belong in `<name>.component.scss`, loaded with `styleUrl`. Detect: count the lines inside each ``styles: ` `` block the PR adds or changes;
- a value off the scale where a step is close (`0.6rem` → `tr-p-2`);
- a raw color outside `libs/styles/theme`, or a color added to one theme and not the other;
- a class the PR adds to `libs/styles` that repeats an existing one, isn't used, or is made for one component;
- a `tr-*` class in a template that `libs/styles` doesn't define. It does nothing, and no tool reports it. Elements such as `<tr-score-bar>` are components, not classes.

Don't flag what the guide leaves to component CSS. Only report here: the review doesn't add classes itself.

### S10: Tests follow the guides
Only when the PR touches `*.spec.ts` or `apps/web-e2e/**`. Read `docs/unit-tests.md` or `docs/playwright-tests.md` first. Flag in the added lines:
- a name that starts with "should", names a method, or doesn't read as a sentence with its `describe`;
- more than two levels of `describe`;
- a test whose result depends on values set in `beforeEach`;
- a call to a component's method where a user would click or type;
- an element found by a CSS class, an id or its position instead of `data-testid`;
- a test that depends on today's date;
- in Playwright: a locator in a test that belongs in a page or component class, an assertion inside such a class, a fixed wait, `networkidle`, or a value read first and compared afterwards;
- a new Playwright test in a PR that also changes the web app. It belongs in its own issue and PR. Updating an existing test that the change breaks is fine.

Detect: ``git diff origin/<base>...HEAD -- '*.spec.ts' 'apps/web-e2e' | grep -nE "^\+.*((it|test)\(['\"\`]should|waitForTimeout|networkidle|expect\(await |new Date\(\)|Date\.now\(\))"``

Detect a new Playwright test next to a change of the app: `git diff --name-only origin/<base>...HEAD -- apps/web/src libs/web libs/styles` lists files, and `git diff origin/<base>...HEAD -- apps/web-e2e | grep -nE "^\+\s*test\("` finds new tests.

<!--
Adding a check: append a `### S<n>: <name>` section above this comment.
Say what to flag, where it belongs instead, and how to detect it.
-->

## Step 4: Fixes

Unlike the checks, this step edits and commits.

Before editing:
- Find where the head branch is checked out (`git worktree list`), and work there if its tree is clean. If it's checked out nowhere, run `git fetch origin <head>`, then `git worktree add --track -b <head> .claude/worktrees/pr-<n> origin/<head>`. If a local branch of that name already exists, use `git worktree add .claude/worktrees/pr-<n> <head>`, and go on only if it matches `origin/<head>`.
- If the tree isn't clean, or the PR comes from a fork, don't edit. List what each fix would change in the report instead.
- Make one commit per fix, and skip a fix with nothing to change. Don't push unless the user asks.

### F1: Strip useless comments

Only touch comments the PR **adds**. A comment is useless when the name, the signature and the next few lines already say it: it restates a name or a type, paraphrases a short body, or narrates a step (`// loop over the rows`). Delete it.

Keep a comment that gives:
- a **why** the code can't show: a workaround, a trap, a deliberate choice that looks wrong;
- a contract the types can't express: units, ordering, what null or 0 means, whether a bound is inclusive;
- the intent of non-trivial math or an algorithm.

A why that names one user of shared code doesn't count. An API, a library or a file format owns its contract, and any caller may rely on it, so a comment that justifies it by one caller or client ties the contract to that one. Reword it to the code's own contract, or delete it when nothing is left. A workaround for one client's bug is still a why: keep it. Docs that describe an integration are out of scope.

Never touch directives (linter, compiler, formatter), TODO notes, licence headers, commented-out code, comments in config files, or comments a tool reads, such as generated docs or labels shown in a UI. When a block mixes useless and useful sentences, trim it to the useful ones.

Afterwards, confirm with `git diff -U0` that only comment text changed. Commit message: `Remove comments that restate the code`.

### F2: Enums, not literal codes

A fixed set of named codes that the PR adds or uses as raw strings or numbers becomes an enum. Use a string enum whose values are the old literals, with UPPER_SNAKE members: `GOOD = 'good'`.

- Keep every value that leaves the program (JSON, a database, a file, a message) exactly as it was.
- Replace every use of the set in every file, not only in the PR's lines. A half-converted set is worse than none.
- Leave alone literals typed by a third-party API, strings that are data rather than codes, one-off values, and test fixtures.

Afterwards, run `npx nx affected -t lint test build --base=origin/<base>`. Expected outputs must pass unchanged; never regenerate them for this fix. Commit message: `Use enums for <Name, Name…>`.

## Step 5: Report

Print it in the chat, grouped by check, then the fixes:

```
S1 Code sits with its users: 1 hit
  <file>:<line>  `<name>` is used only by <feature> → <where it belongs>
S2 Reuse: pass
...
S6 Shapes without a name: 1 smell
  <file>:<line>  `<name>` returns <shape> inline. Should it be a named type (`<Name>` in <file>)?
S7 Signals: pass
S8 Feature files: pass
S9 Styling: pass
S10 Tests: pass
F1 Comments: 5 removed, 1 trimmed (commit 1a2b3c4, not pushed)
F2 Enums: 1 set converted, 6 literals replaced (commit 5d6e7f8, not pushed; <checks run and result>)
```

End with a one-line verdict: **clean**, or **N moves suggested, M smells to question**, plus what each fix changed.

Outside Step 4, don't edit files. Don't post to GitHub unless the user asks; then use `gh pr review <n> --comment --body-file <path>`.
