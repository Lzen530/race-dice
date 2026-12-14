import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Board, { Legend } from './Board'
import Character from './Character'
import { Navigation } from './Common'
import { advance, delay, initialGame, names, labels, effects } from '../utils/gameLogic'
import { saveResult } from '../utils/history'

function Dice({ value, rolling }) {
  const dots = ['', '5', '19', '159', '1379', '13579', '134679']
  return (
    <div aria-label={'주사위 ' + value} className={'die' + (rolling ? ' rolling' : '')}>
      {value
        ? [...dots[value]].map((n) => (
            <i key={n} style={{ gridArea: Math.ceil(n / 3) + ' / ' + (((n - 1) % 3) + 1) }} />
          ))
        : '?'}
    </div>
  )
}

function PlayerInfo({ game, id, total, pose }) {
  const pos = game.pos[id] + 1
  const percent = Math.round((100 * (pos - 1)) / (total - 1))
  return (
    <div className={'info p' + id + (game.active === id ? ' active' : '')}>
      <Character id={id} pose={pose} />
      <div>
        <div className="row">
          <strong>{names[id]}</strong>
          <b>
            {pos} / {total}칸
          </b>
        </div>
        <div className="meter">
          <div style={{ width: percent + '%' }} />
        </div>
        <div className="row">
          <span>재굴림 {game.left[id]}회</span>
          <span>{percent}%</span>
        </div>
      </div>
    </div>
  )
}
function GameLog({ log }) {
  return (
    <section className="log">
      <strong>게임 기록</strong>
      <ol aria-live="polite">
        {log.map((line, i) => (
          <li key={log.length - i}>{line}</li>
        ))}
      </ol>
    </section>
  )
}
function Result({ game, restart, error }) {
  return (
    <div className="overlay">
      <section
        className="panel center result"
        role="dialog"
        aria-modal="true"
        aria-label="경주 결과"
      >
        <h1>{game.active ? '패배' : '승리!'}</h1>
        <Character id={0} pose={game.active ? 'lose' : 'win'} />
        <h2>총 {game.turn}턴</h2>
        {names.map((n, i) => (
          <p key={n}>
            {n} · {game.pos[i] + 1}번 · 재굴림 {2 - game.left[i]}회 사용
          </p>
        ))}
        {error && <p>이 브라우저에 전적을 저장하지 못했습니다.</p>}
        <details>
          <summary>게임 기록 보기</summary>
          <GameLog log={game.log} />
        </details>
        <div className="actions">
          <button autoFocus className="gold" onClick={restart}>
            다시 플레이하기
          </button>
          <Link className="btn" to="/maps">
            다른 맵 선택하기
          </Link>
          <Link className="btn" to="/">
            메인 메뉴
          </Link>
        </div>
      </section>
    </div>
  )
}

function Race({ map, restart }) {
  const [game, setGame] = useState(initialGame)
  const [id] = useState(() => crypto.randomUUID?.() ?? Date.now() + '-' + Math.random())
  const [error, setError] = useState(false)
  const [fast, setFast] = useState(false)
  const { active, phase, die, event, turn, target, extra } = game
  const won = phase === 'won'
  const tiles = map.tiles

  useEffect(() => {
    const ms = delay(game)
    if (ms === null) return
    const timer = setTimeout(() => setGame(advance(game, tiles, 'tick')), fast ? ms / 3 : ms)
    return () => clearTimeout(timer)
  }, [game, tiles, fast])

  useEffect(() => {
    if (won) {
      try {
        saveResult({ id, date: new Date().toISOString(), map: map.name, win: active === 0, turn })
      } catch {
        setError(true)
      }
    }
  }, [won, id, map.name, active, turn])

  // 좁은 화면에서만 이동 중인 말이나 예정 칸을 수평으로 따라간다.
  const track = useRef(null)
  const focus = phase === 'choice' ? target : game.pos[active]
  useEffect(() => {
    const area = track.current
    if (area.scrollWidth <= area.clientWidth) return
    const x = tiles[focus].x
    const columns = Math.max(...tiles.map((tile) => tile.x)) + 1
    area.scrollLeft = ((x + 0.5) * area.scrollWidth) / columns - area.clientWidth / 2
  }, [tiles, focus])

  const act = (action) => {
    const random = Math.random()
    setGame((previous) => advance(previous, tiles, action, random))
  }
  const choice = phase === 'choice'
  const poses = names.map((_, i) => {
    if (won) return i === active ? 'win' : 'lose'
    if (i !== active) return 'idle'
    if (phase === 'effect') return game.kind === 'trap' ? 'damage' : 'happy'
    return phase === 'moving' ? 'move' : phase === 'rolling' ? 'roll' : 'idle'
  })
  const type = tiles[target].type
  const message = won
    ? '경주 종료'
    : event ||
      (choice
        ? target + 1 + '번 ' + labels[type] + ' · ' + effects[type]
        : phase === 'moving'
          ? '이동 중…'
          : phase === 'rolling'
            ? '굴리는 중…'
            : phase === 'end'
              ? '턴 종료'
              : extra
                ? '추가 주사위!'
                : active
                  ? '봇이 준비 중입니다'
                  : '주사위를 굴려 보세요!')
  return (
    <>
      <div inert={won} className={'race theme' + map.id}>
        <main className="page">
          <Navigation title={map.name}>
            <button className="small" onClick={() => setFast(!fast)}>
              {fast ? '3배속' : '1배속'}
            </button>
            <button className="small" onClick={restart}>
              재시작
            </button>
          </Navigation>
          <div className="game">
            <div className="field">
              <div className="players">
                {names.map((n, i) => (
                  <PlayerInfo key={n} game={game} id={i} total={tiles.length} pose={poses[i]} />
                ))}
              </div>
              <div className="scroll" ref={track}>
                <Board map={map} game={game} poses={poses} />
              </div>
              <Legend />
            </div>
            <aside className="panel controls">
              <h2>
                {turn}턴 · {names[active]} 차례
              </h2>
              <Dice rolling={phase === 'rolling'} value={phase === 'rolling' ? 5 : die} />
              <div role="status" className={phase === 'effect' ? 'flash ' + game.kind : ''}>
                {message}
              </div>
              <button
                className="gold"
                disabled={!!active || phase !== 'ready'}
                onClick={() => act('roll')}
              >
                {extra ? '추가 ' : ''}주사위 굴리기
              </button>
              <div className="row">
                <button disabled={!!active || !choice} onClick={() => act('move')}>
                  이동하기
                </button>
                <button
                  disabled={!!active || !choice || !game.left[0]}
                  onClick={() => act('reroll')}
                >
                  재굴림 ({game.left[0]})
                </button>
              </div>
              <GameLog log={game.log} />
            </aside>
          </div>
        </main>
      </div>
      {won && <Result game={game} restart={restart} error={error} />}
    </>
  )
}

export default function GameScreen({ map }) {
  const [round, setRound] = useState(0)
  return <Race key={round} map={map} restart={() => setRound((n) => n + 1)} />
}
