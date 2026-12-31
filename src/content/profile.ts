export const profile = {
  name: 'Sebastian Villarreal',
  role: 'Desarrollador de software full-stack',
  summary:
    'Desarrollo productos completos de principio a fin, desde APIs con Spring Boot hasta clientes en React y Flutter. Actualmente construyo Construx, una plataforma SaaS para empresas constructoras.',
  about: [
    'Llevo más de 2 años construyendo aplicaciones web y móviles que resuelven problemas reales, y me importan la arquitectura limpia y la calidad por encima de los atajos.',
    'Soy cofundador y desarrollador de toda la plataforma de Construx. También hago sitios web para negocios y apps móviles y de escritorio.',
    'Estudio Ingeniería en Sistemas Computacionales y termino en julio de 2027.',
  ],
  /** The same as the dreams of Sansón, in content/sanson.ts. */
  hobbies: 'Voy al gimnasio, salgo en bici, casi siempre estoy estudiando algo nuevo y descanso con una buena serie.',
  languages: [
    { name: 'Español', level: 'Nativo' },
    { name: 'Inglés', level: 'Intermedio-avanzado (B2)' },
  ],
}

export const cvs = [
  { label: 'CV en español', short: 'Español', href: '/cv/Sebastian-Villarreal-CV-ES.pdf' },
  { label: 'CV en inglés', short: 'Inglés', href: '/cv/Sebastian-Villarreal-CV-EN.pdf' },
]

const email = 'sebastianvh86@gmail.com'
const whatsAppNumber = '526741178755'
const whatsAppMessage = 'Hola Sebastian, vi tu portfolio y me gustaría platicar contigo.'

export const contacts = {
  email: { label: 'Correo', value: email, href: `mailto:${email}` },
  others: [
    { label: 'LinkedIn', value: 'linkedin.com/in/sebastianvil', href: 'https://www.linkedin.com/in/sebastianvil' },
    { label: 'GitHub', value: 'github.com/SebastianVi1', href: 'https://github.com/SebastianVi1' },
    {
      label: 'WhatsApp',
      value: '+52 674 117 8755',
      href: `https://wa.me/${whatsAppNumber}?text=${encodeURIComponent(whatsAppMessage)}`,
    },
  ],
}
