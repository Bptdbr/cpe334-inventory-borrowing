import { useState } from "react";
import { apiClient } from "../api/client";
import { errorMessage, formatDate, useApiList } from "../hooks/useApiList";
import { LoadingState } from "../components/common/LoadingState";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { StatusBadge } from "../components/common/StatusBadge";
import { Feedback } from "../components/common/Feedback";
import {
  LoansFilterBar,
  LoansFilterState,
  buildLoansEndpoint,
  hasActiveLoanFilter,
} from "../components/common/LoansFilterBar";
import type { MyLoan, MyRequest } from "../types/domain";

const CANCEL_MESSAGES: Record<string, string> = {
  REQUEST_NOT_PENDING: "This request has already been processed",
};

export function MyRequestsPage() {
  const [loanFilter, setLoanFilter] = useState<LoansFilterState>({
    q: "",
    status: "ACTIVE",
    overdueOnly: false,
  });
  const loansEndpoint = buildLoansEndpoint("/api/loans/mine", loanFilter);
  const loans = useApiList<MyLoan[]>(loansEndpoint);
  const requests = useApiList<MyRequest[]>("/api/requests/mine");
  const [success, setSuccess] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isFiltered = hasActiveLoanFilter(loanFilter);
  const loading = loans.loading || requests.loading;
  const error = loans.error ?? requests.error;
  const reload = async () => {
    await Promise.all([loans.reload(), requests.reload()]);
  };
  const bothEmptyUnfiltered =
    !isFiltered &&
    !!loans.data &&
    !!requests.data &&
    loans.data.length === 0 &&
    requests.data.length === 0;

  async function cancelRequest(r: MyRequest) {
    setSuccess(null);
    setFailure(null);
    setBusyId(r.id);
    try {
      await apiClient(`/api/requests/${r.id}/cancel`, { method: "POST" });
      setSuccess("Request cancelled");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setFailure(CANCEL_MESSAGES[code] ?? errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  return (
    <div className="page-container" data-testid="my-requests-page">
      <header className="page-header">
        <h1 className="page-title">My Requests &amp; Loans</h1>
        <p className="page-description">Track your equipment requests and current or past loans.</p>
      </header>

      <Feedback success={success} error={failure} />

      <h2 className="section-title">My Loans</h2>
      <LoansFilterBar filter={loanFilter} onChange={setLoanFilter} />

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && bothEmptyUnfiltered && <EmptyState message="No requests or loans yet" />}
      {!loading && !error && !bothEmptyUnfiltered && (
        <>
          {loans.data && loans.data.length === 0 ? (
            <EmptyState message={isFiltered ? "No matching loans" : "No active loans"} />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Asset tag</th>
                  <th>Item</th>
                  <th>Checked out</th>
                  <th>Due date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loans.data!.map((l) => (
                  <tr key={l.id} data-testid={`my-loan-row-${l.item.assetTag}`}>
                    <td>{l.item.assetTag}</td>
                    <td>{l.item.name}</td>
                    <td>{formatDate(l.checkedOutAt)}</td>
                    <td data-testid={`loan-due-date-${l.item.assetTag}`}>{formatDate(l.dueAt)}</td>
                    <td>
                      <StatusBadge status={l.status} />
                      {l.overdue && (
                        <StatusBadge
                          status="OVERDUE"
                          testId={`loan-overdue-badge-${l.item.assetTag}`}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h2 className="section-title">My Requests</h2>
          {requests.data && requests.data.length === 0 ? (
            <EmptyState message="No requests yet" />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Asset tag</th>
                  <th>Item</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.data!.map((r) => (
                  <tr key={r.id} data-testid={`my-request-row-${r.item.assetTag}`}>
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
                        <button
                          type="button"
                          className="btn btn-secondary"
                          data-testid={`cancel-request-button-${r.item.assetTag}`}
                          disabled={busyId === r.id}
                          onClick={() => void cancelRequest(r)}
                        >
                          {busyId === r.id ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}
