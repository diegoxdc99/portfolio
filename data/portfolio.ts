import type { PortfolioData } from '@/types'

/** Personal content. Experience goes from oldest to newest. */
export const portfolio: PortfolioData = {
  basics: {
    name: 'Diego Alberto Meneses Tamayo',
    shortName: 'Diego Meneses',
    headline: { es: 'Ingeniero backend sénior', en: 'Senior backend engineer' },
    pitch: {
      es: 'Diseño y construyo microservicios en la nube con Node.js y NestJS. Hoy trabajo en los cobros y las suscripciones de un servicio de streaming de gran escala.',
      en: 'I design and build cloud microservices with Node.js and NestJS. Today I work on billing and subscriptions for a large-scale streaming service.',
    },
    location: 'Colombia',
    website: 'https://diegomeneses.dev',
    timeZone: 'America/Bogota',
    avatarUrl: '/avatar.jpg',
    avatarLargeUrl: '/avatar.webp',
    avatarDepthUrl: '/avatar-depth.webp',
  },

  facts: [
    {
      id: 'now',
      label: { es: 'Ahora', en: 'Now' },
      value: { es: 'Ingeniero backend sénior en Globant', en: 'Senior backend engineer at Globant' },
    },
    {
      id: 'experience',
      label: { es: 'Experiencia', en: 'Experience' },
      value: { es: 'Más de 10 años desarrollando software', en: 'More than 10 years building software' },
    },
    {
      id: 'focus',
      label: { es: 'Especialidad', en: 'Focus' },
      value: { es: 'Pagos, suscripciones y microservicios', en: 'Payments, subscriptions and microservices' },
    },
    {
      id: 'stack',
      label: { es: 'Stack', en: 'Stack' },
      value: { es: 'Node.js, NestJS, TypeScript', en: 'Node.js, NestJS, TypeScript' },
    },
    {
      id: 'cloud',
      label: { es: 'Nube', en: 'Cloud' },
      value: { es: 'Google Cloud, AWS y Docker', en: 'Google Cloud, AWS and Docker' },
    },
    {
      id: 'education',
      label: { es: 'Formación', en: 'Education' },
      value: { es: 'Ingeniería Informática, con honores', en: 'Computer Engineering, with honors' },
    },
  ],

  project: {
    name: 'DespieceTech',
    href: 'https://www.instagram.com/despiecetech/',
    tagline: {
      es: 'Un estudio de animación hecho con código',
      en: 'An animation studio made of code',
    },
    description: {
      es: 'Es un proyecto personal: un canal que explica cómo funcionan las cosas de la casa, con videos que produce mi propio software. El sistema se encarga de las voces, la física, la animación 3D, el sonido y los subtítulos. Empezó en noviembre de 2026 y uno de sus videos ya suma 2,9 millones de vistas.',
      en: 'It is a personal project: a channel that explains how household things work, with videos produced by my own software. The system handles voices, physics, 3D animation, sound and captions. It started in November 2026 and one of its videos already has 2.9 million views.',
    },
    status: { es: 'En desarrollo, código privado', en: 'In progress, private code' },
    tech: ['Python', 'JavaScript', 'three.js', 'Rapier', 'FFmpeg', 'Playwright', 'ElevenLabs', 'Whisper'],
    // Published reels only. Views read from the profile on 2026-12-23.
    clips: [
      {
        id: 'outlet',
        title: { es: 'La tercera pata del enchufe', en: 'The third prong of a plug' },
        href: 'https://www.instagram.com/despiecetech/reel/DgETASiiE7n/',
        views: 2_900_000,
      },
      {
        id: 'gas',
        title: { es: 'La pipeta acostada', en: 'The gas cylinder on its side' },
        href: 'https://www.instagram.com/despiecetech/reel/DhRSnglARww/',
        views: 82_600,
      },
      {
        id: 'tape',
        title: { es: 'La punta floja del metro', en: 'The loose tape measure tip' },
        href: 'https://www.instagram.com/despiecetech/reel/DhJQKrsv3p-/',
        views: 68_800,
      },
      {
        id: 'bit',
        title: { es: 'La punta de impacto', en: 'The impact driver bit' },
        href: 'https://www.instagram.com/despiecetech/reel/DhLV65HpCC1/',
        views: 11_700,
      },
      {
        id: 'phone',
        title: { es: 'La pantalla rayada', en: 'The scratched phone screen' },
        href: 'https://www.instagram.com/despiecetech/reel/DhPAwx1tWuV/',
        views: 7_279,
      },
      {
        id: 'lights',
        title: { es: 'Las luces enredadas', en: 'The tangled string lights' },
        href: 'https://www.instagram.com/despiecetech/reel/DhQrjLhxK5-/',
        views: 2_543,
      },
    ],
    steps: [
      {
        title: { es: 'Idea y guion', en: 'Idea and script' },
        text: {
          es: 'Un banco de ideas filtra los temas y cada dato se verifica antes de escribir.',
          en: 'An idea pool screens the topics and every claim is checked before writing.',
        },
      },
      {
        title: { es: 'Voces', en: 'Voices' },
        text: {
          es: 'Genera varias tomas y el reconocimiento de voz ayuda a elegir la mejor.',
          en: 'It generates several takes and speech recognition helps pick the best one.',
        },
      },
      {
        title: { es: 'Física', en: 'Physics' },
        text: {
          es: 'Simula caídas y golpes. Cada contacto mueve la cámara y ubica su sonido.',
          en: 'It simulates falls and hits. Every contact moves the camera and places its sound.',
        },
      },
      {
        title: { es: 'Render', en: 'Render' },
        text: {
          es: 'three.js dibuja cada cuadro. Un borrador de 50 segundos sale en unos 20.',
          en: 'three.js draws every frame. A 50-second draft takes about 20 seconds.',
        },
      },
      {
        title: { es: 'Control', en: 'Control' },
        text: {
          es: 'Más de 170 pruebas automáticas, costos por episodio y aprobación humana.',
          en: 'More than 170 automated tests, costs per episode and human approval.',
        },
      },
    ],
  },

  openSource: {
    name: 'MedSchedule',
    href: 'https://github.com/diegoxdc99/MedSchedule',
    description: {
      es: 'Aplicación web de código abierto para organizar la toma de medicamentos. Reúne varios tratamientos en un solo horario, muestra primero la próxima dosis, registra las que ya se tomaron y exporta todo a PDF o al calendario. Los datos no salen del navegador. Exige un 95 % de cobertura de líneas en sus pruebas y se publica como imagen de Docker.',
      en: 'An open source web app to organize medication. It brings several treatments into one schedule, shows the next dose first, tracks the ones already taken and exports everything to PDF or to a calendar. The data never leaves the browser. Its tests require 95% line coverage and it is published as a Docker image.',
    },
    shotAlt: {
      es: 'MedSchedule con tres medicamentos, la próxima dosis y las dosis del día',
      en: 'MedSchedule with three medications, the next dose and the doses of the day',
    },
    tech: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Vitest', 'Docker', 'GitHub Actions'],
  },

  practices: [
    {
      id: 'tests',
      title: { es: '100 % de cobertura', en: '100% coverage' },
      text: {
        es: 'Es la regla en los servicios de cobro que mantengo, con Jest y Vitest.',
        en: 'That is the rule in the billing services I maintain, with Jest and Vitest.',
      },
    },
    {
      id: 'mentoring',
      title: { es: 'También enseño', en: 'I also teach' },
      text: {
        es: 'Fui entrenador interno de Node.js en Wolox y auxiliar de docencia en la universidad.',
        en: 'I was an internal Node.js trainer at Wolox and a teaching assistant at university.',
      },
    },
    {
      id: 'observability',
      title: { es: 'Observabilidad con IA', en: 'Observability with AI' },
      text: {
        es: 'Desarrollo herramientas que usan IA para entender qué pasa en producción.',
        en: 'I build tools that use AI to understand what is going on in production.',
      },
    },
  ],

  summary: {
    es: 'Más de 10 años desarrollando software. Desde 2018 diseño y construyo backend en la nube (AWS y GCP) con Node.js y, desde 2019, con NestJS, sobre PostgreSQL, MongoDB y Redis. También desarrollo herramientas de observabilidad apoyadas en IA y soy referente técnico en mis equipos: escribo código sólido y acompaño a otras personas a hacerlo.',
    en: 'More than 10 years building software. Since 2018 I have designed and built cloud backends (AWS and GCP) with Node.js and, since 2019, with NestJS, on PostgreSQL, MongoDB and Redis. I also build AI-assisted observability tools and act as a technical reference on my teams: I write solid code and help others do the same.',
  },

  experience: [
    {
      id: 'politecnico',
      company: 'Politécnico Colombiano Jaime Isaza Cadavid',
      position: { es: 'Auxiliar de docencia', en: 'Teaching assistant' },
      description: {
        es: 'Tutoría de la asignatura Ingeniería de Requisitos.',
        en: 'Tutoring for the Requirements Engineering course.',
      },
      start: '2015-08',
      end: '2015-12',
      highlights: [
        {
          text: {
            es: 'Acompañé a estudiantes y colaboré en la planificación de clases y el material didáctico.',
            en: 'Supported students and helped plan classes and teaching material.',
          },
        },
      ],
      tech: [],
    },
    {
      id: 'ilimitada',
      company: 'ilimitada',
      position: { es: 'Analista programador', en: 'Programmer analyst' },
      description: {
        es: 'Aplicaciones de escritorio para recursos humanos.',
        en: 'Desktop applications for human resources.',
      },
      start: '2016-05',
      end: '2018-04',
      highlights: [
        {
          text: {
            es: 'Lideré la estrategia técnica y el desarrollo de las aplicaciones de recursos humanos.',
            en: 'Led the technical strategy and development of the HR applications.',
          },
        },
        {
          text: {
            es: 'Llevé el ciclo de vida completo del software interno, de la idea al mantenimiento.',
            en: 'Owned the full lifecycle of internal software, from idea to maintenance.',
          },
        },
        {
          text: {
            es: 'Por mi cuenta estudié y practiqué JavaScript y desarrollo web para pasar a tecnologías más modernas.',
            en: 'On my own, studied and practiced JavaScript and web development to move to more modern technologies.',
          },
        },
      ],
      tech: [],
      emblem: 'people',
    },
    {
      id: 'pragma',
      company: 'Pragma',
      position: { es: 'Desarrollador de software', en: 'Software developer' },
      description: {
        es: 'Plataforma para orquestar asistentes virtuales en AWS.',
        en: 'A platform to orchestrate virtual assistants on AWS.',
      },
      start: '2018-05',
      end: '2019-11',
      highlights: [
        {
          text: {
            es: 'Desarrollé los servicios que orquestan y administran los asistentes sobre infraestructura escalable.',
            en: 'Built the services that orchestrate and manage the assistants on scalable infrastructure.',
          },
        },
        {
          text: {
            es: 'Construí el panel de administración en Angular, con configuración y reportes.',
            en: 'Built the Angular admin panel, with configuration and reports.',
          },
        },
      ],
      tech: ['Node.js', 'AWS', 'Serverless', 'Microservices', 'MongoDB', 'SQL', 'Angular', 'JavaScript'],
      emblem: 'chat',
    },
    {
      id: 'sophos',
      company: 'Sophos Solutions',
      position: { es: 'Analista de sistemas', en: 'System analyst' },
      description: {
        es: 'Analítica de negocio sobre un clúster de Elasticsearch.',
        en: 'Business analytics on top of an Elasticsearch cluster.',
      },
      start: '2019-11',
      end: '2021-02',
      highlights: [
        {
          text: {
            es: 'Servicios en Node.js que consultan el clúster y exponen las métricas del negocio.',
            en: 'Node.js services that query the cluster and expose business metrics.',
          },
        },
        {
          text: {
            es: 'Control de cuentas, autenticación y gestión de usuarios.',
            en: 'Account control, authentication and user management.',
          },
        },
        {
          text: {
            es: 'La interfaz en Angular para leer esa información con claridad.',
            en: 'The Angular interface that makes that information easy to read.',
          },
        },
      ],
      tech: ['Node.js', 'NestJS', 'TypeScript', 'AWS', 'Serverless', 'Microservices', 'MongoDB', 'Elasticsearch', 'Angular'],
      emblem: 'bars',
    },
    {
      id: 'wolox',
      company: 'Wolox (Accenture)',
      position: { es: 'Desarrollador de software', en: 'Software developer' },
      description: {
        es: 'Una billetera digital en Argentina y una plataforma de compra y venta de vehículos.',
        en: 'A digital wallet in Argentina and a platform to buy and sell vehicles.',
      },
      start: '2021-02',
      end: '2022-04',
      highlights: [
        {
          text: {
            es: 'Backend de la billetera, integrado con varios bancos y cuidando la consistencia de cada transacción.',
            en: 'Wallet backend, integrated with several banks and careful with the consistency of every transaction.',
          },
        },
        {
          text: {
            es: 'Sincronización de inventario y clientes con Salesforce, en ambos sentidos.',
            en: 'Two-way sync of inventory and customers with Salesforce.',
          },
        },
        {
          text: {
            es: 'Entrenador interno de Node.js: TypeScript, pruebas con Jest y arquitecturas con Docker y AWS.',
            en: 'Internal Node.js trainer: TypeScript, testing with Jest, and Docker and AWS architectures.',
          },
        },
      ],
      tech: ['Node.js', 'NestJS', 'TypeScript', 'GraphQL', 'Express', 'MongoDB', 'SQL', 'PostgreSQL', 'Docker', 'AWS', 'Serverless', 'Microservices', 'Salesforce', 'Jest'],
      emblem: 'card',
    },
    {
      id: 'globant-ssr',
      company: 'Globant',
      position: { es: 'Desarrollador Node.js semisénior', en: 'Semi-senior Node.js developer' },
      description: {
        es: 'Facturación y suscripciones para una plataforma de streaming.',
        en: 'Billing and subscriptions for a streaming platform.',
      },
      start: '2022-03',
      end: '2024-07',
      highlights: [
        {
          text: {
            es: 'Microservicios de facturación y gestión de suscripciones.',
            en: 'Microservices for billing and subscription management.',
          },
        },
        {
          text: {
            es: 'Mantenimiento y mejora continua de los servicios existentes.',
            en: 'Maintenance and steady improvement of the existing services.',
          },
        },
      ],
      tech: ['NestJS', 'TypeScript', 'Node.js', 'MongoDB', 'GCP', 'Serverless', 'Jest', 'Microservices'],
      emblem: 'calendar',
    },
    {
      id: 'globant-sr',
      company: 'Globant',
      position: { es: 'Ingeniero backend sénior (Node.js)', en: 'Senior backend engineer (Node.js)' },
      description: {
        es: 'La monetización de un servicio de streaming de gran escala.',
        en: 'Monetization for a large-scale streaming service.',
      },
      start: '2024-07',
      end: null,
      highlights: [
        {
          text: {
            es: 'Diseño y desarrollo desde cero de nuevos microservicios en NestJS, desplegados en Google Cloud.',
            en: 'Design and development of new NestJS microservices from scratch, deployed on Google Cloud.',
          },
        },
        {
          text: {
            es: 'Funcionalidades nuevas para el pago y la gestión de suscripciones.',
            en: 'New features to pay for and manage subscriptions.',
          },
        },
        {
          text: {
            es: 'Integraciones con servicios de terceros.',
            en: 'Integrations with third-party services.',
          },
        },
        {
          text: {
            es: 'Evolución de los servicios de cobro, con 100 % de cobertura de pruebas como regla.',
            en: 'Ongoing work on the billing services, with 100% test coverage as the rule.',
          },
        },
      ],
      tech: ['NestJS', 'TypeScript', 'Node.js', 'MongoDB', 'Redis', 'GCP', 'Serverless', 'Jest', 'Vitest', 'Microservices'],
      emblem: 'play',
    },
  ],

  techStack: [
    {
      id: 'backend',
      name: { es: 'Backend', en: 'Backend' },
      keywords: ['Node.js', 'TypeScript', 'NestJS', 'Express', 'GraphQL', 'Microservices'],
    },
    {
      id: 'cloud',
      name: { es: 'Nube y entrega', en: 'Cloud and delivery' },
      keywords: ['GCP', 'AWS', 'Docker', 'Serverless', 'CI/CD'],
    },
    {
      id: 'data',
      name: { es: 'Datos', en: 'Data' },
      keywords: ['MongoDB', 'SQL', 'PostgreSQL', 'Redis', 'Elasticsearch'],
    },
    {
      id: 'quality',
      name: { es: 'Pruebas e integraciones', en: 'Testing and integrations' },
      keywords: ['Jest', 'Vitest', 'Salesforce'],
    },
  ],

  education: [
    {
      institution: 'Politécnico Colombiano Jaime Isaza Cadavid',
      degree: { es: 'Ingeniería Informática', en: 'Computer Engineering' },
      start: '2010',
      end: '2015',
      note: {
        es: 'Graduado con honores, mejor promedio de la promoción.',
        en: 'Graduated with honors, highest grade average of the class.',
      },
    },
  ],

  languages: { es: 'Español nativo, inglés intermedio', en: 'Native Spanish, intermediate English' },

  social: [
    {
      id: 'linkedin',
      network: 'LinkedIn',
      username: 'diegomenesest',
      href: 'https://www.linkedin.com/in/diegomenesest/',
    },
    { id: 'github', network: 'GitHub', username: 'diegoxdc99', href: 'https://github.com/diegoxdc99' },
  ],
}
