# Resume source (from master.pdf) — the ONLY source of facts for site copy

Do not invent numbers, employers, dates or claims. Rephrase for voice, but every fact must trace to a line here.
Phone number intentionally omitted — never publish it.

- Name: Maanav Damaraju
- Email: maanavdamaraju@gmail.com
- LinkedIn: linkedin.com/in/maanavdamaraju
- GitHub / Devpost / project URLs: TODO (owner will supply) — render as disabled/placeholder links, clearly marked in code with `TODO(owner)`.
- Status: SRE today. Software engineer at Capital One from 2027 (from DESIGN.md).

## Education
- Georgia Institute of Technology — Online M.S. Computer Science (OMSCS), expected May 2029. Course: Machine Learning for Trading.
- Missouri University of Science and Technology — B.S. Computer Science, Dec 2025, GPA 3.66/4.00. Coursework: databases, algorithms, data structures, operating systems, networks, security, deep learning, large language models, ML mathematics, statistics, numerical analysis, linear algebra.

## Experience

### Site Reliability Engineer — Equifax Workforce Solutions, St. Louis, MO — Feb 2026–Present
1. AI-assisted PR review pipeline in Go: code-quality and compliance recommendations in < 3 s by gathering GitHub data, parsing Jira REST/JSON acceptance criteria, analyzing infrastructure changes.
2. Provisioned a private-endpoint AWS GovCloud EKS environment: 137 Terraform-managed resources, Bottlerocket nodes, private load balancers, 11 isolated namespaces; resolved tag-validation and plan-time reference failures.
3. Replaced ~40 manual hours per quarter by automating Barnacle's version audit, Jira ticketing and completion checks.
4. Eliminated IaC duplication by 4,900 diff lines across 12 cluster configurations via reusable YAML/tfvars abstractions and a zero-dependency Python generator.
5. Zero-downtime Anthos Service Mesh upgrade across production and UAT: 90 CNI nodes upgraded, 25 namespaces relabeled, 347 HPAs validated, runbook authored.
6. TypeScript VS Code Copilot extension + JavaScript OpenCode plugin for automated SRE work capture: atomic writes, background execution, UTC timestamps, backfill support, Jest tests.
7. jira-distill: Go CLI built with TDD; parses Jira REST API v3 JSON/ADF, extracts acceptance criteria and branch ticket keys, integrates with GitHub Actions compliance checks.
8. Scoped self-service deployments via ArgoCD AppProjects, Helm, namespace isolation, Kubernetes RBAC; standardized multi-tenant onboarding while preserving deployment boundaries.
9. Delivered Karpenter to GovCloud EKS by diagnosing an ArgoCD CRD ordering race and sequencing sync waves; diagnosed missing ENIConfig CRDs that blocked nodes during an EKS AMI upgrade.
10. Terraform-managed Datadog monitoring for Cloud Composer DAG parsing latency and SRE notification paths; deployed Datadog and OpenTelemetry through Helm and ArgoCD.
11. Disaster-recovery exercises for GKE and Cloud Composer: cluster recreation, DNS updates, state restoration, data-pipeline integrity, RTO/RPO runbooks.
12. Deployed AWS EBS CSI and gp3 StorageClasses through Terraform; scoped Kubernetes RBAC for SRE visibility; migrated GKE QA node pools with cordon/drain, no application downtime.
13. EKS Pod Identity with least-privilege IAM policies and Terraform-managed service-account associations — workloads get AWS access without long-lived credentials.
14. ASM upgrade hands-on work cut from 3 hours to 15 minutes, zero downtime, via Python automation around GCP APIs (prod + UAT).
15. Certificate workflows used 12×/day: improved GitHub Actions + cert-manager automation for ServiceNow approval tracking, change-ticket transitions, renewal coordination.
16. Python/FastMCP server giving coding agents team-wide Jenkins build discovery, log inspection and build triggers; token auth, user-configurable permissions, approval gates.
17. Identified $5K–$15K projected monthly cloud savings by analyzing traffic across 48 GCP firewall rules and targeting five high-volume logging configurations.
18. Architected Barnacle: Go version-management suite tracking drift across production, internal registries and upstream for nine platform repos; TUI/GUI for engineers, CLI for agents, LLM changelog analysis flagging breaking changes.
19. Container-image drift detection in GitHub Actions: compares Datadog runtime telemetry from GKE/EKS with registry releases via Renovate; resolved Linux E2BIG payload limits with file-backed jq streaming.

