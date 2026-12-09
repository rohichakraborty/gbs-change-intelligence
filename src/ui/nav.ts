// Workflow navigation: phases, page order and page numbers. Single source for
// the left rail, the page header eyebrow, the top bar and Previous/Next.
import type { ViewId } from '../store/store';

export interface Phase { id: 'setup' | 'deliver'; num: number; label: string; short: string; hint: string }
export const PHASES: Phase[] = [
  { id: 'setup', num: 1, label: 'Identify & Project Setup', short: 'Identify & setup', hint: 'Set up the engagement, identify the changes and the stakeholders.' },
  { id: 'deliver', num: 2, label: 'Deliverables', short: 'Deliverables', hint: 'Client deliverables, built from the setup: impact assessment through communication materials.' },
];

export interface Page { id: ViewId; label: string; phase: Phase['id']; group?: string }
/** Workflow pages in order. Page numbers (1/N) follow this order. */
export const PAGES: Page[] = [
  { id: 'engagement-setup', label: 'Engagement Setup', phase: 'setup' },
  { id: 'change-identification', label: 'Change Identification', phase: 'setup' },
  { id: 'stakeholder-register', label: 'Stakeholder Register', phase: 'setup' },
  { id: 'impact-assessment', label: 'Impact Assessment', phase: 'deliver', group: 'Assess impact' },
  { id: 'milestone-planner', label: 'Milestone Planner', phase: 'deliver', group: 'Plan who & when' },
  { id: 'audience-matrix', label: 'Audience Matrix', phase: 'deliver', group: 'Plan who & when' },
  { id: 'communicator-framework', label: 'Communicator Framework', phase: 'deliver', group: 'Plan who & when' },
  { id: 'communicator-matrix', label: 'Communicator Matrix', phase: 'deliver', group: 'Plan who & when' },
  { id: 'messaging-strategy', label: 'Messaging Strategy', phase: 'deliver', group: 'Plan what & how' },
  { id: 'communication-channels', label: 'Communication Channels', phase: 'deliver', group: 'Plan what & how' },
  { id: 'channel-matrix', label: 'Channel Matrix', phase: 'deliver', group: 'Plan what & how' },
  { id: 'communication-plan', label: 'Communication Plan', phase: 'deliver', group: 'Produce' },
  { id: 'artifact-studio', label: 'Artifact Studio', phase: 'deliver', group: 'Produce' },
];

export interface PagePosition { page: Page; index: number; total: number; phase: Phase; phaseIndex: number; phaseTotal: number; prev: Page | null; next: Page | null }

export function pagePosition(view: ViewId): PagePosition | null {
  const index = PAGES.findIndex((p) => p.id === view);
  if (index < 0) return null;
  const page = PAGES[index];
  const phase = PHASES.find((p) => p.id === page.phase)!;
  const inPhase = PAGES.filter((p) => p.phase === page.phase);
  return { page, index: index + 1, total: PAGES.length, phase, phaseIndex: inPhase.indexOf(page) + 1, phaseTotal: inPhase.length, prev: PAGES[index - 1] ?? null, next: PAGES[index + 1] ?? null };
}
