import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'resume-studio',
    navGroup: 'work',
    eyebrow: 'Open-source project',
    headline: 'Resume Studio',
    subtitle:
      'Open-source resume builder with a bullet bank, AI selection, and live preview.',
    button: { label: 'Next: CodeSnap', href: '#codesnap' },
    links: [{ label: 'GitHub', href: null }], // TODO(owner): add GitHub repo URL
    cards: [
      {
        id: 'resume-studio-bank',
        illustration: 'projects/resume-studio-bank',
        text: 'Organizes accomplishments in a reusable bullet bank grounded in real work.',
      },
      {
        id: 'resume-studio-ai',
        illustration: 'projects/resume-studio-ai',
        text: 'Uses AI to pick the right bullets and updates a live document preview.',
      },
    ],
    diagram: 'resume-studio',
    diagramAlt:
      'A document page outline with horizontal text lines and one highlighted bullet row.',
  },
  {
    id: 'codesnap',
    navGroup: 'work',
    eyebrow: '1st Place · TigerVerse 2026 · Lens Studio, Python, JS',
    headline: 'CodeSnap',
    subtitle:
      'AR codebase visualizer for Snapchat Spectacles turning repos into interactive 3D graphs.',
    button: { label: 'Next: More projects', href: '#projects' },
    links: [
      { label: 'Devpost', href: null }, // TODO(owner): add Devpost URL
      { label: 'GitHub', href: null }, // TODO(owner): add GitHub URL
    ],
    cards: [
      {
        id: 'codesnap-pipeline',
        illustration: 'projects/codesnap-pipeline',
        text: 'AI-assisted Python and OpenCode pipeline turns repos into semantic architecture artifacts.',
      },
      {
        id: 'codesnap-graph',
        illustration: 'projects/codesnap-graph',
        stat: '3D',
        statLabel: 'Spectacles AR',
        text: 'Renders interactive 3D repository graphs in Lens Studio and JavaScript.',
      },
    ],
    diagram: 'codesnap',
    diagramAlt:
      'An AR glasses frame enclosing a 3D perspective graph of connected repository nodes.',
  },
  {
    id: 'projects',
    navGroup: 'work',
    eyebrow: 'Hackathons & Builds',
    headline: 'More projects.',
    subtitle:
      'Hackathon winners, AI learning tools, and eight compact ML, voice, and systems builds.',
    button: { label: 'Next: About', href: '#about' },
    links: [
      { label: 'Devpost', href: null }, // TODO(owner): add Devpost URLs
      { label: 'GitHub', href: null }, // TODO(owner): add GitHub URL
    ],
    cards: [
      {
        id: 'projects/connect',
        illustration: 'projects/connect-voice',
        title: 'Connect',
        stat: '1st',
        statLabel: 'E-Hacks 2026',
        text: 'AI social coordinator aligning calendars and placing automated booking calls.',
        details: [
          'Combines embeddings and Google Calendar OAuth to form groups and find cross-user availability.',
          'Parses group intent with Gemini and dispatches Vapi + Twilio voice calls for automated reservations with zero human input.',
          'Stack: React, FastAPI, Supabase, Google Calendar, Gemini, Vapi, Twilio.',
        ],
      },
      {
        id: 'projects/aria',
        illustration: 'projects/aria-agent',
        title: 'A.R.I.A.',
        stat: '2nd',
        statLabel: 'TruHacks 2026 · 1,138 courses',
        text: 'Voice-first academic advisor over 1,138 courses with Canvas and live speech.',
        details: [
          'Pairs semantic search across 1,138 courses with Canvas integrations to ground advising in real coursework.',
          'Runs a multi-round Gemini tool-calling agent with five tools and streams ElevenLabs speech over WebSockets.',
          'Stack: React, FastAPI, Gemini, ElevenLabs.',
        ],
      },
      {
        id: 'projects/foodsafe',
        illustration: 'projects/foodsafe-vision',
        title: 'Foodsafe',
        stat: '2nd',
        statLabel: 'HackKU 2025 · 90% accuracy',
        text: 'Speaks allergy checks in 50+ languages and screens food photos for allergens.',
        details: [
          'Won 2nd Place in the Patient Safety Track at HackKU 2025; speaks allergy questions in 50+ languages via Google Cloud Translation and TTS.',
          'Analyzes food images via the Gemini API at 90% allergen-detection accuracy.',
          'Stack: Gemini API, Google Cloud, React Native, FastAPI.',
        ],
      },
      {
        id: 'projects/shadow-scrim',
        illustration: 'projects/shadow-scrim-sandbox',
        title: 'Shadow Scrim',
        stat: 'C9 × JB',
        statLabel: 'Hackathon sandbox',
        text: 'Counter-strat tactical sandbox built with a friend for Cloud9 × JetBrains.',
        details: [
          'Counter-strat sandbox for exploring and testing tactical plays.',
          'Built collaboratively with a friend for the Cloud9 × JetBrains hackathon.',
        ],
      },
      {
        id: 'projects/claritas',
        illustration: 'projects/claritas-curriculum',
        title: 'Claritas Learning',
        stat: 'Gemini',
        statLabel: 'Pydantic · Socratic AI',
        text: 'Structured AI platform generating curricula, Socratic tutoring, and grading.',
        details: [
          'Chains multi-stage Gemini prompts with Pydantic-validated structured outputs to generate curricula.',
          'Runs Socratic tutoring and automated assessment grading.',
          'Stack: Next.js, TypeScript, FastAPI, Pydantic, PostgreSQL, Gemini.',
        ],
      },
      {
        id: 'projects/smaller-builds',
        illustration: 'projects/smaller-builds',
        title: 'Smaller builds',
        stat: '8',
        statLabel: 'AI, voice & systems builds',
        text: 'Multi-agent AI, <30 ms voice gaming, LLM audit, safety, and ML fundamentals.',
        details: [
          'Megaminer — 3rd Place, Multi-Agent AI Competition; team of four neural network in an AI soccer tournament.',
          'EchoPlay — Voice-controlled gaming with customized OpenAI Whisper, synonym/homophone normalization, and duplicate suppression in FastAPI (< 30 ms).',
          'Copyrighting in LLMs — Python, Ollama, and PyTorch evaluation framework quantifying training-data memorization in generative visual models.',
          'On Track — React Native commute safety app with Maps route alerts and on-device TensorFlow Lite scream detection.',
          'Allergen Detection Web App — Flask, AWS Rekognition, IAM, and S3 app recognizing allergens on ingredient labels.',
          'Movie Recommendation Engine — Python and Pandas recommender combining cosine-similarity collaborative and content filtering.',
          'Neural Network from Scratch — Python and NumPy forward/backward propagation, activations, and gradient-based optimizers.',
          'Weather Database Application — Python and MySQL system documented with a 20-page report and user manual.',
        ],
      },
    ],
    diagram: 'projects',
    diagramAlt:
      'A 3×3 grid of project icons representing Connect, A.R.I.A., Foodsafe, Shadow Scrim, Claritas, and smaller builds.',
  },
];
