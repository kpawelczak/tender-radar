---
description: Show the user how you understood their request before doing any of it. Retells it in clear words, goes point by point with what is clear, assumed or unclear and what you would do for each, then waits for a yes. Use when the user asks "do you understand?", "did you get that?" or "are we on the same page?" about something they want done. Not for questions about whether you understand a topic or a piece of code.
argument-hint: "[your request], or omit to use your last message"
---

# Same page

Request: $ARGUMENTS

If that's empty, the request is the user's last message that asks for something, together with what it refers to earlier in the conversation.

The user wants to see **how** you understood them, so they can correct you before any work is done. A plain "yes, I understand" is useless to them.

## Before you answer

**Only read.** Don't edit files, commit, post, comment, or start any part of the request, not even a part that is clear or that the user already said yes to. It all waits for their answer.

Look up what the request depends on: the issue, file, feature or earlier message it names. Read enough to say what the words mean in this project, and to answer your own questions where the project already does. Don't plan the whole implementation.

## The answer

Write in the user's language, in plain words. Their text may be rough, dictated or full of typos: work out what they mean, and don't comment on how it's written.

1. **What you want:** one to three sentences with the goal in your own words. Say what it's for, not only what to change.

2. **Point by point:** a table with a row for every separate thing they said, in their order. Don't merge points or drop small ones.

   | # | Your point | How I understand it | What I'll do | |
   |---|---|---|---|---|
   | 1 | a few of their own words | the meaning, with the project's real names | the concrete action: which file, issue or behaviour | clear, assumed or unclear |

   - **clear:** their words or the project settle it.
   - **assumed:** you filled a gap. The row says with what.
   - **unclear:** two readings would lead to different results. It gets a question below.

   If the request describes a flow or a rule, add one short worked example under the table with concrete values: when this happens, it does that. Include a case where nothing should happen. A wrong understanding shows up fastest there.

3. **Questions:** only for unclear points, each with the answer you'd pick and why. Leave the section out if there are none. Don't ask what you can look up.

4. **Won't do:** only if the user could expect something nearby that you'd leave out.

If you think part of the request won't work, or it conflicts with something in the project, say so in that row. Understanding isn't the same as agreeing.

Keep it short enough to check in a minute. For a request with a single simple point, two or three sentences do, without a table.

End with one question: is this right, and should you go ahead?

## After the answer

- **Yes:** do what the table says, with your suggested answers for any question they didn't address.
- **A correction:** show only the rows that changed. Ask again if the correction changes what you'd do in a way they haven't seen; if they also said to go ahead, go ahead.
- A yes covers what's in the table. Anything else that turns up later, and any step that needs its own approval, is still asked about.
