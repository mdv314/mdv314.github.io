import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'equifax-sre',
    navGroup: 'work',
    eyebrow: 'Equifax Workforce Solutions · SRE · Feb 2026–Present',
    headline: 'Quiet clusters at scale.',
    subtitle:
      'GovCloud EKS from zero, zero-downtime mesh upgrades, drift tooling, and AI agent workflows.',
    button: { label: 'Next: SRE Intern', href: '#equifax-intern' },
    cards: [
      {
        id: 'sre-a/govcloud-137',
        title: 'GovCloud from zero',
        stat: '137',
        statLabel: 'Terraform resources',
        text: 'Private AWS GovCloud EKS with Karpenter, gp3 storage, and keyless Pod Identity.',
      },
      {
        id: 'sre-a/mesh-automation',
        title: 'Upgrades nobody noticed',
        stat: '3h → 15m',
        statLabel: 'hands-on upgrade time',
        text: 'Zero-downtime Anthos Service Mesh rollouts, GCP automation, and DR drills.',
      },
      {
        id: 'sre-a/barnacle-suite',
        title: 'Barnacle',
        stat: '9 repos',
        statLabel: '~40 h/quarter saved',
        text: 'Go version-drift suite across production, internal registries, and upstream.',
      },
      {
        id: 'sre-b/pr-review',
        title: 'Tools for the agents',
        stat: '< 3 s',
        statLabel: 'PR review latency',
        text: 'Go CLIs, FastMCP server, and editor plugins wiring agents to CI and Jira.',
      },
      {
        id: 'sre-b/gcp-firewall',
        title: 'Watching and saving',
        stat: '$5K–$15K/mo',
        statLabel: 'projected savings',
        text: 'Datadog & OTel monitoring, GCP firewall cost analysis, and 12×/day certs.',
      },
      {
        id: 'sre-b/iac-dedup',
        title: 'Paved roads',
        stat: '−4,900',
        statLabel: 'diff lines · 12 clusters',
        text: 'Scoped ArgoCD multi-tenancy and reusable YAML/tfvars across 12 clusters.',
      },
    ],
    diagram: 'equifax-sre',
    diagramAlt: 'An animated Kubernetes cluster: a turning control-plane helm sends requests to three worker nodes whose pods restart in turn and scale in and out.',
  },
];
