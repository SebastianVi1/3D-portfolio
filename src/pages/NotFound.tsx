import { Panel } from '../components/Panel'

export function NotFound() {
  return (
    <Panel
      title="Página no encontrada"
      parts={[<p key="aviso">Esta isla no está en el mapa. Usa el menú para llegar a otra sección.</p>]}
    />
  )
}
