import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { App } from './App'
import { islands } from './content/islands'
import './index.css'

const router = createBrowserRouter([
  {
    element: <App />,
    // Placeholder pages. The real content arrives in Phase 3.
    children: islands.map(({ path, label }) => ({
      path,
      element: <h1 className="text-2xl font-bold">{label}</h1>,
    })),
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
