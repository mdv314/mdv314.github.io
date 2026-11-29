import type { Section } from '../types';

export const sections: Section[] = [
  {
    id: 'resume-studio',
    navGroup: 'work',
    headline: 'Resume Studio',
    context: 'Open-source resume builder',
    subtitle:
      'A reusable bullet bank with AI selection and live preview.',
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
      'Three entries from a bullet bank feed into a formatted resume page.',
  },
  {
    id: 'codesnap',
    navGroup: 'work',
    headline: 'CodeSnap',
    context: '1st Place · TigerVerse 2026 · Lens Studio, Python, JavaScript',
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
    headline: 'More projects',
    context: 'Hackathons and independent builds',
    subtitle: '',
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
        text: 'Matches calendars and makes booking calls.',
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
        text: 'Voice-first advising with Canvas integration.',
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
        text: 'Screens food photos for allergens and speaks 50+ languages.',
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
        text: 'Tactical sandbox for testing counter-strategies.',
        details: [
          'Counter-strat sandbox for exploring and testing tactical plays.',
          'Built collaboratively with a friend for the Cloud9 × JetBrains hackathon.',
        ],
      },
    ],
    additionalWork: [
      'Claritas Learning — Multi-stage Gemini prompts and Pydantic validation generate curricula, guide Socratic tutoring, and grade assessments. Stack: Next.js, TypeScript, FastAPI, Pydantic, PostgreSQL, Gemini.',
      'Megaminer — 3rd Place, Multi-Agent AI Competition; team of four neural network in an AI soccer tournament.',
      'EchoPlay — Voice-controlled gaming with customized OpenAI Whisper, synonym/homophone normalization, and duplicate suppression in FastAPI (< 30 ms).',
      'Copyrighting in LLMs — Python, Ollama, and PyTorch evaluation framework quantifying training-data memorization in generative visual models.',
      'On Track — React Native commute safety app with Maps route alerts and on-device TensorFlow Lite scream detection.',
      'Allergen Detection Web App — Flask, AWS Rekognition, IAM, and S3 app recognizing allergens on ingredient labels.',
      'Movie Recommendation Engine — Python and Pandas recommender combining cosine-similarity collaborative and content filtering.',
      'Neural Network from Scratch — Python and NumPy forward/backward propagation, activations, and gradient-based optimizers.',
      'Weather Database Application — Python and MySQL system documented with a 20-page report and user manual.',
    ],
    diagram: 'projects',
    diagramAlt:
      'Four icons represent Connect, A.R.I.A., Foodsafe, and Shadow Scrim: a calendar, microphone, plate, and tactical map.',
  },
];
