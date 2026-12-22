export default function Forbidden({ message }: { message?: string }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-card__title">No permission</h2>
        <p className="auth-card__subtitle">{message ?? 'You do not have access to this page.'}</p>
      </div>
    </div>
  )
}
