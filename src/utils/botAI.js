// 가능한 여섯 결과를 평가한다. 실제 다음 눈은 알 수 없다.
export function shouldReroll(tiles, position, die, remaining) {
  const distance = tiles.length - 1 - position
  if (!remaining || die >= distance) return false
  const type = tiles[position + die].type
  if (type === 'bonus') return false
  if (type === 'trap') return true

  function score(n) {
    if (n >= distance) return distance + 4
    const tile = tiles[position + n].type
    const effect = tile === 'bonus' ? 3.5 : tile === 'trap' ? -3.5 : 0
    return Math.min(distance, n + effect)
  }
  const mean = [1, 2, 3, 4, 5, 6].reduce((sum, n) => sum + score(n), 0) / 6
  const reserve = distance <= 6 ? 0 : remaining === 1 ? 1 : 0.5
  return score(die) + reserve < mean
}
