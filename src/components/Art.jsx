const paths = {
  play: 'M5 2h3v2h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H8v2H5z',
  book: 'M1 4h8v1h2v2h2V5h2V4h8v15h-8v1h-2v1h-2v-1H9v-1H1z M4 7v9h5v1h2V9H9V7z M20 7h-5v2h-2v8h2v-1h5z',
  trophy: 'M5 2h14v2h5v7h-2v2h-5v2h-3v4h4v3H6v-3h4v-4H7v-2H2v-2H0V4h5z M3 6v4h3V6z M18 6v4h3V6z',
  back: 'M10 3h3v4H9v3h13v4H9v3h4v4h-3v-2H7v-2H5v-2H3v-2H1v-2h2V9h2V7h2V5h3z',
  sound:
    'M1 8h5V6h3V4h3V2h2v20h-2v-2H9v-2H6v-2H1z M16 8h2v2h2v4h-2v2h-2z M19 4h2v2h2v12h-2v2h-2v-3h2V7h-2z',
  mute: 'M1 8h5V6h3V4h3V2h2v20h-2v-2H9v-2H6v-2H1z M16 9h2v2h2V9h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2v-2h-2z',
  home: 'M1 11h2V9h2V7h2V5h2V3h6v2h2v2h2v2h2v2h2v3h-3v8h-6v-7h-4v7H4v-8H1z',
}
export function Icon({ name }) {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
      <path fill="currentColor" fillRule="evenodd" d={paths[name]} />
    </svg>
  )
}

const letters = {
  D: 'M0 0H6V1H7V2H8V8H7V9H6V10H0Z M3 2V8H5V2Z',
  I: 'M0 0H3V10H0Z',
  C: 'M1 0H7V1H8V4H5V2H3V8H5V6H8V9H7V10H1V9H0V1H1Z',
  E: 'M0 0H7V2H3V4H6V6H3V8H7V10H0Z',
  R: 'M0 0H7V1H8V5H7V6H6V7H7V8H8V10H5V9H4V7H3V10H0Z M3 2V5H5V2Z',
  A: 'M0 2H1V1H2V0H6V1H7V2H8V10H5V7H3V10H0Z M3 2V5H5V2Z',
}
export function Logo() {
  return (
    <h1 className="logo" aria-label="Dice Race">
      <img src="/dice.svg" alt="" />
      <svg viewBox="-2 -2 71 16" aria-hidden="true">
        <defs>
          {['#fff', '#ffe65d'].map((color, i) => (
            <linearGradient id={'ink' + i} key={i} x2="0" y2="1">
              <stop offset="72%" stopColor={color} />
              <stop offset="72%" stopColor={i ? '#ffaf23' : '#c8e9ff'} />
            </linearGradient>
          ))}
        </defs>
        {[1.3, 0, null].map((dy, j) => (
          <g
            key={j}
            transform={'translate(0 ' + (dy || 0) + ')'}
            stroke={dy === null ? 'none' : '#152144'}
            strokeWidth="1.6"
            strokeLinejoin="miter"
          >
            {[...'DICERACE'].map((l, i) => (
              <path
                key={i}
                transform={'translate(' + [0, 9, 13, 22, 33, 42, 51, 60][i] + ' 0)'}
                d={letters[l]}
                fillRule={dy === null ? 'evenodd' : 'nonzero'}
                fill={dy === null ? 'url(#ink' + (i < 4 ? 0 : 1) + ')' : '#152144'}
              />
            ))}
          </g>
        ))}
      </svg>
      <img src="/red.svg" alt="" />
      {['a', 'b', 'c', 'd'].map((c) => (
        <i className={c} key={c} />
      ))}
    </h1>
  )
}
