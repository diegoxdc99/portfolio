import { portfolio } from '@/data/portfolio'
import { cvFile, siteUrl } from '@/lib/site'
import { buildResume } from '@/lib/cv/resume'
import { printResume } from '@/lib/cv/text'

export const dynamic = 'force-static'

/** Summary for AI assistants, see llmstxt.org. Recruiters also ask them about candidates. */
export function GET(): Response {
  const { basics } = portfolio
  const text = [
    `# ${basics.name}`,
    `> ${basics.headline.en}, ${basics.location}. ${basics.pitch.en}`,
    [
      `- [CV as a web page](${siteUrl}/en/cv)`,
      `- [CV as PDF](${siteUrl}${cvFile('en')})`,
      `- [CV as JSON Resume](${siteUrl}/api/cv?lang=en)`,
      `- [Portfolio without 3D](${siteUrl}/en/quick)`,
      `- [Hoja de vida en español](${siteUrl}/es/cv)`,
    ].join('\n'),
    '## CV',
    printResume(buildResume('en'), 'en', false),
  ].join('\n\n')
  return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
