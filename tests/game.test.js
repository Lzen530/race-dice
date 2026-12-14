import test from 'node:test'
import assert from 'node:assert/strict'
import maps from '../public/assets/maps/maps.json' with { type: 'json' }
import { initialGame, advance, delay, roll, lucky } from '../src/utils/gameLogic.js'
import { shouldReroll } from '../src/utils/botAI.js'
import { saveResult, readHistory, clearHistory } from '../src/utils/history.js'

const tiles = maps[0].tiles
const tick = (s, r = 0) => advance(s, tiles, 'tick', r)
function land(index, r, extra = false) {
  return tick({ ...initialGame(), pos: [index - 1, 10], phase: 'moving', target: index, extra }, r)
}
function settle(s) {
  for (let i = 0; i < 10 && ['effect', 'moving'].includes(s.phase); i++) s = tick(s)
  return s
}
test('맵 세 종류의 좌표, 경로, 종류별 개수', () => {
  assert.equal(maps.length, 3)
  maps.forEach(({ tiles }, i) => {
    assert.equal(tiles.length, [50, 70, 100][i])
    assert.equal(new Set(tiles.map((t) => t.x + ',' + t.y)).size, tiles.length)
    assert.equal(tiles[0].type, 'start')
    assert.equal(tiles.at(-1).type, 'finish')
    tiles
      .slice(1)
      .forEach(({ x, y }, j) =>
        assert.equal(Math.abs(x - tiles[j].x) + Math.abs(y - tiles[j].y), 1),
      )
    const counts = ['start', 'normal', 'bonus', 'trap', 'luck', 'finish'].map(
      (type) => tiles.filter((t) => t.type === type).length,
    )
    assert.deepEqual(
      counts,
      [
        [1, 32, 6, 6, 4, 1],
        [1, 45, 9, 9, 5, 1],
        [1, 65, 13, 13, 7, 1],
      ][i],
    )
  })
})
test('균등 구간과 행운 비율', () => {
  let dice = Array(6).fill(0),
    events = {}
  for (let i = 0; i < 60000; i++) {
    dice[roll(i / 60000) - 1]++
    let event = lucky(i / 60000)
    events[event] = (events[event] || 0) + 1
  }
  assert.deepEqual(dice, Array(6).fill(10000))
  assert.deepEqual(events, {
    5: 15000,
    '-5': 15000,
    extra: 12000,
    swap: 9000,
    skip: 6000,
    none: 3000,
  })
  const seen = new Set(Array.from({ length: 1000 }, () => roll()))
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5, 6])
})
test('보너스, 함정, 연쇄 발동 방지, 후퇴 하한', () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(settle(land(3, i / 4)).pos[0], 5 + i)
    assert.equal(settle(land(6, i / 4)).pos[0], 4 - i)
  }
  assert.equal(settle({ ...land(6, 0.99), pos: [1, 0] }).pos[0], 0)
})
test('행운 여섯 가지, 교환 후 효과 없음, 턴 건너뛰기', () => {
  assert.equal(settle(land(8, 0)).pos[0], 13)
  assert.equal(settle(land(8, 0.25)).pos[0], 3)
  assert.deepEqual(settle(land(8, 0.7)).pos, [10, 8])
  assert.equal(settle(land(8, 0.95)).pos[0], 8)
  const bot = tick(settle(land(8, 0.85)))
  assert.equal(bot.active, 1)
  const skipped = tick({ ...bot, phase: 'end' })
  assert.equal(skipped.phase, 'skipped')
  assert.equal(tick(skipped).active, 1)
  assert.deepEqual(skipped.skip, [false, false])
})
test('추가 주사위는 같은 턴에 한 번, 재굴림 금지, 보너스 적용', () => {
  const s = settle(land(8, 0.5))
  assert(s.extra && s.phase === 'ready' && s.turn === 1)
  const moving = tick(advance(s, tiles, 'roll', 0.2))
  assert.equal(moving.phase, 'moving')
  assert.equal(advance(moving, tiles, 'reroll'), moving)
  assert.equal(settle(moving).pos[0], 12)
  assert.equal(settle(land(8, 0.5, true)).phase, 'end')
})
test('입력 잠금, 재굴림 강제 이동, 횟수, 봇 턴', () => {
  let s = initialGame()
  for (let i = 0; i < 3; i++) {
    const rolling = advance(s, tiles, 'roll', 0)
    assert.equal(advance(rolling, tiles, 'roll'), rolling)
    const choice = tick(rolling)
    const again = advance(choice, tiles, 'reroll', 0)
    if (i === 2) {
      assert.equal(again, choice)
      break
    }
    assert.equal(again.left[0], 1 - i)
    assert.equal(advance(again, tiles, 'reroll'), again)
    assert.equal(tick(again).phase, 'moving')
    s = tick(settle(tick(again)))
    assert.equal(s.active, 1)
    assert.equal(advance(s, tiles, 'roll'), s)
    for (let j = 0; j < 40 && s.active; j++) s = tick(s)
    assert.equal(s.active, 0)
  }
})
test('봇 승리, 보너스, 함정, 남은 기회 판단', () => {
  assert(!shouldReroll(tiles, 47, 3, 1))
  assert(!shouldReroll(tiles, 2, 1, 1))
  assert(shouldReroll(tiles, 0, 6, 1))
  assert(!shouldReroll(tiles, 0, 6, 0))
  assert(shouldReroll(tiles, 0, 1, 2))
})
test('초과 및 특수 효과 승리, 종료 잠금', () => {
  let s = advance({ ...initialGame(), pos: [48, 0] }, tiles, 'roll', 0.999)
  s = settle(advance(tick(s), tiles, 'move'))
  assert.equal(s.phase, 'won')
  assert.equal(s.pos[0], 49)
  assert.equal(advance(s, tiles, 'roll'), s)
  assert.equal(tick(s), s)
  const bonus = advance(
    { ...initialGame(), pos: [95, 0], phase: 'moving', target: 96 },
    maps[2].tiles,
    'tick',
    0.99,
  )
  let result = bonus
  for (let i = 0; i < 4; i++) result = advance(result, maps[2].tiles, 'tick')
  assert.equal(result.phase, 'won')
})
test('전적 중복 방지 및 초기화', () => {
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k) => store.get(k),
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
  })
  for (let i = 0; i < 2; i++) saveResult({ id: 'same', date: '2026-01-01' })
  assert.equal(readHistory().length, 1)
  clearHistory()
  assert.deepEqual(readHistory(), [])
})
test('맵마다 무작위 1000경기 완주', () => {
  for (const map of maps) {
    let wins = 0,
      max = 0
    for (let i = 0; i < 1000; i++) {
      let s = initialGame()
      for (let j = 0; j < 5000 && s.phase !== 'won'; j++) {
        const action =
          delay(s) !== null
            ? 'tick'
            : s.phase === 'ready'
              ? 'roll'
              : s.left[0] && Math.random() < 0.2
                ? 'reroll'
                : 'move'
        s = advance(s, map.tiles, action)
        assert(s.pos.every((n) => n >= 0 && n < map.tiles.length))
        assert(s.left.every((n) => n >= 0 && n <= 2))
      }
      assert.equal(s.phase, 'won')
      assert.equal(s.pos[s.active], map.tiles.length - 1)
      max = Math.max(max, s.turn)
      if (!s.active) wins++
    }
    console.log(map.name, '플레이어 승리', wins, '최장', max, '턴')
  }
})
