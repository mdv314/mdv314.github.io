import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'equifax-intern',
    navGroup: 'work',
    eyebrow: 'Equifax Workforce Solutions · SRE Intern · May–Aug 2025',
    headline: 'Four signals at scale.',
    subtitle:
      'Terraform observability across 1,000+ clusters and instances, anomaly filtering, and CI/CD telemetry.',
    button: { label: 'Next: Data science', href: '#wwt' },
    cards: [
      {
        id: 'sre-intern-4gs',
        illustration: 'early/sre-intern-4gs',
        stat: '1,000+',
        statLabel: 'clusters & instances · 100+ teams',
        text: 'Terraform Four Golden Signals framework for self-serve health metrics and alerts.',
      },
      {
        id: 'sre-intern-noise',
        illustration: 'early/sre-intern-noise',
        stat: '−40%',
        statLabel: 'alert noise',
        text: 'Reduced alert noise with statistical anomaly-detection logic.',
      },
      {
        id: 'sre-intern-jenkins',
        illustration: 'early/sre-intern-jenkins',
        text: 'Reconfigured Jenkins pipelines to wire 4GS telemetry into CI/CD provisioning.',
      },
      {
        id: 'sre-intern-chatbot',
        illustration: 'early/sre-intern-chatbot',
        text: 'Prototyped an interactive SRE chatbot for on-demand documentation and incident docs.',
      },
      {
        id: 'sre-intern-slos',
        illustration: 'early/sre-intern-slos',
        text: 'Authored and implemented service-level objectives (SLOs) for key services.',
      },
    ],
    diagram: 'equifax-intern',
    diagramAlt:
      'Four circular golden-signals gauges representing latency, traffic, errors, and saturation.',
  },
  {
    id: 'wwt',
    navGroup: 'work',
    eyebrow: 'World Wide Technology · Data Science Intern · May–Aug 2024',
    headline: 'Compliance, mapped by RAG.',
    subtitle:
      'Led a cross-functional team to automate cybersecurity control mapping in 10 weeks.',
    button: { label: 'Next: Research', href: '#research' },
    cards: [
      {
        id: 'wwt-platform',
        illustration: 'early/wwt-platform',
        stat: '10 weeks',
        statLabel: '$300K+ · 200+ labor hours saved',
        text: 'Delivered an AI cybersecurity-compliance platform via RAG and vector search.',
      },
      {
        id: 'wwt-retrieval',
        illustration: 'early/wwt-retrieval',
        text: 'Built Azure OpenAI, LangChain, PostgreSQL, and PGVector retrieval pipelines.',
      },
      {
        id: 'wwt-workflow',
        illustration: 'early/wwt-workflow',
        text: 'Partnered with subject-matter experts to systematize manual control mapping.',
      },
    ],
    diagram: 'wwt',
    diagramAlt:
      'Diagram showing source policy documents embedded into a vector space and mapped to cybersecurity framework controls.',
  },
  {
    id: 'research',
    navGroup: 'work',
    eyebrow: 'Missouri S&T · Applied Math Researcher · Nov 2023–Dec 2025',
    headline: 'Teaching networks to solve PDEs.',
    subtitle:
      'Physics-informed networks, graph autoencoders, and multipole operators for PDEs.',
    button: { label: 'Next: Resume Studio', href: '#resume-studio' },
    cards: [
      {
        id: 'research-pinn-memory',
        illustration: 'early/research-pinn-memory',
        text: 'Proposed a temporal-memory PINN loss augmentation for time-dependent PDEs.',
      },
      {
        id: 'research-hpc-bench',
        illustration: 'early/research-hpc-bench',
        text: 'Built a PyTorch benchmarking suite and ran HPC experiments vs classical methods.',
      },
      {
        id: 'research-burgers-gcae',
        illustration: 'early/research-burgers-gcae',
        stat: '90%',
        statLabel: 'energy retained',
        text: "Graph-convolutional autoencoder for reduced-order modeling of Burgers' equation.",
      },
      {
        id: 'research-mgno',
        illustration: 'early/research-mgno',
        text: 'Applied Multipole Graph Neural Operators for real-time parametric PDEs.',
      },
    ],
    diagram: 'research',
    diagramAlt:
      "Family of Burgers' equation shock-wave curves steepening over time paired with a graph discretization mesh.",
  },
  {
    id: 'about',
    navGroup: 'about',
    eyebrow: 'Education · Background · Skills',
    headline: 'Systems, math, and markets.',
    subtitle:
      'Georgia Tech OMSCS student moving toward AI systems, grounded in CS and applied math.',
    button: { label: 'Say hi', href: '#contact' },
    cards: [
      {
        id: 'about-omscs',
        illustration: 'early/about-omscs',
        stat: 'May 2029',
        statLabel: 'OMSCS expected',
        text: 'Georgia Tech Online M.S. CS — studying Machine Learning for Trading, moving toward AI systems.',
      },
      {
        id: 'about-mst',
        illustration: 'early/about-mst',
        stat: '3.66',
        statLabel: 'B.S. CS · Dec 2025',
        text: 'Missouri S&T — OS, networks, security, databases, deep learning, LLMs, and numerical analysis.',
      },
      {
        id: 'about-skills',
        illustration: 'early/about-skills',
        stat: 'Skills',
        statLabel: 'Go, Python, Java, C++, JS/TS, SQL, Bash, HTML/CSS',
        text: 'REST/JSON, React, FastAPI, PostgreSQL, Git · Copilot, OpenCode, Gemini, PyTorch, LangChain · AWS, GCP, Kubernetes, Docker, Terraform, GitHub Actions, Jenkins, Linux.',
      },
    ],
    diagram: 'about',
    diagramAlt:
      'Financial candlestick chart with upper and lower wicks and a sweeping moving-average trend line.',
  },
];
