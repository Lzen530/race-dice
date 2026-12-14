const key = 'dice-race-history'
export function readHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(data) ? data.filter((item) => item?.id && item.date) : []
  } catch {
    return []
  }
}
export function saveResult(item) {
  const records = readHistory()
  if (!records.some((r) => r.id === item.id))
    localStorage.setItem(key, JSON.stringify([item, ...records]))
}
export function clearHistory() {
  localStorage.removeItem(key)
}
