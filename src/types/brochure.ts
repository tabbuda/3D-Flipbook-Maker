export type BrochureFoldType =
  | 'no-fold'
  | 'bi-fold'
  | 'tri-fold'
  | 'open-gate-fold'
  | 'closed-gate-fold'
  | 'barrel-fold'
  | 'z-fold'
  | 'double-parallel-fold'
  | 'accordion-fold'
  | 'half-and-half-fold'
  | 'half-and-trifold';

export type BrochurePanelStyle =
  | 'cover-diagonal'
  | 'cover-bold'
  | 'geometric-split'
  | 'editorial-clean'
  | 'dark-accent'
  | 'service-grid'
  | 'minimal-card';

export interface BrochureBullet {
  title: string;
  body: string;
}

export interface BrochurePanelContent {
  id: string;
  roleLabel: string;
  kicker?: string;
  heading: string;
  subheading?: string;
  body: string;
  bullets?: BrochureBullet[];
  imageUrl?: string;
  imagePosition?: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  footerText?: string;
  style: BrochurePanelStyle;
}

export interface BrochurePreset {
  id: string;
  name: string;
  subtitle: string;
  foldType: BrochureFoldType;
  category: 'corporate' | 'product' | 'hospitality' | 'travel' | 'events';
  primaryAccent: string;
  secondaryColor: string;
  paperColor: string;
  /** Front / outside face panels ordered left-to-right when sheet is laid flat */
  outsidePanels: BrochurePanelContent[];
  /** Back / inside face panels ordered left-to-right when sheet is laid flat */
  insidePanels: BrochurePanelContent[];
}

export interface BrochureFoldSpec {
  id: BrochureFoldType;
  name: string;
  shortName: string;
  panelCount: number;
  summary: string;
  flatAspect: string;
  recommendedUse: string;
  creaseCount: number;
}
