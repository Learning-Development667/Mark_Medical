# Daybook: the app

**Everything Mark and Claude discuss is private. This repository is public, and so is every file in it.** Never put in it, in any file, comment, commit message, branch name, issue or Actions log: Mark's words, anyone's health, family, plans, testers, or the reasons and decisions behind the design.

1. **Before any work, read the private notebook**: `mcp__claude-artifacts__read_file`, slug `9d176572-6872-459f-9dde-83a7a55d2e32`, path `app/CLAUDE.md`. It holds the working rules, which are in force. The history is `app/docs_HISTORY.md`, the roadmap `app/ROADMAP.md`, the brand `app/docs_brand_BRAND.md`. If it cannot be opened, stop and tell Mark.
2. **Write notes only there**, never here. This file gets no new notes.
3. **No comments in the code**, except licence notices. Commit messages are one short line, such as "Version 600".
4. `node tools/private_check.mjs` runs before every commit and push (`.claude/settings.json`) and refuses what breaks this. Never switch it off, loosen it or work round it.
5. Work on `main`. Bump `APP_VERSION` in `scripts.js` and both `?v=` in `index.html` on every app change. Check JavaScript with `node --check` (`scripts.js` as a `.mjs` copy). UK English, no em dashes.
6. No keys, passwords, codes, names of testers or health data, ever.
