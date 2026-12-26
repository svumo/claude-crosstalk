# setup.json

Crosstalk keeps its settings in `setup.json` in the shared folder (`~/.claude-crosstalk`, or `CLAUDE_CROSSTALK_DIR`). Every profile on the computer uses the same file, and other programs may read and write it.

**A missing file means every setting is at its default.** So does a missing key. Crosstalk makes the file the first time a setting is changed.

## The usage guard

```json
{
  "usageStop": 93,
  "usageProfiles": { "work": 80, "personal": 0 },
  "usageLarge": { "stop": 85, "context": 60 }
}
```

| Key | Value | Missing |
|---|---|---|
| `usageStop` | The shared stop point: a whole number, 1 to 100, or `0` for off. Anything else counts as missing | 93 |
| `usageProfiles` | Profile name to that profile's own stop point: 1 to 100, or `0` for off. A profile that isn't in it uses `usageStop`, and so does one whose value isn't a whole number from 0 to 100 | No profile has its own |
| `usageLarge` | `{ "stop", "context" }`: a session whose context is `context` % full stops at `stop` % instead, if that is earlier. `false` turns this rule off. A part that isn't a whole number from 1 to 100 has its default | `{ "stop": 85, "context": 60 }` |
| `usageCompact` | `true` has the model write the handoff summary, which costs a request | `false` |

Profile names are the ones `/crosstalk setup` shows: `default` for `~/.claude`, `work` for `~/.claude-work`, or the name given in `names` or `CLAUDE_CROSSTALK_NAME`.

For each session, the first of these that is set decides:

1. The session's own point (`/crosstalk usage here 80`). It is kept with the session, not in this file.
2. `CLAUDE_CROSSTALK_USAGE_STOP` in the session's environment: 1 to 100, or `off`.
3. The profile's entry in `usageProfiles`.
4. `usageStop`.
5. 93.

Off, from any of 2 to 4, turns the whole guard off for the session: `usageLarge` doesn't apply, and it ignores usage flags written by other sessions.

A session that reaches its profile's point writes a flag, `usage/<profile>.json`, with the percentage used. Another session on the same profile or account stops from it only once that percentage reaches the point that decides for that session, by the list above (or its `usageLarge` point, if that is earlier). A session already held is let go within 15 seconds when its point is raised past the percentage it was held at, or its guard is turned off.

## Other keys

| Key | Value |
|---|---|
| `launch` | Profile name to the command that starts it |
| `names` | Config folder to the name shown for it |
| `folders`, `skip` | Config folders added to, and left out of, `/crosstalk setup` |
| `openIn` | Where `open` puts a new session |
| `editor` | The editor for new terminal tabs |

## Writing it from another program

- Read the file just before you write, change only your keys, and keep every key you don't know. Crosstalk does the same: a save puts its own change into the file as it is at that moment.
- To change one profile, set or remove its entry in `usageProfiles` and leave the others.
- Write a temporary file in the same folder and rename it over `setup.json`, so nobody reads half a file.
- Write UTF-8 JSON. If Crosstalk can't read the file as JSON, it tries again, keeps the guard settings it last read, and refuses to save over it.
- There is no lock. Crosstalk reads the file again after saving, and saves again if its change is gone.
- Running sessions pick a change up within 15 seconds.
