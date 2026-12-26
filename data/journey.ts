import type { BilingualText, Language } from '@/types'

/** Text of the main page, the one with the wall of pins. */
const text = {
  hint: { es: 'Mueve el mouse y haz clic donde quieras', en: 'Move the mouse and click anywhere' },
  hintTouch: { es: 'Toca la pared', en: 'Touch the wall' },
  hintTilt: { es: 'Inclina el teléfono o toca la pared', en: 'Tilt your phone or touch the wall' },
  quick: { es: 'Versión rápida', en: 'Quick version' },
  full: { es: 'Versión interactiva', en: 'Interactive version' },
  rail: { es: 'Partes de la página', en: 'Parts of the page' },
  menu: { es: 'Menú', en: 'Menu' },
  close: { es: 'Cerrar', en: 'Close' },
  missing: {
    es: 'Este navegador no puede dibujar la pared en 3D. La versión rápida tiene el mismo contenido.',
    en: 'This browser cannot draw the 3D wall. The quick version has the same content.',
  },
  projectBody: {
    es: 'Mi proyecto personal: un canal que explica cómo funcionan las cosas de la casa. Mi propio sistema, construido con ayuda de IA, arma los videos y los publica solo en varias redes, en español e inglés. Lo cuidan más de 3.000 pruebas automáticas.',
    en: 'My personal project: a channel that explains how household things work. My own system, built with the help of AI, makes the videos and publishes them by itself on several networks, in Spanish and English. More than 3,000 automated tests look after it.',
  },
  clipHelp: {
    es: 'Elige un video. Al lado se levanta su sonido.',
    en: 'Pick a video. Its sound rises next to it.',
  },
  dosesBody: {
    es: 'Mi proyecto de código abierto: una aplicación web que junta varios tratamientos en un solo horario y muestra primero la próxima dosis. Los datos no salen del navegador.',
    en: 'My open source project: a web app that brings several treatments into one schedule and shows the next dose first. The data never leaves the browser.',
  },
  dosesHelp: {
    es: 'Una semana, una dosis cada 8 horas. Presiona una para marcarla.',
    en: 'One week, one dose every 8 hours. Press one to mark it.',
  },
  stackTitle: { es: 'Más de diez años, en orden', en: 'More than ten years, in order' },
  stackBody: {
    es: 'Empecé en 2016 con aplicaciones de escritorio y en 2018 pasé al backend en la nube. Las barras claras son lo que uso hoy.',
    en: 'I started in 2016 with desktop applications and moved to cloud backends in 2018. The light bars are what I use today.',
  },
  okTitle: { es: 'Llegaste. Todo respondió bien.', en: 'You made it. Everything responded.' },
  source: { es: 'Código de esta página', en: 'Code of this page' },
  terminal: { es: 'Mi hoja de vida también responde en la terminal:', en: 'My CV also answers in the terminal:' },
  copied: { es: 'Copiado', en: 'Copied' },
} satisfies Record<string, BilingualText>

export type JourneyCopy = Record<keyof typeof text, string>

export function journeyCopy(lang: Language): JourneyCopy {
  return Object.fromEntries(Object.entries(text).map(([key, value]) => [key, value[lang]])) as JourneyCopy
}

/** Real time between the request of this visit and the first byte of its answer. */
export function responseTime(milliseconds: number, lang: Language): string {
  const time = Math.max(1, Math.round(milliseconds))
  return lang === 'es' ? `El servidor respondió tu visita en ${time} ms.` : `The server answered your visit in ${time} ms.`
}
