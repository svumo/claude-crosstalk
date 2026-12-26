// The words in the README's terminal pictures. scripts/readme-pictures.mjs draws them, and
// tests/readme-pictures.test.ts runs the plugin on the same made-up profiles and fails when it
// says anything else, so a picture can't drift from what Crosstalk really prints.
//
// Each line is [kind, text]: "you" is typed by the person, "in" is a message that arrived,
// "out" is what Crosstalk answered, "ask" is a question with its choices, and "cut" marks where
// the rest of an answer (its short help) is left out.

export const REVIEW = "Two things before you merge: the redirect in login.ts drops the query string, and nothing tests an expired session. The rest looks good.";

export const SCENES = {
  "send-and-reply": {
    title: "work · C:\\code\\my-app",
    alt: "A Claude Code session on the work profile. /crosstalk lists two other sessions, Review the PR on personal and Write the docs on glm. /crosstalk to personal sends the first one a message, and its reply arrives in the transcript under Crosstalk, with the sender's name and the time.",
    lines: [
      ["you", "/crosstalk"],
      ["out", "You are work/my-app-7f3e. Others running: Review the PR (personal/review-the-pr-1a2b), Write the docs (glm/write-the-docs-730f). Wake-ups since you last typed: 0 of 25."],
      ["cut", ""],
      ["you", "/crosstalk to personal Please review my changes on this branch before I merge."],
      ["out", "Sent to Review the PR (personal/review-the-pr-1a2b)."],
      ["in", "Crosstalk ← Review the PR (personal/review-the-pr-1a2b) · 14:32\n" + REVIEW],
    ],
  },
  setup: {
    title: "work · C:\\code\\my-app",
    alt: "/crosstalk setup lists four profiles, work, default, personal and glm, says which need Crosstalk and what /crosstalk setup yes would do, and that nothing has changed yet.",
    lines: [
      ["you", "/crosstalk setup"],
      ["out", "Crosstalk found 4 Claude Code profiles:\n\n  work: ~/.claude-work\n    found in this session and your home folder, Crosstalk installed, start with claude-work (new)\n  default: ~/.claude\n    found in your home folder, Crosstalk installed, start with claude\n  personal: ~/.claude-personal\n    found in your home folder, needs Crosstalk, start with claude-personal (new)\n  glm: ~/.claude-glm\n    found in your home folder, uses api.z.ai, needs Crosstalk, start with claude-glm (new)\n\n/crosstalk setup yes will:\n  - install Crosstalk on personal, glm\n  - add claude-work, claude-personal, claude-glm to ~/Documents/PowerShell/Microsoft.PowerShell_profile.ps1, with a backup beside it\nNothing has changed yet."],
      ["cut", ""],
    ],
  },
  "usage-guard": {
    title: "work · C:\\code\\my-app",
    alt: "The usage guard: /crosstalk usage lists the profiles work, personal and glm, each stopping at 93%, and shows this session at 72% of its 5-hour limit and one on personal at 31%. At 93% the session stops, writes a handoff file, and asks whether to move to personal, with the choices personal (31%) and Not now.",
    lines: [
      ["you", "/crosstalk usage"],
      ["out", "Usage guard, by profile:\n  work: stops at 93% (shared)\n  personal: stops at 93% (shared)\n  glm: stops at 93% (shared)\nShared setting: stops at 93%.\nLarge sessions: stop at 85% once their context is 60% full, where the guard is on.\nThis session stops at 93%, the shared point.\nThis session: at 72% of its 5-hour limit, stops at 93%.\n  Review the PR (personal/review-the-pr-1a2b): 31% of its 5-hour limit"],
      ["in", "Crosstalk: work is at 93% of its 5-hour limit. This session is stopped and cut down from its transcript. Handoff: C:/Users/you/.claude-crosstalk/handoffs/2026-01-05-1432-work-my-app-7f3e.md"],
      ["ask", "work is at 93% of its 5-hour limit. Move this session to personal (or type glm)?\npersonal (31%)\nNot now"],
    ],
  },
};
