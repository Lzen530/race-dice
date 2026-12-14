import { shouldReroll } from './botAI.js'

export const names = ['플레이어', '봇']
export const labels = {
  start: '출발',
  finish: '결승',
  normal: '일반',
  bonus: '보너스',
  trap: '함정',
  luck: '행운',
}
export const effects = {
  start: '출발',
  finish: '승리!',
  normal: '효과 없음',
  bonus: '2~5칸 전진',
  trap: '2~5칸 후퇴',
  luck: '무작위 이벤트',
}
export const roll = (random = Math.random()) => 1 + Math.floor(random * 6)
export function lucky(r) {
  if (r < 0.25) return 5
  if (r < 0.5) return -5
  if (r < 0.7) return 'extra'
  if (r < 0.85) return 'swap'
  if (r < 0.95) return 'skip'
  return 'none'
}

export function initialGame() {
  return {
    phase: 'ready',
    turn: 1,
    active: 0,
    pos: [0, 0],
    left: [2, 2],
    skip: [false, false],
    extra: false,
    die: 0,
    target: 0,
    event: '',
    log: ['경주 시작! 플레이어가 먼저 출발합니다.'],
  }
}

// 플레이어의 선택을 기다리는 동안에는 타이머를 만들지 않는다.
export function delay(s) {
  if (s.phase === 'ready' || s.phase === 'choice') return s.active ? 470 : null
  return { rolling: 410, moving: 100, effect: 850, end: 300, skipped: 800 }[s.phase] ?? null
}

export function advance(state, tiles, action, random = Math.random()) {
  const s = { ...state, pos: [...state.pos], left: [...state.left], skip: [...state.skip] }
  const p = s.active
  const last = tiles.length - 1
  const log = (text) => {
    s.log = [s.turn + '턴 · ' + names[p] + ' ' + text, ...s.log]
  }
  const clamp = (n) => Math.max(0, Math.min(n, last))
  function arrive() {
    if (s.pos[p] === last) {
      s.phase = 'won'
      log('결승 도착! 승리!')
    } else s.phase = 'end'
  }
  function nextTurn() {
    const next = 1 - p
    s.turn++
    s.active = next
    s.die = 0
    s.extra = false
    s.event = ''
    s.phase = 'ready'
    if (s.skip[next]) {
      s.skip[next] = false
      s.phase = 'skipped'
      s.event = names[next] + ' 턴 건너뛰기'
      s.log = [s.turn + '턴 · ' + s.event, ...s.log]
    }
  }

  if (action === 'tick' && delay(state) === null) return state
  if (s.phase === 'ready' || s.phase === 'choice') {
    if (p && action === 'tick') {
      action =
        s.phase === 'ready'
          ? 'roll'
          : shouldReroll(tiles, s.pos[p], s.die, s.left[p])
            ? 'reroll'
            : 'move'
    } else if (p) return state
    if (action === 'move' && s.phase === 'choice') {
      s.phase = 'moving'
      return s
    }
    const reroll = action === 'reroll' && s.phase === 'choice' && s.left[p] && !s.extra
    if (!reroll && !(action === 'roll' && s.phase === 'ready')) return state
    if (reroll) s.left[p]--
    s.rerolled = Boolean(reroll)
    s.die = roll(random)
    s.target = clamp(s.pos[p] + s.die)
    s.phase = 'rolling'
    return s
  }
  if (action !== 'tick') return state
  switch (s.phase) {
    case 'rolling':
      log((s.rerolled ? '재굴림' : s.extra ? '추가 주사위' : '주사위') + ' ' + s.die)
      s.phase = s.rerolled || s.extra ? 'moving' : 'choice'
      break
    case 'moving': {
      s.pos[p] += Math.sign(s.target - s.pos[p])
      if (s.pos[p] !== s.target) break
      const type = tiles[s.target].type
      log((s.event ? '효과 이동' : '이동') + ' → ' + (s.target + 1) + '번 (' + labels[type] + ')')
      // 효과 이동의 도착 칸은 다시 판정하지 않는다.
      if (s.event || ['start', 'normal', 'finish'].includes(type)) {
        arrive()
        break
      }
      s.phase = 'effect'
      s.kind = type
      const amount = 2 + Math.floor(random * 4)
      const result = type === 'luck' ? lucky(random) : type === 'bonus' ? amount : -amount
      s.result = result === 'extra' && s.extra ? 'limit' : result
      const messages = {
        extra: '추가 주사위',
        limit: '추가 주사위 1회 제한',
        swap: '위치 교환',
        skip: '다음 턴 건너뛰기',
        none: '효과 없음',
      }
      if (s.result === 'skip') s.skip[p] = true
      s.event =
        labels[type] +
        ' · ' +
        (messages[s.result] || Math.abs(result) + '칸 ' + (result > 0 ? '전진' : '후퇴'))
      log(s.event)
      break
    }
    case 'effect':
      if (typeof s.result === 'number') {
        s.target = clamp(s.pos[p] + s.result)
        s.phase = 'moving'
      } else if (s.result === 'swap') {
        s.pos.reverse()
        log('교환 완료 · 플레이어 ' + (s.pos[0] + 1) + '번 / 봇 ' + (s.pos[1] + 1) + '번')
        arrive()
      } else if (s.result === 'extra') {
        s.extra = true
        s.event = ''
        s.die = 0
        s.phase = 'ready'
      } else arrive()
      break
    case 'skipped':
    case 'end':
      nextTurn()
      break
    default:
      return state
  }
  return s
}
