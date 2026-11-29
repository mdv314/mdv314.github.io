# w5b-sre-b — Equifax SRE chapters, part B (domain `sre-b`)
Own the `sre-b` trio. Sections, bullets from Equifax SRE list in `docs/resume-source.md`:
- `sre-agents` "Tools for the agents": bullets 1, 7, 16, 6
- `sre-observability` "Watching, and saving": bullets 10, 17, 15
- `sre-platform` "Paved roads": bullets 8, 4
Eyebrow `Equifax Workforce Solutions · SRE · 2026–now`. Headline ≤ 5 words; subtitle one sentence. Each bullet → BulletCard with stat where numeric (< 3 s, $5K–$15K/mo, 48 rules, 12×/day, −4,900 lines, 12 clusters) and 1–2 plain sentences. Buttons chain to the next (`sre-platform` → `#sre-intern`).
Illustrations: original line art per card (PR diff → checklist; Jira ADF tree → acceptance-criteria list; MCP plug between agent and Jenkins with approval gate; capture log with timestamps; latency chart with threshold; firewall rule grid with 5 hot rows; certificate with cycle arrows; RBAC fences between namespaces; 12 configs collapsing into a template).
Diagrams: agents = agent node fanning tool calls into CI/Jira/GitHub nodes; observability = monitor waveform with alert line; platform = namespace lanes with guard rails.
