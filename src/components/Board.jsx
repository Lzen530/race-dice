import Character from './Character'
import { labels } from '../utils/gameLogic'

const symbols = { bonus: '↑', trap: '↓', luck: '?', start: '출발', finish: '결승' }
export function Legend() {
  return (
    <div className="legend">
      {['bonus', 'trap', 'luck'].map((t) => (
        <span key={t}>
          <b className={t}>{symbols[t]}</b>
          {labels[t]}
        </span>
      ))}
    </div>
  )
}

export function BoardTile({ tile, next, index, game, poses, preview }) {
  const { x, y, type } = tile
  const occupants = [0, 1].filter((p) => game?.pos[p] === index)
  const dir = !next ? '' : next.x > x ? 'right' : next.x < x ? 'left' : next.y > y ? 'down' : 'up'
  return (
    <div
      className={'tile ' + type + (preview ? ' preview' : '')}
      style={{ gridColumn: x + 1, gridRow: y + 1 }}
      title={index + 1 + '번 · ' + labels[type]}
    >
      {game && (
        <>
          <span>{index + 1}</span>
          <b>{symbols[type]}</b>
          {dir && <i className={dir} />}
          <div className={'pieces count' + occupants.length}>
            {occupants.map((id) => (
              <Character key={id} id={id} pose={poses[id]} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function Board({ map, game, poses }) {
  const tiles = map.tiles
  const w = Math.max(...tiles.map((t) => t.x)) + 1
  const h = Math.max(...tiles.map((t) => t.y)) + 1
  const target = game?.phase === 'choice' ? game.target : -1
  return (
    <div className={'terrain theme' + map.id + (game ? '' : ' mini')}>
      <div className="board" style={{ '--w': w, '--h': h }}>
        {tiles.map((tile, i) => (
          <BoardTile
            key={i}
            tile={tile}
            next={tiles[i + 1]}
            index={i}
            game={game}
            poses={poses}
            preview={i === target}
          />
        ))}
      </div>
    </div>
  )
}
