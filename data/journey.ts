import type { BilingualText, Language } from '@/types'

/** Text of the main page, the one with the wall of pins. */
const text = {
  hint: { es: 'Mueve el mouse y haz clic donde quieras', en: 'Move the mouse and click anywhere' },
  hintTouch: { es: 'Toca la pared', en: 'Touch the wall' },
  quick: { es: 'Versión rápida', en: 'Quick version' },
  full: { es: 'Versión interactiva', en: 'Interactive version' },
  rail: { es: 'Partes de la página', en: 'Parts of the page' },
  chargeStop: { es: 'Un solo cobro', en: 'A single charge' },
  chargeTitle: { es: 'Mi trabajo empieza cuando alguien toca Pagar', en: 'My work starts when someone taps Pay' },
  chargeBody: {
    es: 'Con una red lenta, un dedo impaciente repite el mismo cobro. Presiona varias veces: el servidor reconoce la compra y cobra una sola.',
    en: 'On a slow network, an impatient finger repeats the same charge. Press several times: the server recognizes the purchase and charges once.',
  },
  pay: { es: 'Pagar $24.900', en: 'Pay $24.90' },
  reset: { es: 'Nueva compra', en: 'New purchase' },
  jobsTitle: { es: 'Diez años detrás de la pantalla', en: 'Ten years behind the screen' },
  jobsBody: {
    es: 'Recursos humanos, asistentes virtuales, analítica, billeteras y streaming. En todos construí la parte que no se ve.',
    en: 'Human resources, virtual assistants, analytics, wallets and streaming. In all of them I built the part nobody sees.',
  },
  projectBody: {
    es: 'Un proyecto personal: un canal que explica cómo funcionan las cosas de la casa. Mi propio software produce los videos, con sus voces, física, animación 3D, sonido y subtítulos.',
    en: 'A personal project: a channel that explains how household things work. My own software produces the videos, with their voices, physics, 3D animation, sound and captions.',
  },
  clipHelp: { es: 'Elige un video para verlo en la pared', en: 'Pick a video to play it on the wall' },
  dosesBody: {
    es: 'Una aplicación web de código abierto para organizar la toma de medicamentos. Reúne varios tratamientos en un solo horario, muestra primero la próxima dosis y exporta todo a PDF o al calendario. Los datos no salen del navegador.',
    en: 'An open source web app to organize medication. It brings several treatments into one schedule, shows the next dose first and exports everything to PDF or to a calendar. The data never leaves the browser.',
  },
  dosesHelp: {
    es: 'En la pared, una semana con una dosis cada 8 horas. Presiona una para marcarla.',
    en: 'On the wall, a week with one dose every 8 hours. Press one to mark it.',
  },
  stackTitle: { es: 'Más de diez años, en orden', en: 'More than ten years, in order' },
  stackBody: {
    es: 'Empecé en 2016 con aplicaciones de escritorio y en 2018 pasé al backend en la nube. Las barras claras son lo que uso hoy.',
    en: 'I started in 2016 with desktop applications and moved to cloud backends in 2018. The light bars are what I use today.',
  },
  okTitle: { es: 'Llegaste. Todo respondió bien.', en: 'You made it. Everything responded.' },
} satisfies Record<string, BilingualText>

export type JourneyCopy = Record<keyof typeof text, string>

export function journeyCopy(lang: Language): JourneyCopy {
  return Object.fromEntries(Object.entries(text).map(([key, value]) => [key, value[lang]])) as JourneyCopy
}

/** "3 intentos, 1 cobro" */
export function chargeResult(attempts: number, lang: Language): string {
  if (lang === 'es') return `${attempts} ${attempts === 1 ? 'intento' : 'intentos'}, ${attempts ? '1 cobro' : 'sin cobros'}`
  return `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}, ${attempts ? '1 charge' : 'no charges'}`
}
