export default function EmptyState({ icon = 'bi-inbox', title, description, action }) {
  return (
    <div className="card-erp text-center p-5">
      <i className={`bi ${icon} text-muted`} style={{ fontSize: '2.8rem' }} />
      <h5 className="fw-bold mt-3 mb-2">{title}</h5>
      {description && <p className="text-muted mb-3">{description}</p>}
      {action}
    </div>
  );
}
