interface Flag {
  /** The line of Cima that plants it, from 0. */
  line: number
  /** What Cima says when the visitor clicks it. Keep it under 130 characters. */
  story: string
}

/** The flags on the mountain of Experiencia, in the order they are planted and of `PLACES` in flagPieces.ts. */
export const flags: Flag[] = [
  { line: 0, story: 'Construx ya está en acceso anticipado. Las cuadrillas hasta mandan fotos de avance por WhatsApp.' },
  { line: 1, story: 'Empezó la carrera en 2022 y la termina en julio de 2027. ¡Ya casi llega a esa cumbre!' },
  { line: 2, story: 'En Repentina 2025 representó a su instituto con un sistema que detecta defectos en autopartes.' },
  { line: 2, story: 'Al Innovatec llevó Calm Mind, su app de bienestar mental hecha con Flutter.' },
  { line: 2, story: 'Participó en el ICPC y en otros concursos de programación competitiva, con Java y con Python.' },
  { line: 2, story: 'Esta bandera es de redes: una certificación de 22 horas en el ITSSP.' },
  { line: 2, story: 'Python, Django y Docker. Tres cursos de Udemy, tres herramientas más en la mochila.' },
]
