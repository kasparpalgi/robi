> Run with: Opus 5.5 / high
> Machine: dell (the stuck run's log is here)

# Unstick task 014

## Original Requirement

[NEVER REMOVE]

The runner ran `doc/todo/014-aiGateway-TODO.md` twice and neither run renamed it to -DONE or
-BLOCKED, so it is skipped now and its card waits in TODO.

Find out why: read that run's transcript on dell `/home/ppa/Documents/GitHub/robi/doc/todo/014-aiGateway.log` and the work it
left (`git stash list` — the runner parks a dirty run's work there). Then finish the
task itself: do what is left, append its `## Results` and rename it -DONE.md — or,
when a person must act, say exactly what and rename it -BLOCKED.md. If the cause is in
the runner or the /todo skill rather than the task, say so in this file's Results.

## Results

**Summary** — Task 014 was finished. It never reached main. The run log
(`014-aiGateway.log` on dell) shows attempt 2 applying attempt 1's parked work, re-running the checks, renaming
the file to `014-aiGateway-DONE.md`, committing `e42700c` and pushing it to the branch `run/014-aiGateway`, all
at 21:03:32. The runner's state (`tries` › `kasparpalgi/robi#014-aiGateway`) gives the reason it counted the run
as unfinished: *"its commits did not land on main"*. They could not land: 015 had committed `6383654` to main
at 20:35, which renames `015-aiBuildingAndTalking-TODO.md` to `-BLOCKED.md`, while `e42700c` adds a note to the
`-TODO` copy. Merging it stops on a modify/delete conflict, which needs a person or an agent to fix.

This run merged `e42700c` into main and fixed the conflict: the 015 note now sits at the end of
`015-aiBuildingAndTalking-BLOCKED.md`. It also appended a "Landing (task 023)" section to `014-aiGateway-DONE.md`
and added a note to the 015 file on what its rerun must join: 014's `Plan` part and `planTask`'s `PlanPart`
differ, and the `claude-code` provider needs an adapter to register.

**Cause, in the runner and the /todo skill, not in the task**
1. Two tasks ran at the same time against the same base, and one edited the other's task file. The runner merges
   a finished run branch into main but stops on a conflict and calls the run unfinished, even when the task file
   on the branch is `-DONE.md`. It should tell these apart: when the branch has `-DONE`/`-BLOCKED` and only the
   merge failed, report "done, merge conflict" (or rebase and retry), and don't re-run the task. Re-running cost
   a second 38-minute session that had nothing left to build.
2. The /todo skill says to commit on a `todo/<NNN>-<slug>` branch, but this runner names them `run/<NNN>-<slug>`,
   while the project's CLAUDE.md says "develop in the main branch". Attempt 2 pushed only the branch, which was
   reasonable, but the two instructions disagree. The skill should name `run/…` branches too, or the runner
   should say in the prompt whether it merges the branch itself.
3. A task should not edit another queued task's file (attempt 1 added notes to 015's `-TODO.md`). Such notes
   belong in the task's own Results, where the other task can read them.

**Files changed**
- merged from `e42700c`: the whole 014 gateway (39 files, see `014-aiGateway-DONE.md`)
- modified: `doc/todo/014-aiGateway-DONE.md` (Landing section), `doc/todo/015-aiBuildingAndTalking-BLOCKED.md`
  (notes from 014, moved from the deleted `-TODO` copy, plus the two-shapes note), `package.json` /
  `package-lock.json` (0.14.0)
- deleted: `doc/todo/015-aiBuildingAndTalking-TODO.md` (re-created by the merge, already renamed on main)
- renamed: this file to `-DONE.md`

**Verification** (Node 26.15.1, on the merged tree)
- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 46 files, 736 tests pass.
- e2e, coverage and `eval:ai` were not re-run: this run only merged. 014's Results has those runs. The only
  conflict was in a doc file, and no code from 014 and 015 overlapped.

**Deviations** — The `claude-code` provider is not registered in the gateway. That needs an adapter, a
settings enum value and a parent-panel option, which is 015's rerun (listed in its file). Left alone: the runner's
stash `stash@{0}` ("parked 014-aiGateway-TODO.md") and the worktree `worktrees/robi/014-aiGateway`. Its work
is in `e42700c`, now on main, so the runner can drop both.
