export interface BulletCard {
  id: string;
  stat?: string;
  statLabel?: string;
  text: string;
  /** Tile heading. */
  title?: string;
  /** Full bullets, shown when the tile is expanded. */
  details?: string[];
}

export interface Section {
  /** Hash without '#'. */
  id: string;
  navGroup: 'home' | 'work' | 'contact' | 'about';
  eyebrow?: string;
  headline: string;
  subtitle: string;
  button?: { label: string; href: string };
  cards?: BulletCard[];
  /** `href: null` = link not published yet (rendered disabled). */
  links?: { label: string; href: string | null }[];
  /** Key into the diagram scenes registry. */
  diagram: string;
  /** Screen-reader description of the diagram. */
  diagramAlt: string;
}
