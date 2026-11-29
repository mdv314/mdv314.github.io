import type { IllustrationFn } from '../types';

const svg = (body: string): string =>
  `<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const illustrations: Record<string, IllustrationFn> = {
  // VPC box with private endpoints and Bottlerocket node hexagons
  'sre-a/govcloud-137': () =>
    svg(`
      <rect x="14" y="10" width="92" height="60" rx="6" stroke-dasharray="4 3" />
      <rect x="21" y="16" width="78" height="48" rx="4" />
      <path d="M10 35 h11 M10 45 h11" />
      <circle cx="24" cy="40" r="4" class="flare" />
      <polygon points="52,25 59,29 59,37 52,41 45,37 45,29" />
      <polygon points="73,25 80,29 80,37 73,41 66,37 66,29" />
      <polygon points="62.5,41 69.5,45 69.5,53 62.5,57 55.5,53 55.5,45" />
      <path d="M28 40 h17" />
    `),

  // ArgoCD sync-wave staircase with CRD node stepping cleanly
  'sre-a/govcloud-karpenter': () =>
    svg(`
      <path d="M16 62 H42 V46 H68 V30 H98" />
      <rect x="22" y="50" width="14" height="7" rx="1.5" />
      <rect x="48" y="34" width="14" height="7" rx="1.5" />
      <rect x="46" y="18" width="16" height="10" rx="2" />
      <polygon points="84,12 91,16 91,24 84,28 77,24 77,16" class="flare" />
      <path d="M62 23 h11 m-3-3 l3 3 l-3 3" />
    `),

  // Key without a timer for EKS Pod Identity
  'sre-a/govcloud-pod-identity': () =>
    svg(`
      <circle cx="34" cy="42" r="10" />
      <path d="M44 42 h24 v7 m-7-7 v5" class="flare" />
      <polygon points="88,24 98,30 98,42 88,48 78,42 78,30" />
      <circle cx="88" cy="14" r="5" />
      <path d="M88 12 v2 l1.5 1" />
      <path d="M82 19 L94 9" />
    `),

  // EBS gp3 volumes + cordon/drain node migration
  'sre-a/govcloud-storage': () =>
    svg(`
      <ellipse cx="32" cy="24" rx="14" ry="5" />
      <path d="M18 24 v14 c0 2.8 6.3 5 14 5 s14-2.2 14-5 V24" />
      <path d="M18 31 c0 2.8 6.3 5 14 5 s14-2.2 14-5" />
      <rect x="20" y="52" width="24" height="14" rx="2.5" stroke-dasharray="3 2.5" />
      <rect x="74" y="44" width="26" height="18" rx="3" />
      <path d="M48 56 C58 56, 62 53, 70 53 m-3-3 l3 3 l-3 3" class="flare" />
      <path d="M46 31 H87 V44" />
    `),

  // Service mesh graph with sidecars flipping cleanly
  'sre-a/mesh-rollout': () =>
    svg(`
      <path d="M32 24 L60 16 L88 26 L84 56 L36 58 Z" />
      <path d="M32 24 L84 56 M60 16 L36 58 M60 16 L84 56" stroke-dasharray="2.5 3" />
      <circle cx="32" cy="24" r="7" />
      <circle cx="32" cy="24" r="11" stroke-dasharray="3 2.5" />
      <circle cx="60" cy="16" r="6.5" />
      <circle cx="88" cy="26" r="7" />
      <circle cx="88" cy="26" r="11.5" class="flare" stroke-dasharray="4 2" />
      <circle cx="84" cy="56" r="6.5" />
      <circle cx="36" cy="58" r="6.5" />
    `),

  // Stopwatch shrinking 3h -> 15m
  'sre-a/mesh-automation': () =>
    svg(`
      <path d="M44 10 h12 M50 10 v6" />
      <circle cx="50" cy="43" r="24" />
      <path d="M50 43 V23 A20 20 0 0 1 67.3 33 Z" class="flare" />
      <path d="M50 43 L67.3 33" />
      <path d="M82 36 l8 7 l-8 7" />
      <path d="M90 43 H78" />
    `),

  // Disaster recovery: GKE + Composer failover & state sync
  'sre-a/mesh-dr': () =>
    svg(`
      <rect x="14" y="20" width="30" height="34" rx="4" stroke-dasharray="3 2.5" />
      <path d="M23 32 L35 44 M35 32 L23 44" />
      <rect x="76" y="20" width="30" height="34" rx="4" />
      <circle cx="91" cy="37" r="7" />
      <path d="M48 30 C57 20, 65 20, 72 28 m-4 1 l4-1 l-1-4" class="flare" />
      <ellipse cx="60" cy="60" rx="12" ry="4" />
      <path d="M48 60 v7 c0 2.2 5.4 4 12 4 s12-1.8 12-4 v-7" />
    `),

  // Barnacle: three version timelines drifting from a baseline
  'sre-a/barnacle-suite': () =>
    svg(`
      <path d="M18 16 v48" />
      <path d="M18 40 C44 38, 66 24, 98 18" />
      <path d="M18 40 H98" />
      <path d="M18 40 C46 42, 68 54, 98 60" />
      <circle cx="98" cy="18" r="4" class="flare" />
      <circle cx="98" cy="40" r="3.5" />
      <circle cx="98" cy="60" r="3.5" />
      <path d="M105 22 v34" stroke-dasharray="2.5 2.5" />
    `),

  // Automated version audit -> Jira ticket checkmark
  'sre-a/barnacle-audit': () =>
    svg(`
      <path d="M22 40 a14 14 0 1 1 6 11.4" />
      <path d="M18 45 l4 -5 l5 3" />
      <circle cx="36" cy="40" r="4" />
      <path d="M54 40 h14 m-3-3 l3 3 l-3 3" />
      <rect x="72" y="20" width="32" height="40" rx="4" />
      <path d="M79 31 h18 M79 38 h12" />
      <path d="M80 48 l5 5 l11-11" class="flare" />
    `),

  // File-backed jq streaming pipe bypassing E2BIG
  'sre-a/barnacle-drift': () =>
    svg(`
      <path d="M12 28 h24 v24 h-24" />
      <path d="M12 40 h18" />
      <rect x="42" y="22" width="34" height="36" rx="4" />
      <path d="M50 32 h18 M50 40 h14 M50 48 h18" />
      <path d="M76 40 h28 m-4-4 l4 4 l-4 4" class="flare" />
      <circle cx="106" cy="40" r="4" />
    `),
};
