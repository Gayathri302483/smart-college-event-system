export default function ConfirmModal({
  show,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!show) return null;

  return (
    <div
      className="modal d-block d-print-none"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1080 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content card-erp border-0 shadow-lg">
          <div className="modal-header border-bottom">
            <h5 className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" onClick={onCancel} disabled={loading} />
          </div>
          <div className="modal-body py-3">
            <p className="mb-0 text-muted">{message}</p>
          </div>
          <div className="modal-footer border-top">
            <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
            <button type="button" className={`btn btn-${confirmVariant}`} onClick={onConfirm} disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Processing...
                </>
              ) : (
                confirmLabel
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
