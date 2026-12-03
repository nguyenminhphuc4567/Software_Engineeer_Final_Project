export default function LoadingState({ children, className = '' }) {
  return (
    <div className={`loading-state ${className}`.trim()} role="status">
      <span className="loading-state__spinner" aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
