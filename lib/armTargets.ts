import type { BladeShape } from './armiger';
import { EXPERIENCES, PROJECTS } from './data';

/**
 * What each weapon in the contact scene's graveyard points at: a project or a role, named when the weapon is hovered
 * (tapped, on a phone) and jumped to when it is clicked. The page puts `id`s on the matching cards and rows with
 * `projectId` / `experienceId`, so this file and Portfolio.tsx agree on where each one is.
 *
 * There are sixteen weapons and ten entries (five projects, the sealed HEXMOIRE card and four roles), so the bigger
 * entries are pointed at by two weapons. Change ARM_POINTS to re-deal them; nothing else needs to move.
 */

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const projectId = (title: string) => `project-${slug(title)}`;
export const experienceId = (company: string) => `experience-${slug(company)}`;

/** The sealed card is not in PROJECTS (it has no description yet), but it is a place on the page. */
export const SEALED_PROJECT = 'HEXMOIRE';

export type ArmTarget = {
  kind: 'PROJECT' | 'EXPERIENCE';
  /** the project's title or the company's name */
  name: string;
  /** a line under the name: the role, or the first tags */
  detail: string;
  /** the element on the page to jump to */
  id: string;
};

function project(title: string): ArmTarget {
  if (title === SEALED_PROJECT) return { kind: 'PROJECT', name: title, detail: 'Sealed, opening soon', id: projectId(title) };
  const p = PROJECTS.find((x) => x.title === title);
  if (!p) throw new Error(`armTargets: no project called "${title}" in lib/data.ts`);
  return { kind: 'PROJECT', name: p.title, detail: p.tags.slice(0, 3).join(' · '), id: projectId(p.title) };
}

function experience(company: string): ArmTarget {
  const e = EXPERIENCES.find((x) => x.company === company);
  if (!e) throw new Error(`armTargets: no experience at "${company}" in lib/data.ts`);
  return { kind: 'EXPERIENCE', name: e.company, detail: e.role, id: experienceId(e.company) };
}

/** weapon -> where it leads. Each role leads from its ruler's Royal Arm in the Kings of Old (the Father, the Just, the Clever,
 * the Wise) plus one more; projects take the arms no ruler holds. The star is the constellation; the trident has three prongs like an
 * agent-to-agent marketplace; the katana is quick, like SIGHT's sub-200 ms; the wanderer heads off toward what is sealed. */
export const ARM_POINTS: Record<BladeShape, ArmTarget> = {
  father: experience('SONY PICTURES ENTERTAINMENT'),
  axe: experience('SONY PICTURES ENTERTAINMENT'),
  shield: experience('LEIDOS QTC MANAGEMENT'),
  mace: experience('LEIDOS QTC MANAGEMENT'),
  bow: experience('AERY LLC'),
  spear: experience('AERY LLC'),
  wise: experience('CALIFORNIA STATE UNIVERSITY, LOS ANGELES'),
  laptop: experience('CALIFORNIA STATE UNIVERSITY, LOS ANGELES'),
  mystic: project('VISIO MEMORIA'),
  sword: project('VISIO MEMORIA'),
  tall: project('END-TO-END DIFFERENTIABLE 3D RECONSTRUCTION'),
  scepter: project('END-TO-END DIFFERENTIABLE 3D RECONSTRUCTION'),
  trident: project('AGENT-BAY'),
  star: project('CONSTELLATION TRACKER'),
  katana: project('SIGHT'),
  wanderer: project(SEALED_PROJECT),
};
