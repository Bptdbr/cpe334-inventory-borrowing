import { useState } from "react";
import { apiClient } from "../api/client";
import { errorMessage, formatDate, useApiList } from "../hooks/useApiList";
import { LoadingState } from "../components/common/LoadingState";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { StatusBadge } from "../components/common/StatusBadge";
import { Feedback } from "../components/common/Feedback";
import type { ManagedRequest } from "../types/domain";

const CHECKOUT_MESSAGES: Record<string, string> = {
  REQUEST_NOT_PENDING: "This request has already been processed",
  ITEM_UNAVAILABLE: "This item is currently unavailable",
  VALIDATION_ERROR: "Due days must be a whole number between 1 and 30",
};

const REJECT_MESSAGES: Record<string, string> = {
  REQUEST_NOT_PENDING: "This request has already been processed",
  VALIDATION_ERROR: "Rejection reason is required (1 to 500 characters).",
};

export function ManageRequestsPage() {
  const { data, loading, error, reload } = useApiList<ManagedRequest[]>("/api/requests");
  const [success, setSuccess] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dueDaysMap, setDueDaysMap] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectValidationError, setRejectValidationError] = useState<string | null>(null);

  function getDueDays(id: string): string {
    return dueDaysMap[id] ?? "7";
  }

  function openReject(r: ManagedRequest) {
    setSuccess(null);
    setFailure(null);
    setRejectValidationError(null);
    setRejectingId(r.id);
    setRejectReason("");
  }

  function closeReject() {
    setRejectingId(null);
    setRejectReason("");
    setRejectValidationError(null);
  }

  async function checkout(r: ManagedRequest) {
    setSuccess(null);
    setFailure(null);

    const raw = getDueDays(r.id).trim();
    const parsedDays = Number(raw);
    if (!raw || !Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 30) {
      setFailure(CHECKOUT_MESSAGES.VALIDATION_ERROR);
      return;
    }

    setBusyId(r.id);
    try {
      await apiClient(`/api/requests/${r.id}/checkout`, {
        method: "POST",
        body: JSON.stringify({ dueDays: parsedDays }),
      });
      setSuccess("Checkout recorded");
      if (rejectingId === r.id) closeReject();
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setFailure(CHECKOUT_MESSAGES[code] ?? errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  async function confirmReject(r: ManagedRequest) {
    setSuccess(null);
    setFailure(null);
    setRejectValidationError(null);

    const trimmed = rejectReason.trim();
    if (trimmed.length === 0 || trimmed.length > 500) {
      setRejectValidationError(REJECT_MESSAGES.VALIDATION_ERROR);
      return;
    }

    setBusyId(r.id);
    try {
      await apiClient(`/api/requests/${r.id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reason: trimmed }),
      });
      setSuccess("Request rejected");
      closeReject();
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setFailure(REJECT_MESSAGES[code] ?? errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  return (
    <div className="page-container" data-testid="manage-requests-page">
      <header className="page-header">
        <h1 className="page-title">Requests to Process</h1>
        <p className="page-description">Review pending equipment requests, record checkouts, or reject with a reason.</p>
      </header>

      <Feedback success={success} error={failure} />

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && data.length === 0 && <EmptyState message="No requests to process" />}
      {!loading && !error && data && data.length > 0 && (
        <table className="data-table">
          <thead>
            <tr><th>Borrower</th><th>Asset tag</th><th>Item</th><th>Status</th><th>Created</th><th>Action</th></tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} data-testid={`manage-request-row-${r.item.assetTag}`}>
                <td>{r.borrower.displayName}</td>
                <td>{r.item.assetTag}</td>
                <td>{r.item.name}</td>
                <td>
                  <StatusBadge status={r.status} testId={`request-status-${r.item.assetTag}`} />
                  {r.status === "REJECTED" && r.rejectReason && (
                    <div className="reject-reason-line">
                      <span className="text-muted">Reason: </span>
                      <span data-testid={`request-reject-reason-${r.item.assetTag}`}>{r.rejectReason}</span>
                    </div>
                  )}
                </td>
                <td>{formatDate(r.createdAt)}</td>
                <td>
                  {r.status === "PENDING" && (
                    <div className="action-stack">
                      <div className="action-group">
                        <label className="inline-label" htmlFor={`due-days-${r.id}`}>
                          Due days
                        </label>
                        <input
                          id={`due-days-${r.id}`}
                          type="number"
                          min={1}
                          max={30}
                          step={1}
                          className="due-days-input"
                          data-testid={`due-days-input-${r.item.assetTag}`}
                          value={getDueDays(r.id)}
                          disabled={busyId === r.id}
                          onChange={(e) =>
                            setDueDaysMap((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          data-testid={`checkout-button-${r.item.assetTag}`}
                          disabled={busyId === r.id}
                          onClick={() => void checkout(r)}
                        >
                          {busyId === r.id && rejectingId !== r.id ? "Checking out..." : "Check out"}
                        </button>
                        {rejectingId !== r.id && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            data-testid={`reject-button-${r.item.assetTag}`}
                            disabled={busyId === r.id}
                            onClick={() => openReject(r)}
                          >
                            Reject
                          </button>
                        )}
                      </div>
                      {rejectingId === r.id && (
                        <div className="inline-panel">
                          <label className="form-label" htmlFor={`reject-reason-${r.id}`}>
                            Rejection reason
                          </label>
                          <input
                            id={`reject-reason-${r.id}`}
                            type="text"
                            className={`form-input ${rejectValidationError ? "input-error" : ""}`}
                            data-testid={`reject-reason-input-${r.item.assetTag}`}
                            value={rejectReason}
                            maxLength={500}
                            disabled={busyId === r.id}
                            placeholder="Enter reason (1-500 chars)"
                            onChange={(e) => {
                              setRejectReason(e.target.value);
                              if (rejectValidationError) setRejectValidationError(null);
                            }}
                          />
                          {rejectValidationError && (
                            <span className="field-error-text" role="alert">
                              {rejectValidationError}
                            </span>
                          )}
                          <div className="action-group">
                            <button
                              type="button"
                              className="btn btn-danger"
                              data-testid={`confirm-reject-button-${r.item.assetTag}`}
                              disabled={busyId === r.id}
                              onClick={() => void confirmReject(r)}
                            >
                              {busyId === r.id ? "Rejecting..." : "Confirm reject"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              data-testid={`cancel-reject-button-${r.item.assetTag}`}
                              disabled={busyId === r.id}
                              onClick={closeReject}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
