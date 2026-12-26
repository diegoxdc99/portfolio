import { copy, techName } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { siteUrl } from '@/lib/site'
import { buildSkills } from '@/lib/stack'
import type { Language } from '@/types'

const SCHEMA = 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json'

/** The same CV as the page, in the JSON Resume standard that other tools understand. */
export function buildResume(lang: Language) {
  const { basics, summary, experience, education, project, openSource, social } = portfolio

  return {
    $schema: SCHEMA,
    basics: {
      name: basics.name,
      label: basics.headline[lang],
      url: `${siteUrl}/${lang}`,
      summary: summary[lang],
      location: { countryCode: 'CO' },
      profiles: social.map(({ network, username, href }) => ({ network, username, url: href })),
    },
    work: [...experience].reverse().map(({ company, position, description, start, end, highlights, tech }) => ({
      name: company,
      position: position[lang],
      startDate: start,
      // The standard leaves it out while the job is current.
      ...(end && { endDate: end }),
      summary: description[lang],
      highlights: highlights.map(({ text }) => text[lang]),
      keywords: tech.map((name) => techName(name, lang)),
    })),
    projects: [project, openSource].map(({ name, href, description, tech }) => ({
      name,
      url: href,
      description: description[lang],
      ...(tech.length > 0 && { keywords: tech }),
    })),
    skills: buildSkills(lang).map(({ name, skills }) => ({
      name,
      keywords: skills.map((skill) => (skill.time ? `${skill.name} (${skill.time})` : skill.name)),
    })),
    education: education.map(({ institution, degree, start, end, note }) => ({
      institution,
      area: degree[lang],
      startDate: start,
      endDate: end,
      summary: note[lang],
    })),
    languages: portfolio.languages.map(({ language, fluency }) => ({ language: language[lang], fluency: fluency[lang] })),
    meta: { canonical: `${siteUrl}/api/cv?lang=${lang}`, version: 'v1.0.0', language: lang },
  }
}

export type Resume = ReturnType<typeof buildResume>

/** Titles of the CV, shared by every format. */
export const resumeTitles = (lang: Language) => ({
  work: copy.cv.experience[lang],
  projects: copy.cv.projects[lang],
  skills: copy.cv.skills[lang],
  education: copy.cv.education[lang],
  languages: copy.cv.languages[lang],
  present: copy.cv.present[lang],
})
