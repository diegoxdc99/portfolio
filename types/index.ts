// ─── Language ─────────────────────────────────────────────────────────────────

export const LANGUAGES = ['es', 'en'] as const
export type Language = (typeof LANGUAGES)[number]
export type BilingualText = Record<Language, string>

export function isLanguage(value: string): value is Language {
  return (LANGUAGES as readonly string[]).includes(value)
}

/** Generic symbols, so the site never draws how a client's system is built. */
export type Emblem = 'play' | 'calendar' | 'card' | 'bars' | 'chat' | 'people'

// ─── Content ──────────────────────────────────────────────────────────────────

export interface Highlight {
  text: BilingualText
}

export interface ExperienceItem {
  id: string
  company: string
  position: BilingualText
  description: BilingualText
  /** Year and month, e.g. "2024-07". Year only when the month is unknown. */
  start: string
  /** null while the role is current. */
  end: string | null
  highlights: Highlight[]
  tech: string[]
  /** Month to count experience from when `start` has only a year. */
  countFrom?: string
  /** Symbol of the business. Roles without one only appear in the CV. */
  emblem?: Emblem
}

export interface TechCategory {
  id: string
  name: BilingualText
  keywords: string[]
}

export interface Education {
  institution: string
  degree: BilingualText
  start: string
  end: string
  note: BilingualText
}

export interface SocialLink {
  id: 'linkedin' | 'github'
  network: string
  username: string
  href: string
}

export interface ProjectClip {
  /** File name in public/project, without extension. */
  id: string
  title: BilingualText
  href: string
  /** Views on Instagram when the content was last updated. */
  views: number
}

export interface ProjectStep {
  title: BilingualText
  text: BilingualText
}

export interface Project {
  name: string
  tagline: BilingualText
  description: BilingualText
  status: BilingualText
  href: string
  tech: string[]
  clips: ProjectClip[]
  steps: ProjectStep[]
}

export interface Practice {
  id: string
  title: BilingualText
  text: BilingualText
}

export interface PortfolioData {
  basics: {
    name: string
    shortName: string
    headline: BilingualText
    pitch: BilingualText
    location: string
    timeZone: string
    avatarUrl: string
    /** The same photo enlarged by a model. Only for effects: it made up small details, like the glasses. */
    avatarLargeUrl: string
    /** Depth map of the same photo, white is near. */
    avatarDepthUrl: string
  }
  /** Quick facts for someone with ten seconds to decide. */
  facts: { label: BilingualText; value: BilingualText }[]
  summary: BilingualText
  project: Project
  practices: Practice[]
  experience: ExperienceItem[]
  techStack: TechCategory[]
  education: Education[]
  social: SocialLink[]
}
