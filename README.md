# tailor-label-eval

Finds resume rewrites that claim more than the resume does **without telling the user**, and shows whether a prompt change makes that worse.

    npm install && npm run build
    node dist/audit.js data/example.json   # check your own rewrites; exits 1 if any stretch has no label
    node dist/compare.js                   # compare prompts, writes out/report.html
    node dist/score.js heldout             # how accurate the check is
    npm test

- `src/rules.ts`: numbers and known tools, no model needed.
- `prompts/judge.md`: a model checks role, duty, credentials and unknown tools. All model calls go through `src/llm.ts` (the Claude CLI here; swap that one function for another provider). Answers are saved in `out/cache`, so the published results re-run without a model.
- `data/dev.json` was used for tuning. `data/heldout.json` was opened once, after the check was frozen (see the tag `check-frozen`).

Limits: 20 fictional resumes written and labelled by AI agents; the tailor prompts are stand-ins, not Rezifi's; a second model run may differ slightly; some labels are a matter of opinion. The comparison reuses the original lines from both sets.
