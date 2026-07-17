function DocumentCard({ title, pdfUrl, wordUrl }) {
  return (
    <div className="document-card">
      <h4>{title}</h4>
      <div className="document-card-actions">
        <a className="document-button" href={pdfUrl} target="_blank" rel="noreferrer">
          Descargar PDF
        </a>
        <a className="document-button" href={wordUrl} target="_blank" rel="noreferrer">
          Descargar Word
        </a>
      </div>
      <p className="document-card-note">Este es un borrador interno. Verificar con profesional.</p>
    </div>
  )
}

export default DocumentCard
