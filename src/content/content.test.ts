import { describe, expect, it, vi } from 'vitest';
import { owner, sections } from './index';
import { illustrations } from '../illustrations';
import { diagrams } from '../sections/diagrams';

const EXPECTED_IDS = [
  'home',
  'equifax-sre',
  'equifax-intern',
  'wwt',
  'research',
  'resume-studio',
  'codesnap',
  'projects',
  'about',
  'contact',
];

describe('restructured 10-section content', () => {
  it('has the exact 10 section ids in order and chains buttons sequentially', () => {
    expect(sections.map((s) => s.id)).toEqual(EXPECTED_IDS);

    for (let i = 0; i < sections.length; i++) {
      const nextId = EXPECTED_IDS[(i + 1) % EXPECTED_IDS.length];
      expect(sections[i].button?.href).toBe(`#${nextId}`);
    }

    expect(sections[0].navGroup).toBe('home');
    expect(sections[8].navGroup).toBe('about');
    expect(sections[9].navGroup).toBe('contact');
    for (let i = 1; i <= 7; i++) {
      expect(sections[i].navGroup).toBe('work');
    }
  });

  it('packs equifax-sre into four ordered headliners and an Also list covering all 19 SRE bullets exactly once', () => {
    const sre = sections.find((s) => s.id === 'equifax-sre');
    expect(sre).toBeDefined();
    expect(sre!.headline).toBe('Site Reliability Engineer');
    expect(sre!.context).toBe('Equifax Workforce Solutions · Feb 2026–Present');

    const expectedTitles = [
      'Barnacle',
      'ASM upgrade automation',
      'Agent tools',
      'Cloud cost savings',
    ];
    expect(sre!.cards!.map((c) => c.title)).toEqual(expectedTitles);

    for (const card of sre!.cards!) {
      expect(card.text.length).toBeLessThanOrEqual(90);
      expect(card.stat).toBeTruthy();
      expect(card.statLabel).toBeTruthy();
      expect(card.details?.length).toBeGreaterThan(0);
    }

    const headliners = sre!.cards!.flatMap((c) => c.details ?? []);
    expect(sre!.additionalWork).toHaveLength(9);
    const allDetails = [...headliners, ...sre!.additionalWork!];
    expect(allDetails).toHaveLength(19);

    // Distinct marker phrases for each of the 19 bullets in docs/resume-source.md
    const bulletMarkers: RegExp[] = [
      /PR review pipeline.*under 3 s/i,
      /137 Terraform-managed resources/i,
      /40 manual hours per quarter/i,
      /4,900 diff lines/i,
      /90 CNI nodes.*25 relabeled namespaces.*347 validated HPAs/i,
      /VS Code Copilot extension.*OpenCode plugin/i,
      /jira-distill/i,
      /ArgoCD AppProjects/i,
      /Karpenter.*ENIConfig CRDs/i,
      /Cloud Composer DAG parsing latency/i,
      /disaster-recovery exercises.*RTO\/RPO/i,
      /EBS CSI.*gp3 StorageClasses.*cordon\/drain/i,
      /EKS Pod Identity/i,
      /3 hours to 15 minutes/i,
      /12×\/day.*ServiceNow/i,
      /FastMCP server.*Jenkins/i,
      /\$5K–\$15K.*48 GCP firewall rules/i,
      /Architected Barnacle.*nine platform repos/i,
      /E2BIG.*jq streaming/i,
    ];

    const headlinerBulletNumbers = [[18, 3, 19], [14, 5], [16, 1, 7, 6], [17]];
    for (const [index, bulletNumbers] of headlinerBulletNumbers.entries()) {
      const details = sre!.cards![index].details!;
      expect(details).toHaveLength(bulletNumbers.length);
      bulletNumbers.forEach((number, detailIndex) => {
        expect(details[detailIndex]).toMatch(bulletMarkers[number - 1]);
      });
    }

    for (const marker of bulletMarkers) {
      const matches = allDetails.filter((d) => marker.test(d));
      expect(matches, `Marker ${marker} should match exactly 1 detail`).toHaveLength(1);
    }
  });

  it('highlights four projects and keeps Claritas and smaller builds in the Also list', () => {
    const projects = sections.find((s) => s.id === 'projects');
    expect(projects).toBeDefined();
    expect(projects!.cards?.length).toBe(4);

    const expectedTitles = [
      'Connect',
      'A.R.I.A.',
      'Foodsafe',
      'Shadow Scrim',
    ];
    expect(projects!.cards!.map((c) => c.title)).toEqual(expectedTitles);

    for (const card of projects!.cards!) {
      expect(card.text.length).toBeLessThanOrEqual(90);
      expect(card.stat).toBeTruthy();
      expect(card.details?.length).toBeGreaterThan(0);
    }

    const smallerDetails = projects!.additionalWork!.join('\n');
    for (const name of [
      'Claritas Learning',
      'Megaminer',
      'EchoPlay',
      'Copyrighting in LLMs',
      'On Track',
      'Allergen Detection',
      'Movie Recommendation',
      'Neural Network from Scratch',
      'Weather Database',
    ]) {
      expect(smallerDetails).toContain(name);
    }

    expect(projects!.links?.length).toBeGreaterThan(0);
  });

  it('resolves every illustration and diagram without setting colors and keeps copy clean', () => {
    expect(owner.email).toBe('maanavdamaraju@gmail.com');
    const serialized = JSON.stringify(sections);
    expect(serialized).not.toMatch(/36-hour/i);
    expect(serialized).not.toMatch(/\b\d{3}[-.]\d{3}[-.]\d{4}\b/);

    for (const section of sections) {
      for (const card of section.cards ?? []) {
        const fn = illustrations[card.illustration];
        expect(typeof fn, `Missing illustration ${card.illustration}`).toBe('function');
        const svg = fn();
        expect(svg).toContain('viewBox="0 0 120 80"');
        const flareCount = (svg.match(/class="flare"/g) ?? []).length;
        expect(flareCount).toBeLessThanOrEqual(1);
      }

      const draw = diagrams[section.diagram];
      expect(typeof draw, `Missing diagram ${section.diagram}`).toBe('function');
      let setColor = false;
      const mockCtx = new Proxy(
        {
          save: vi.fn(),
          restore: vi.fn(),
          translate: vi.fn(),
          scale: vi.fn(),
          fillText: vi.fn(),
          beginPath: vi.fn(),
          closePath: vi.fn(),
          moveTo: vi.fn(),
          lineTo: vi.fn(),
          arc: vi.fn(),
          ellipse: vi.fn(),
          roundRect: vi.fn(),
          strokeRect: vi.fn(),
          fillRect: vi.fn(),
          quadraticCurveTo: vi.fn(),
          bezierCurveTo: vi.fn(),
          setLineDash: vi.fn(),
          stroke: vi.fn(),
          fill: vi.fn(),
          lineWidth: 1,
          lineCap: 'butt',
          lineJoin: 'miter',
        },
        {
          set(target, prop, value) {
            if (prop === 'fillStyle' || prop === 'strokeStyle') setColor = true;
            return Reflect.set(target, prop, value);
          },
        }
      ) as unknown as CanvasRenderingContext2D;

      draw(mockCtx, { x: 0, y: 0, w: 450, h: 450 });
      expect(setColor, `Diagram ${section.diagram} must not set fillStyle/strokeStyle`).toBe(false);
    }
  });
});
