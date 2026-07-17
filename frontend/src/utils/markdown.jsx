function renderInline(text, keyPrefix) {
  const parts = text.split(/(\*\*.+?\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>
    }
    return part
  })
}

function renderMarkdown(markdown) {
  const lines = markdown.split('\n')
  const blocks = []
  let listItems = null

  const flushList = () => {
    if (listItems) {
      blocks.push(<ul key={`ul-${blocks.length}`}>{listItems}</ul>)
      listItems = null
    }
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim()

    if (line === '' || line === '---') {
      flushList()
      return
    }
    if (/^###\s+/.test(line)) {
      flushList()
      blocks.push(<h3 key={idx}>{renderInline(line.replace(/^###\s+/, ''), idx)}</h3>)
    } else if (/^##\s+/.test(line)) {
      flushList()
      blocks.push(<h2 key={idx}>{renderInline(line.replace(/^##\s+/, ''), idx)}</h2>)
    } else if (/^#\s+/.test(line)) {
      flushList()
      blocks.push(<h1 key={idx}>{renderInline(line.replace(/^#\s+/, ''), idx)}</h1>)
    } else if (/^[-*]\s+/.test(line)) {
      if (!listItems) listItems = []
      listItems.push(<li key={idx}>{renderInline(line.replace(/^[-*]\s+/, ''), idx)}</li>)
    } else {
      flushList()
      blocks.push(<p key={idx}>{renderInline(line, idx)}</p>)
    }
  })
  flushList()

  return blocks
}

export { renderMarkdown }
