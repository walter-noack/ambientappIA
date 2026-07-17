import { AuthProvider } from './context/AuthContext'
import Asistente from './pages/Asistente'

function App() {
  return (
    <AuthProvider>
      <Asistente />
    </AuthProvider>
  )
}

export default App
