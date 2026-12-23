interface Dialog {
  /** Name of the character, shown in its bubble. */
  speaker: string
  /**
   * One line for each part of the page, in the same order as the `parts` of its Panel. Keep them under 130 characters.
   * The home page has no parts: its lines are the introduction, and the map follows.
   */
  lines: string[]
}

/** What each character says on its island, by route path. A page without a dialog shows its sheet at once. */
export const dialogs: Partial<Record<string, Dialog>> = {
  '/': {
    speaker: 'El farero',
    lines: [
      '¡Hola! Te doy la bienvenida al archipiélago de Sebastian Villarreal. Yo soy el farero.',
      'Sebastian es desarrollador full-stack: crea productos completos, desde la API hasta la web y la app móvil.',
      'Cada isla cuenta una parte de su trabajo y tiene su propio guía. Elige una en el mapa. ¡Buen viaje!',
    ],
  },
  '/sobre-mi': {
    speaker: 'Sebas',
    lines: [
      '¡Hola! Soy Sebastian. Llevo más de dos años creando aplicaciones web y móviles, y soy cofundador de Construx.',
      'Hablo español e inglés, así que podemos platicar en el que prefieras.',
      '¿Buscas la versión corta? Aquí tienes mi currículum en una página.',
    ],
  },
  '/habilidades': {
    speaker: 'Brasa',
    // Each line names the badges that the volcano throws out with it, in the order of skillBadges.ts.
    lines: [
      '¡Hola! Soy Brasa. En este volcán Sebastian forja sus programas con Java, TypeScript, JavaScript, Python y Dart.',
      'Para el backend usa Spring Boot, Spring Security y Django, con accesos por JWT y pruebas en JUnit 5.',
      'Lo que sí se ve lo hace con React, Vite, Astro y Tailwind CSS, y las apps móviles con Flutter.',
      'Y para mantener todo encendido usa PostgreSQL, Docker, Git, GitHub y Linux.',
    ],
  },
  '/experiencia': {
    speaker: 'Cima',
    lines: [
      '¡Hola! Soy Cima. La subida más alta de Sebastian es Construx, un SaaS que cofundó y desarrolla.',
      'Mientras sube, también estudia: termina su ingeniería en sistemas en julio de 2027.',
      'Y estas son las banderas que ha dejado en el camino: concursos, cursos y una certificación.',
    ],
  },
  '/proyectos': {
    speaker: 'Tuerca',
    lines: [
      '¡Bip, bip! Soy Tuerca. La obra más grande de esta isla es Construx, un software para administrar construcciones.',
      'Sebastian también armó el sitio de un cliente, una plataforma de películas y una app de bienestar.',
      'Y en el taller hay más: un sitio con un edificio en 3D y dos apps de código abierto, para Mac y para Windows.',
    ],
  },
  '/contacto': {
    speaker: 'Pico',
    lines: [
      '¡Hola! Soy Pico y llevo los mensajes. ¿Buscas un desarrollador o tienes un proyecto? Escríbele a Sebastian.',
      '¿Prefieres otro camino? También está en LinkedIn, GitHub y WhatsApp.',
      'Y antes de zarpar, llévate su currículum.',
    ],
  },
}
