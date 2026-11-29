# w5a-sre-a — Equifax SRE chapters, part A (domain `sre-a`)
Own the `sre-a` trio (see BRIEF content table). Sections (in this order), bullets = numbers from `docs/resume-source.md` Equifax SRE list:
- `sre-govcloud` "GovCloud, from zero": bullets 2, 9, 13, 12
- `sre-mesh` "Upgrades nobody noticed": bullets 5, 14, 11
- `sre-barnacle` "Barnacle": bullets 18, 3, 19
Headlines are drafts in a calm first-person-ish voice (Instrument Serif italic, short, ≤ 5 words). Eyebrow: `Equifax Workforce Solutions · SRE · 2026–now`. Subtitle: one sentence framing the chapter. Each bullet → one BulletCard with a crisp stat where the bullet has a number (137 resources, 11 namespaces, 90 nodes, 347 HPAs, 3h→15m, ~40 h/quarter, 9 repos) and 1–2 sentences of plain-language explanation of what was done and why it mattered. Button: next chapter (`#sre-mesh`, …; last → `#sre-agents`).
Illustrations: one per card, original line art (e.g. VPC box with private endpoints and node hexagons; sync-wave staircase; key without a timer for Pod Identity; mesh with nodes flipping; stopwatch 3h→15m; drift lines diverging from a baseline; jq stream as file pipe). Must work at 120×80 in `currentColor`, one optional `.flare` accent.
Diagrams (particles, right half): govcloud = cluster inside a walled VPC with namespaces; mesh = service-mesh graph with sidecars; barnacle = three version timelines (prod / registry / upstream) drifting apart.
