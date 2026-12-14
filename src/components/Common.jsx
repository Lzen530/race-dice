import { Link } from 'react-router-dom'
import { Icon } from './Art'

export function Navigation({ title, children }) {
  return (
    <nav>
      <Link className="btn small" to="/">
        <Icon name="home" />
        메인 메뉴
      </Link>
      <h1>{title}</h1>
      <div>{children}</div>
    </nav>
  )
}
export function Loading() {
  return (
    <div className="panel center" role="status">
      맵을 불러오는 중…
    </div>
  )
}
export function EmptyState({ text, to = '/maps', label = '게임 시작', retry }) {
  return (
    <section className="panel center">
      <h2>{text}</h2>
      {retry ? (
        <button className="gold" onClick={retry}>
          다시 시도
        </button>
      ) : (
        <Link className="btn gold" to={to}>
          {label}
        </Link>
      )}
    </section>
  )
}
