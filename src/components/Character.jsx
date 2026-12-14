import { useState } from 'react'
import { names } from '../utils/gameLogic'

const files = import.meta.glob('../assets/characters/*/*.{png,webp}', {
  eager: true,
  import: 'default',
})

export default function Character({ id, pose = 'idle' }) {
  const [failed, setFailed] = useState(null)
  const folder = '../assets/characters/' + (id ? 'bot' : 'player') + '/'
  const image = (name) => files[folder + name + '.webp'] || files[folder + name + '.png']
  const src = image(pose) || image('idle')
  return (
    <span className={'piece p' + id + ' ' + pose} role="img" aria-label={names[id]}>
      {src && failed !== src ? (
        <img alt="" src={src} onError={() => setFailed(src)} />
      ) : (
        <svg viewBox="0 0 24 28" aria-hidden="true" fill="currentColor">
          <path
            stroke="#172343"
            strokeWidth="2"
            d="M6 3h2V1h8v2h2v3h2v6h-2v3h-2v3h2v3h3v5H3v-5h3v-3h2v-3H6v-3H4V6h2z"
          />
          <path fill="#fff" d="M7 6h4v3H7zM7 21h10v2H7z" />
          <path fill="#172343" d="M12 8h2v4h-2zM16 8h2v4h-2z" />
        </svg>
      )}
    </span>
  )
}
