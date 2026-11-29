import type { IllustrationFn } from '../types';

const svg = (body: string) =>
  `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const illustrations: Record<string, IllustrationFn> = {
  // PR diff -> checklist
  'sre-b/pr-review': () =>
    svg(
      `<rect x="10" y="14" width="38" height="52" rx="3"/>` +
        `<path d="M16 25h6M26 25h15M19 34v6M16 37h6M26 37h14M19 46v6M16 49h6M26 49h11M16 58h21"/>` +
        `<path d="M53 40h13M62 36l4 4-4 4"/>` +
        `<rect x="72" y="14" width="38" height="52" rx="3"/>` +
        `<path d="M89 27h14M89 40h12M89 53h14"/>` +
        `<path class="flare" d="M78 27l2.5 2.5 4.5-5M78 40l2.5 2.5 4.5-5M78 53l2.5 2.5 4.5-5"/>`
    ),

  // Jira ADF tree -> acceptance-criteria list
  'sre-b/jira-distill': () =>
    svg(
      `<circle cx="26" cy="18" r="4"/>` +
        `<circle cx="16" cy="39" r="3.5"/>` +
        `<circle cx="36" cy="39" r="3.5"/>` +
        `<rect x="9" y="55" width="6" height="6" rx="1"/>` +
        `<rect x="20" y="55" width="6" height="6" rx="1"/>` +
        `<rect x="33" y="55" width="6" height="6" rx="1"/>` +
        `<path d="M24 22l-6 13M28 22l6 13M15 43l-2 12M18 43l4 12M36 43v12"/>` +
        `<path d="M46 40h16M58 36l4 4-4 4"/>` +
        `<rect x="68" y="14" width="42" height="52" rx="3"/>` +
        `<path d="M75 23h18M86 35h17M86 46h14M86 57h16"/>` +
        `<path class="flare" d="M75 35l2 2 4-4M75 46l2 2 4-4M75 57l2 2 4-4"/>`
    ),

  // MCP plug between agent and Jenkins with approval gate
  'sre-b/jenkins-mcp': () =>
    svg(
      `<rect x="10" y="26" width="22" height="28" rx="5"/>` +
        `<circle cx="21" cy="40" r="4.5"/>` +
        `<path d="M32 40h10M42 32h7v16h-7zM49 36h5M49 44h5M58 31h-4v18h4M58 40h10"/>` +
        `<path class="flare" d="M73 19v12M73 49v12M68 31h10v18H68zM71 40l2 2 3.5-4"/>` +
        `<path d="M78 40h8"/>` +
        `<rect x="86" y="24" width="24" height="32" rx="4"/>` +
        `<path d="M92 33h12M92 40h9M92 47h12"/>`
    ),

  // Capture log with timestamps
  'sre-b/work-capture': () =>
    svg(
      `<rect x="14" y="12" width="92" height="56" rx="4"/>` +
        `<path d="M46 12v56M20 24h7M30 24h10M20 35h7M30 35h10M20 46h7M30 46h10M20 57h7M30 57h10M53 24h36M53 35h43M53 46h31"/>` +
        `<path class="flare" d="M53 57h34M96 57a2 2 0 1 1-4 0 2 2 0 0 1 4 0"/>`
    ),

  // Latency chart with threshold
  'sre-b/datadog-composer': () =>
    svg(
      `<path d="M16 14v52h90M32 66v3M52 66v3M72 66v3M92 66v3"/>` +
        `<path d="M20 56l12-2 10-4 8 5 8-9 7-26 8 31 11 2 11-4 9 3"/>` +
        `<path class="flare" d="M16 31h88" stroke-dasharray="4 4"/>`
    ),

  // Firewall rule grid with 5 hot rows
  'sre-b/gcp-firewall': () =>
    svg(
      `<rect x="16" y="8" width="88" height="64" rx="3"/>` +
        `<path d="M36 8v64M74 8v64M16 16h88M16 24h88M16 32h88M16 40h88M16 48h88M16 56h88M16 64h88"/>` +
        `<path d="M22 12h8M42 12h18M80 12h10M22 20h8M42 20h14M80 20h8M22 28h8M42 28h20M80 28h11"/>` +
        `<path class="flare" d="M22 36h8M42 36h22M80 36h18M22 44h8M42 44h19M80 44h16M22 52h8M42 52h24M80 52h19M22 60h8M42 60h17M80 60h15M22 68h8M42 68h21M80 68h18"/>`
    ),

  // Certificate with cycle arrows
  'sre-b/cert-automation': () =>
    svg(
      `<rect x="42" y="22" width="36" height="36" rx="3"/>` +
        `<path d="M49 31h22M49 38h16M49 45h12M68 52v5M72 52v5"/>` +
        `<circle cx="70" cy="48" r="3.5"/>` +
        `<path d="M27 36a33 33 0 0 1 60-11M81 24l6 1-1-6"/>` +
        `<path class="flare" d="M93 44a33 33 0 0 1-60 11M39 56l-6-1 1 6"/>`
    ),

  // RBAC fences between namespaces
  'sre-b/argocd-rbac': () =>
    svg(
      `<rect x="13" y="16" width="22" height="48" rx="3"/>` +
        `<rect x="18" y="23" width="12" height="8" rx="1.5"/>` +
        `<rect x="18" y="37" width="12" height="8" rx="1.5"/>` +
        `<rect x="49" y="16" width="22" height="48" rx="3"/>` +
        `<rect x="54" y="23" width="12" height="8" rx="1.5"/>` +
        `<rect x="54" y="37" width="12" height="8" rx="1.5"/>` +
        `<rect x="54" y="51" width="12" height="8" rx="1.5"/>` +
        `<rect x="85" y="16" width="22" height="48" rx="3"/>` +
        `<rect x="90" y="23" width="12" height="8" rx="1.5"/>` +
        `<rect x="90" y="37" width="12" height="8" rx="1.5"/>` +
        `<path class="flare" d="M42 12v56M39 22h6M39 40h6M39 58h6M78 12v56M75 22h6M75 40h6M75 58h6"/>`
    ),

  // 12 configs collapsing into a template
  'sre-b/iac-dedup': () =>
    svg(
      `<rect x="11" y="14" width="8" height="9" rx="1.5"/>` +
        `<rect x="23" y="14" width="8" height="9" rx="1.5"/>` +
        `<rect x="35" y="14" width="8" height="9" rx="1.5"/>` +
        `<rect x="11" y="28" width="8" height="9" rx="1.5"/>` +
        `<rect x="23" y="28" width="8" height="9" rx="1.5"/>` +
        `<rect x="35" y="28" width="8" height="9" rx="1.5"/>` +
        `<rect x="11" y="42" width="8" height="9" rx="1.5"/>` +
        `<rect x="23" y="42" width="8" height="9" rx="1.5"/>` +
        `<rect x="35" y="42" width="8" height="9" rx="1.5"/>` +
        `<rect x="11" y="56" width="8" height="9" rx="1.5"/>` +
        `<rect x="23" y="56" width="8" height="9" rx="1.5"/>` +
        `<rect x="35" y="56" width="8" height="9" rx="1.5"/>` +
        `<path d="M47 20l14 14M47 60l14-14"/>` +
        `<path class="flare" d="M47 40h22M64 35l5 5-5 5"/>` +
        `<rect x="74" y="20" width="35" height="40" rx="3"/>` +
        `<path d="M81 30h21M81 39h14M81 48h18"/>`
    ),
};
