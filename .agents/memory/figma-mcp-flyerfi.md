---
name: FlyerFi Figma via MCP
description: How to read the FlyerFi design file through the connected Figma MCP server
---

- Figma MCP connector is connected at workspace level (shows as MCP server "figma"; not visible via searchIntegrations — don't conclude it's missing from an empty integrations search).
- FlyerFi design file key: `ZuWybqVwW0h0Aoxo8q7HmK` (FlyerFi_Finished_Approved).
- Pages: `1545:51128` Responsive (all client/business frames live here, e.g. Dashboard frame `1545:51131`), `1272:15095` Components, `1:2` Extras. There is NO "Final Design" page — user's naming; "Responsive" holds the final frames.
- `getVariableDefs` returns `{}` — the file uses no Figma variables/design tokens; styles must be read per-node via `getDesignContext`.
- User declined manual FIGMA_ACCESS_TOKEN; always use the MCP connector, never request a token.
