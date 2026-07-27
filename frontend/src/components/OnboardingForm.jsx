import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { updateOrg, onboarding } from '../services/api'

const RUBROS = [
  'Alimentos y bebidas',
  'Manufactura de envases y embalajes',
  'Manufactura textil',
  'Manufactura metalmecánica',
  'Construcción',
  'Agricultura y agroindustria',
  'Minería',
  'Transporte y logística',
  'Comercio minorista',
  'Comercio mayorista',
  'Turismo y hotelería',
  'Servicios profesionales',
  'Tecnología y software',
  'Salud',
  'Otro'
]

const REGIONES = [
  'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo',
  'Valparaíso', 'Metropolitana', "O'Higgins", 'Maule', 'Ñuble',
  'Biobío', 'La Araucanía', 'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes'
]

const TAMANOS = ['1-10', '11-50', '51-100', '100+']

function OnboardingForm({ onComplete }) {
  const { needsOnboarding, refreshOrg } = useAuth()
  const [industry, setIndustry] = useState('')
  const [region, setRegion] = useState('')
  const [size, setSize] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      // needsOnboarding: primera vez que esta cuenta de AmbientApp entra a
      // Eria — todavía no existe la Organization local, hay que crearla.
      // Si ya existe pero le falta el perfil (industry/region/size), se
      // completa con PUT en vez de crear una nueva.
      if (needsOnboarding) {
        await onboarding({ industry, region, size })
      } else {
        await updateOrg({ industry, region, size })
      }
      await refreshOrg()
      onComplete?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="onboarding-form" onSubmit={handleSubmit}>
      <h2>Cuéntanos sobre tu empresa</h2>
      <p>Con esto personalizamos las respuestas a tu rubro y ubicación.</p>

      <label>
        Rubro
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} required>
          <option value="" disabled>Selecciona un rubro</option>
          {RUBROS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </label>

      <label>
        Región
        <select value={region} onChange={(e) => setRegion(e.target.value)} required>
          <option value="" disabled>Selecciona una región</option>
          {REGIONES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </label>

      <label>
        Tamaño de la empresa
        <select value={size} onChange={(e) => setSize(e.target.value)} required>
          <option value="" disabled>Selecciona un rango</option>
          {TAMANOS.map((t) => <option key={t} value={t}>{t} empleados</option>)}
        </select>
      </label>

      {error && <p className="form-error">{error}</p>}

      <button className="btn-primary" type="submit" disabled={loading}>
        {loading ? 'Guardando...' : 'Continuar'}
      </button>
    </form>
  )
}

export default OnboardingForm
