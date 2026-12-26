import type { Language } from '@/types'
import { formatNumericMonth } from '@/lib/dates'
import { resumeTitles, type Resume } from './resume'

/** Characters per line. The classic size of a terminal, minus a margin. */
const WIDTH = 78

/** Breaks a text into lines, with every line after the first one under the text and not under the mark. */
export function wrap(text: string, mark = '', width = WIDTH): string {
  const margin = ' '.repeat(mark.length)
  const lines: string[] = []
  let line = mark
  for (const word of text.split(/\s+/)) {
    const isStart = line === mark || line === margin
    if (!isStart && line.length + 1 + word.length > width) {
      lines.push(line)
      line = margin + word
    } else {
      line += isStart ? word : ` ${word}`
    }
  }
  return [...lines, line].join('\n')
}

/** Styles that a terminal understands. Without color they add nothing. */
const styles = (hasColor: boolean) => {
  const paint = (code: string) => (text: string) =>
    hasColor ? text.replace(/[^\n]+/g, (line) => `\x1b[${code}m${line}\x1b[0m`) : text
  return { strong: paint('1'), amber: paint('38;5;214'), quiet: paint('2') }
}

/** The CV as plain text, for people who live in a terminal. */
export function printResume(resume: Resume, lang: Language, hasColor: boolean): string {
  const { strong, amber, quiet } = styles(hasColor)
  const titles = resumeTitles(lang)
  const { basics, work, projects, skills, education, languages } = resume
  const section = (title: string, blocks: string[]) => [`${strong(amber(title))}`, ...blocks].join('\n\n')
  const range = (start: string, end?: string) => `${formatNumericMonth(start)} - ${end ? formatNumericMonth(end) : titles.present}`

  return [
    [strong(basics.name), basics.label, ...basics.profiles.map(({ url }) => quiet(url)), quiet(basics.url)].join('\n'),
    wrap(basics.summary),
    section(
      titles.work,
      work.map(({ name, position, startDate, endDate, summary, highlights, keywords }) =>
        [
          strong(wrap(`${position}, ${name}`)),
          quiet(range(startDate, endDate)),
          wrap(summary),
          ...highlights.map((text) => wrap(text, '  - ')),
          ...(keywords.length ? [quiet(wrap(keywords.join(', ')))] : []),
        ].join('\n'),
      ),
    ),
    section(
      titles.projects,
      projects.map(({ name, url, description, keywords }) =>
        [strong(name), quiet(url), wrap(description), ...(keywords ? [quiet(wrap(keywords.join(', ')))] : [])].join('\n'),
      ),
    ),
    section(titles.skills, [skills.map(({ name, keywords }) => wrap(`${name}: ${keywords.join(', ')}`)).join('\n')]),
    section(
      titles.education,
      education.map(({ institution, area, startDate, endDate, summary }) =>
        [strong(wrap(`${area}, ${institution}`)), quiet(range(startDate, endDate)), wrap(summary)].join('\n'),
      ),
    ),
    section(titles.languages, [languages.map(({ language, fluency }) => `${language}: ${fluency}`).join('\n')]),
  ].join('\n\n')
}