### SRE Intern — Equifax Workforce Solutions, St. Louis, MO — May–Aug 2025
1. Terraform-based Four Golden Signals observability framework for 1,000+ Kubernetes clusters and compute instances; 100+ engineering teams self-serve health metrics and alerts.
2. Reduced alert noise by 40% with statistical anomaly-detection logic.
3. Reconfigured Jenkins pipelines to integrate 4GS telemetry automatically during CI/CD resource provisioning.
4. Prototyped an interactive SRE chatbot for on-demand access to documentation and incident documentation.
5. Authored and implemented SLOs for key services.

### Data Science Intern — World Wide Technology (Management Consulting), St. Louis, MO — May–Aug 2024
1. Led a cross-functional team to deliver an AI cybersecurity-compliance platform in 10 weeks; saved clients $300K+ and 200+ labor hours via RAG and vector search.
2. Retrieval pipelines with Azure OpenAI, LangChain, PostgreSQL, PGVector mapping client controls to cybersecurity frameworks.
3. Partnered with subject-matter experts to turn a manual control-mapping workflow into a systematic pipeline.

### Undergraduate Researcher — Missouri S&T Applied Mathematics, Rolla, MO — Nov 2023–Dec 2025
1. Proposed a PINN loss augmentation using temporal memory to improve solution propagation and robustness for time-dependent PDEs.
2. PyTorch benchmarking suite + HPC experiments vs classical PINNs and numerical methods.
3. Graph-convolutional autoencoder for reduced-order modeling of Burgers' equation, retaining 90% of solution energy.
4. Multipole Graph Neural Operators for real-time parametric PDEs.

## Projects
- **CodeSnap** — JavaScript, Python, Lens Studio — 1st Place, TigerVerse 2026. AR codebase visualizer for Snapchat Spectacles: interactive 3D repository graphs; AI-assisted Python/OpenCode pipeline converting unfamiliar codebases into semantic architecture artifacts.
- **Connect** — React, FastAPI, Supabase, Google Calendar, Gemini — 1st Place, E-Hacks 2026. Full-stack AI social-coordination app: embeddings, Google Calendar OAuth to form groups, find cross-user availability, automate reservations. Gemini intent parsing dispatched to Vapi + Twilio voice calls — fully automated booking, zero human input.
- **A.R.I.A.** — React, FastAPI, Gemini, ElevenLabs — 2nd Place, TruHacks 2026. Voice-first academic advisor: semantic search across 1,138 courses, multi-round Gemini tool-calling agent with five tools, Canvas integrations, ElevenLabs speech over WebSockets.
- **Foodsafe** — Gemini API, Google Cloud, React Native, FastAPI — 2nd Place, Patient Safety Track, HackKU 2025. Google Cloud Translation + TTS speak allergy questions in 50+ languages; food-image analysis via Gemini at 90% allergen-detection accuracy.
- **Claritas Learning** — Next.js, TypeScript, FastAPI, Pydantic, PostgreSQL, Gemini. Multi-stage Gemini prompts with Pydantic-validated structured outputs to generate curricula, run Socratic tutoring and grade assessments.
- **Megaminer** — 3rd Place, Multi-Agent AI Competition. Team of four; multi-agent neural network competing in a soccer tournament against other AIs.
- **EchoPlay** — Python, OpenAI Whisper, FastAPI. Voice-controlled gaming platform: customized Whisper processing, synonym/homophone normalization, duplicate suppression; response time below 30 ms.
- **Copyrighting in LLMs** — Python, Ollama, PyTorch. Evaluation framework quantifying training-data memorization in generative visual models (copyright risk in AI images/video).
- **On Track** — React Native, Maps API, TensorFlow Lite. Safety commute app: route sharing, alerts on route deviation or distress; on-device TFLite scream detection.
- **Allergen Detection Web App** — AWS Rekognition, IAM, S3, Flask. Recognize allergens on an ingredient label.
- **Movie Recommendation Engine** — Python, Pandas. Collaborative (cosine similarity) + content-based recommendation.
- **Neural Network from Scratch** — Python, NumPy. Forward/backward propagation, activations, gradient-based optimizers.
- **Weather Database Application** — Python, MySQL. 20-page report and user manual.
- **Shadow Scrim** (from DESIGN.md) — counter-strat sandbox built with a friend for the Cloud9 × JetBrains hackathon. Devpost URL TODO.
- **Resume Studio** (from DESIGN.md) — open-source resume builder: bullet bank, AI picks the right ones, live preview. Repo URL TODO.

## Skills
Go, Python, Java, C++, JS/TS, SQL, Bash, HTML/CSS · REST, JSON, React, FastAPI, PostgreSQL, Git · Copilot, OpenCode, Gemini, PyTorch, LangChain · AWS, GCP, Kubernetes, Docker, Terraform, GitHub Actions, Jenkins, Linux.
