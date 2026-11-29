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
        illustration: 'sre-a/govcloud-137',
        title: 'GovCloud from zero',
        stat: '137',
        statLabel: 'Terraform resources',
        text: 'Private AWS GovCloud EKS with Karpenter, gp3 storage, and keyless Pod Identity.',
        details: [
          'Provisioned a private-endpoint AWS GovCloud EKS environment with 137 Terraform-managed resources, Bottlerocket nodes, private load balancers, and 11 isolated namespaces after resolving tag-validation and plan-time reference failures.',
          'Delivered Karpenter to GovCloud EKS by diagnosing an ArgoCD CRD ordering race and sequencing sync waves, and diagnosed missing ENIConfig CRDs blocking nodes during an EKS AMI upgrade.',
          'Configured EKS Pod Identity with least-privilege IAM policies and Terraform-managed service-account associations so workloads access AWS without long-lived credentials.',
          'Deployed AWS EBS CSI and gp3 StorageClasses through Terraform with scoped Kubernetes RBAC, and migrated GKE QA node pools with cordon/drain at zero application downtime.',
        ],
      },
      {
        id: 'sre-a/mesh-automation',
        illustration: 'sre-a/mesh-automation',
        title: 'Upgrades nobody noticed',
        stat: '3h → 15m',
        statLabel: 'hands-on upgrade time',
        text: 'Zero-downtime Anthos Service Mesh rollouts, GCP automation, and DR drills.',
        details: [
          'Executed a zero-downtime Anthos Service Mesh upgrade across production and UAT covering 90 CNI nodes, 25 relabeled namespaces, 347 validated HPAs, and an authored runbook.',
          'Cut Anthos Service Mesh hands-on upgrade work from 3 hours to 15 minutes across prod and UAT with zero downtime via Python automation around GCP APIs.',
          'Ran disaster-recovery exercises for GKE and Cloud Composer covering cluster recreation, DNS updates, state restoration, data-pipeline integrity, and RTO/RPO runbooks.',
        ],
      },
      {
        id: 'sre-a/barnacle-suite',
        illustration: 'sre-a/barnacle-suite',
        title: 'Barnacle',
        stat: '9 repos',
        statLabel: '~40 h/quarter saved',
        text: 'Go version-drift suite across production, internal registries, and upstream.',
        details: [
          'Architected Barnacle, a Go version-management suite tracking drift across production, internal registries, and upstream for nine platform repos with a TUI/GUI for engineers, CLI for agents, and LLM changelog analysis.',
          'Replaced ~40 manual hours per quarter by automating Barnacle version audits, Jira ticketing, and completion checks.',
          'Built container-image drift detection in GitHub Actions comparing Datadog GKE/EKS telemetry with Renovate releases, resolving Linux E2BIG payload limits with file-backed jq streaming.',
        ],
      },
      {
        id: 'sre-b/pr-review',
        illustration: 'sre-b/pr-review',
        title: 'Tools for the agents',
        stat: '< 3 s',
        statLabel: 'PR review latency',
        text: 'Go CLIs, FastMCP server, and editor plugins wiring agents to CI and Jira.',
        details: [
          'Built an AI-assisted PR review pipeline in Go delivering code-quality and compliance recommendations in under 3 s from GitHub data, Jira REST/JSON acceptance criteria, and infra diffs.',
          'Created jira-distill in Go with TDD to parse Jira REST API v3 JSON/ADF, extract acceptance criteria and branch ticket keys, and integrate with GitHub Actions compliance checks.',
          'Built a Python/FastMCP server giving coding agents team-wide Jenkins build discovery, log inspection, and build triggers behind token auth, configurable permissions, and approval gates.',
          'Shipped a TypeScript VS Code Copilot extension and JavaScript OpenCode plugin for automated SRE work capture with atomic writes, background execution, UTC timestamps, backfill, and Jest tests.',
        ],
      },
      {
        id: 'sre-b/gcp-firewall',
        illustration: 'sre-b/gcp-firewall',
        title: 'Watching and saving',
        stat: '$5K–$15K/mo',
        statLabel: 'projected savings',
        text: 'Datadog & OTel monitoring, GCP firewall cost analysis, and 12×/day certs.',
        details: [
          'Built Terraform-managed Datadog monitoring for Cloud Composer DAG parsing latency and SRE notification paths, and deployed Datadog and OpenTelemetry through Helm and ArgoCD.',
          'Identified $5K–$15K in projected monthly cloud savings by analyzing traffic across 48 GCP firewall rules and targeting five high-volume logging configurations.',
          'Improved GitHub Actions and cert-manager automation used 12×/day for ServiceNow approval tracking, change-ticket transitions, and certificate renewal coordination.',
        ],
      },
      {
        id: 'sre-b/iac-dedup',
        illustration: 'sre-b/iac-dedup',
        title: 'Paved roads',
        stat: '−4,900',
        statLabel: 'diff lines · 12 clusters',
        text: 'Scoped ArgoCD multi-tenancy and reusable YAML/tfvars across 12 clusters.',
        details: [
          'Scoped self-service deployments via ArgoCD AppProjects, Helm, namespace isolation, and Kubernetes RBAC to standardize multi-tenant onboarding while preserving deployment boundaries.',
          'Eliminated 4,900 diff lines of IaC duplication across 12 cluster configurations via reusable YAML/tfvars abstractions and a zero-dependency Python generator.',
        ],
      },
    ],
    diagram: 'equifax-sre',
    diagramAlt:
      'Particle diagram of a walled private GovCloud VPC enclosing an interconnected service mesh of worker nodes.',
  },
];
