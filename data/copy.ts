import type { BilingualText, Language } from '@/types'

/** Interface text. Personal content lives in portfolio.ts. */
export const copy = {
  meta: {
    title: { es: 'Diego Meneses, ingeniero backend sénior', en: 'Diego Meneses, senior backend engineer' },
    description: {
      es: 'Portafolio de Diego Meneses. Microservicios, pagos y suscripciones con Node.js, NestJS, GCP y AWS. Más de 10 años desarrollando software, desde Colombia.',
      en: 'Portfolio of Diego Meneses. Microservices, payments and subscriptions with Node.js, NestJS, GCP and AWS. More than 10 years building software, from Colombia.',
    },
    cvTitle: { es: 'Hoja de vida de Diego Meneses', en: 'Diego Meneses, CV' },
  },
  nav: {
    label: { es: 'Principal', en: 'Main' },
    skip: { es: 'Saltar al contenido', en: 'Skip to content' },
    project: { es: 'Proyectos', en: 'Projects' },
    experience: { es: 'Experiencia', en: 'Experience' },
    stack: { es: 'Stack', en: 'Stack' },
    contact: { es: 'Contacto', en: 'Contact' },
    cv: { es: 'Hoja de vida', en: 'CV' },
    switchTo: { es: 'English', en: 'Español' },
  },
  hero: {
    cv: { es: 'Hoja de vida', en: 'CV' },
    photo: { es: 'Retrato de Diego Meneses', en: 'Portrait of Diego Meneses' },
    factsLabel: { es: 'Datos rápidos', en: 'Quick facts' },
  },
  project: {
    built: { es: 'Hecho con', en: 'Built with' },
    views: { es: 'vistas', en: 'views' },
    watch: { es: 'Ver en Instagram', en: 'Watch on Instagram' },
    channel: { es: 'Ver el canal', en: 'See the channel' },
    code: { es: 'Ver el código en GitHub', en: 'See the code on GitHub' },
    how: { es: 'Cómo pasa de idea a video', en: 'From idea to video' },
  },
  experience: {
    title: { es: 'Experiencia', en: 'Experience' },
    intro: {
      es: 'Cada sello tiene un pétalo por cada mes que he trabajado allí.',
      en: 'Each seal has one petal for every month I have worked there.',
    },
    months: { es: 'meses', en: 'months' },
    present: { es: 'hoy', en: 'today' },
  },
  stack: {
    title: { es: 'Con qué trabajo', en: 'What I work with' },
    intro: {
      es: 'Cuándo he usado cada tecnología en mis trabajos. Las bandas claras son lo que uso hoy.',
      en: 'When I have used each technology in my jobs. The light bands are what I use today.',
    },
    also: { es: 'También he trabajado con', en: 'I have also worked with' },
    career: { es: 'Experiencia', en: 'Experience' },
    year: { es: 'año', en: 'year' },
    years: { es: 'años', en: 'years' },
  },
  contact: {
    title: { es: 'Hablemos', en: 'Let’s talk' },
    body: {
      es: '¿Quieres conversar sobre backend, pagos o animación hecha con código? Escríbeme por LinkedIn.',
      en: 'Want to talk about backend, payments or animation made of code? Message me on LinkedIn.',
    },
    linkedin: { es: 'Escríbeme por LinkedIn', en: 'Message me on LinkedIn' },
  },
  practice: {
    title: { es: 'Cómo trabajo', en: 'How I work' },
  },
  notFound: {
    text: { es: 'Esta página no existe.', en: 'This page does not exist.' },
    home: { es: 'Ir al portafolio', en: 'Go to the portfolio' },
  },
  cv: {
    back: { es: 'Volver al portafolio', en: 'Back to portfolio' },
    download: { es: 'Descargar PDF', en: 'Download PDF' },
    experience: { es: 'Experiencia laboral', en: 'Work experience' },
    projects: { es: 'Proyectos personales', en: 'Personal projects' },
    skills: { es: 'Habilidades', en: 'Skills' },
    present: { es: 'Presente', en: 'Present' },
    education: { es: 'Formación', en: 'Education' },
    languages: { es: 'Idiomas', en: 'Languages' },
  },
} satisfies Record<string, Record<string, BilingualText>>

/** One group of texts in a single language. */
export type CopyGroup<K extends keyof typeof copy> = Record<keyof (typeof copy)[K], string>

export function pick<K extends keyof typeof copy>(group: K, lang: Language): CopyGroup<K> {
  const entries = Object.entries(copy[group]) as [string, BilingualText][]
  return Object.fromEntries(entries.map(([key, text]) => [key, text[lang]])) as CopyGroup<K>
}
