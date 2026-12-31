---
name: write-adr
description: Record a decision about Watchface as an ADR in docs/adrs. Use when choosing between ways that are hard to change later, when a rule in AGENTS.md needs its reason written down, or when an earlier decision is replaced.
---

# Write a decision down

Worth it when someone will later ask "why is it like this?" and the code cannot answer. Not for things that are easy to change.

1. Copy `docs/adrs/0000-template.md` to the next number. The file name is the decision, as in `0007-exports-are-signed-in-the-browser.md`, and so is the title.
2. Keep it to one page. Give the facts that forced a choice, with links, then the decision, what must now stay true, and what else was considered.
3. Be honest about what is not known yet.
4. Add it to the table in `docs/README.md`. Link to it from the code or the rule it explains.

Do not rewrite an accepted decision. Write a new one, and change the old one's status to "replaced by" with a link.
