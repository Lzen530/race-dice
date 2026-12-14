import { useEffect, useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import { Navigation, Loading, EmptyState } from './components/Common'
import { Logo, Icon } from './components/Art'
import GameScreen from './components/GameScreen'
import Board, { Legend } from './components/Board'
import { readHistory, clearHistory } from './utils/history'

let audio
function beep() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  const wave = audio.createOscillator()
  const gain = audio.createGain()
  wave.type = 'square'
  wave.frequency.value = 523
  wave.frequency.setValueAtTime(784, audio.currentTime + 0.055)
  gain.gain.value = 0.035
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16)
  wave.connect(gain).connect(audio.destination)
  wave.start()
  wave.stop(audio.currentTime + 0.17)
}

function MainMenu({ sound, toggle }) {
  return (
    <main className="menu">
      <button className="sound" aria-label="버튼 효과음" aria-pressed={sound} onClick={toggle}>
        <Icon name={sound ? 'sound' : 'mute'} />
      </button>
      <Logo />
      <p>주사위를 굴려 봇보다 먼저 결승점에 도착하세요!</p>
      <div className="actions">
        <Link className="btn gold" to="/maps">
          <Icon name="play" />
          게임 시작
        </Link>
        <Link className="btn" to="/rules">
          <Icon name="book" />
          게임 방법
        </Link>
        <Link className="btn" to="/history">
          <Icon name="trophy" />
          게임 전적
        </Link>
      </div>
    </main>
  )
}
function MapCard({ map }) {
  return (
    <article className="panel card">
      <div className="row">
        <b>MAP 0{map.id}</b>
        <strong>{map.tiles.length}칸</strong>
      </div>
      <Board map={map} />
      <h2>{map.name}</h2>
      <p>{map.description}</p>
      <Link to={'/game/' + map.id} className="btn gold">
        <Icon name="play" />
        게임 시작
      </Link>
    </article>
  )
}

function Maps({ play = false }) {
  const { mapId } = useParams()
  const [data, setData] = useState(null)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/assets/maps/maps.json', { signal: controller.signal })
        if (!response.ok) throw Error()
        const list = await response.json()
        if (!Array.isArray(list) || list.some((m) => !m.id || !m.name || !m.tiles?.length))
          throw Error()
        if (!controller.signal.aborted) setData(list)
      } catch {
        if (!controller.signal.aborted) setData('error')
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  const map = Array.isArray(data) && data.find((m) => m.id === mapId)
  if (play && map) return <GameScreen key={map.id} map={map} />
  return (
    <main className="page">
      <Navigation title="맵 선택" />
      {!data ? (
        <Loading />
      ) : data === 'error' ? (
        <EmptyState
          text="맵을 불러오지 못했습니다"
          retry={() => {
            setData(null)
            retry(attempt + 1)
          }}
        />
      ) : !data.length ? (
        <EmptyState text="등록된 맵이 없습니다" to="/" label="메인 메뉴" />
      ) : play ? (
        <EmptyState text="존재하지 않는 맵입니다" label="맵 선택" />
      ) : (
        <div className="cards">
          {data.map((m) => (
            <MapCard key={m.id} map={m} />
          ))}
        </div>
      )}
    </main>
  )
}

function Rules() {
  return (
    <main className="page narrow">
      <Navigation title="게임 방법" />
      <article className="panel rules">
        <h2>먼저 결승점에 도착하면 승리!</h2>
        <p>
          1번 칸에서 플레이어가 먼저 시작합니다. 봇과 번갈아 주사위를 굴려 1~6칸씩 이동하세요. 같은
          칸에 함께 설 수 있고 결승점을 넘어도 승리합니다. 출발점보다 뒤로 갈 수는 없습니다.
        </p>
        <h3>이동과 재굴림</h3>
        <p>
          예정 칸을 보고 이동할지 다시 굴릴지 선택하세요. 양쪽 모두 게임당 두 번 재굴림할 수 있으며
          새 눈으로 즉시 이동합니다.
        </p>
        <h3>특수 칸</h3>
        <Legend />
        <p>
          보너스는 2~5칸 전진, 함정은 2~5칸 후퇴합니다. 효과로 이동하거나 위치를 바꾼 뒤에는 도착
          칸의 효과가 발동하지 않습니다.
        </p>
        <h3>행운 이벤트</h3>
        <p>
          5칸 전진 25% · 5칸 후퇴 25% · 추가 주사위 20% · 위치 교환 15% · 다음 턴 건너뛰기 10% ·
          효과 없음 5%
        </p>
        <p>
          추가 주사위는 턴당 한 번만 가능합니다. 재굴림 없이 이동하며 도착 칸의 효과는 적용됩니다.
        </p>
        <Link className="btn gold" to="/maps">
          게임 시작
        </Link>
      </article>
    </main>
  )
}

function History() {
  const [records, set] = useState(readHistory)
  const wins = records.filter((r) => r.win).length
  function reset() {
    if (!window.confirm('모든 전적을 삭제할까요?')) return
    try {
      clearHistory()
      set([])
    } catch {
      window.alert('전적을 삭제하지 못했습니다.')
    }
  }
  return (
    <main className="page narrow">
      <Navigation title="게임 전적" />
      {!records.length ? (
        <EmptyState text="아직 플레이 기록이 없습니다" />
      ) : (
        <section className="panel">
          <h2>
            {wins}승 {records.length - wins}패 · 승률 {Math.round((100 * wins) / records.length)}%
          </h2>
          {records.map((r) => (
            <div className="row record" key={r.id}>
              <strong>{r.win ? '승리' : '패배'}</strong>
              <span>{r.map}</span>
              <span>{r.turn}턴</span>
              <time>{new Date(r.date).toLocaleDateString('ko-KR')}</time>
            </div>
          ))}
          <div className="row">
            <Link className="btn gold small" to="/maps">
              게임 시작
            </Link>
            <button className="small" onClick={reset}>
              전적 초기화
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

export default function App() {
  const [sound, set] = useState(true)
  return (
    <div
      onClickCapture={(e) => {
        if (sound && e.target.closest('a,button')) beep()
      }}
    >
      <Routes>
        <Route
          path="/"
          element={
            <MainMenu
              sound={sound}
              toggle={() => {
                if (!sound) beep()
                set(!sound)
              }}
            />
          }
        />
        <Route path="/maps" element={<Maps />} />
        <Route path="/game/:mapId" element={<Maps play />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/history" element={<History />} />
        <Route
          path="*"
          element={
            <main className="page">
              <EmptyState text="페이지를 찾을 수 없습니다" to="/" label="메인 메뉴" />
            </main>
          }
        />
      </Routes>
    </div>
  )
}
