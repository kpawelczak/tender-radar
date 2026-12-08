# Scoring quality

How well Claude scores tenders for the example office, and why the job uses the model it does.

## The labelled notices

30 real notices from TED, published in autumn 2026: 10 good fits, 10 possible fits and 10 that are not a fit. They were picked, not drawn at random, because only about 1 in 50 notices is a good fit.

Many of them are hard on purpose: supervision, construction and mowing on water projects in the right provinces, bridges over rivers, a renovation under an engineering category, and design jobs whose title sounds like construction.

- The labels, with a reason and quotes from the notice: [labels.ts](../../libs/api/scoring/src/lib/measuring/labels.ts)
- The texts that Claude reads: [notices.json](../../libs/api/scoring/src/lib/measuring/notices.json)

## What the numbers mean

A score is right when it falls in the group of the label: good from 80, possible from 40, not a fit below that.

- **Precision** is how many of the notices that Claude put in a group belong there.
- **Recall** is how many of the notices that belong in a group Claude found.

Both are given for "good" (80 and up) and for "worth reading" (40 and up).

## What they don't mean

- **The labels are not an expert's.** Claude Opus 5.5 made them from the [office profile](../../libs/api/scoring/src/lib/office-profile.json), before any model scored these notices. They show whether the scoring follows the profile, not what a real office would choose.
- **A model made them, and models are measured against them.** Mistakes that Claude models share don't show up here. The quotes are there so that anyone can check a label.
- **Precision looks better here than in the daily list.** A third of this set is a good fit, and far fewer notices are in real life, so more of the daily high scores are mistakes.
- **The set is small.** One notice is 10% of its group, and the same model can score a notice a little differently the next time.

## Choosing the model

Haiku 5.5 and Sonnet 5.5 are compared. Opus 5.5 isn't, because it costs twice as much as Sonnet.

The rule was set before the first run: **the cheapest model that scores no good fit below 40, and gets at most two more notices wrong than the best model.**

A good fit below 40 is the worst mistake, because nobody reads that far down the list. A difference of one or two notices can be chance, so it's no reason to pay more.

### Results of 8 December 2026

| | [Haiku 5.5](2026-12-08-claude-haiku-5-5-v1.md) | [Sonnet 5.5](2026-12-08-claude-sonnet-5-5-v1.md) |
|---|---|---|
| Right | 27 of 30 | 29 of 30 |
| Good fits scored below 40 | 0 | 0 |
| Good: precision, recall | 100%, 100% | 100%, 100% |
| Worth reading: precision, recall | 87%, 100% | 100%, 95% |
| Cost per 1,000 tenders | $0.80 | $11.80 |

**The job uses Haiku 5.5.** It scores no good fit below 40, and gets two more notices wrong than Sonnet, which is the most that the rule allows. Sonnet costs about 15 times as much.

Both models put all 10 good fits at 80 or higher, and nothing else. They differ further down:

- **Haiku lets too much through.** It scored three poor fits from 45 to 74: road bridges over rivers, the renovation of a building, and the construction of a sewage treatment plant. Twice, its reason says that the office does such work, and the profile says otherwise. In the daily list, this means some extra notices to read among the possible fits.
- **Sonnet is stricter.** It scored one possible fit at 30, the design of small retention works outside the office's provinces.

## Measuring again

Measure when the prompt, the profile or the model changes. It costs money, and it never runs in CI.

1. Set `SCORING_MODEL` in `.env` to the model to measure.
2. Run `npm run measure-scoring`. It saves a report in this folder, named after the date, the model and the version.

When a score is wrong, fix the prompt or the profile with a general rule, never with an example from this set. Otherwise the numbers get better and the scoring doesn't. Raise the version with every such change, and keep the old reports.
