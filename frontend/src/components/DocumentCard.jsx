function DocumentCard({ title, pdfUrl, wordUrl }) {
  return (
    <div className="document-card glass-panel">
      <h4>
        <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'text-bottom', marginRight: 6 }}>description</span>
        {title}
      </h4>
      <div className="document-card-actions">
        <a href={pdfUrl} target="_blank" rel="noreferrer">
          Descargar PDF
        </a>
        <a href={wordUrl} target="_blank" rel="noreferrer">
          Descargar Word
        </a>
      </div>
      <p className="document-card-note">Este es un borrador interno. Verificar con profesional.</p>
    </div>
  )
}

export default DocumentCard
