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
import type { ManagedLoan } from "../types/domain";

const RETURN_MESSAGES: Record<string, string> = {
  LOAN_NOT_ACTIVE: "This loan is not active",
};

export function ManageLoansPage() {
  const [filter, setFilter] = useState<LoansFilterState>({
    q: "",
    status: "ACTIVE",
    overdueOnly: false,
  });
  const endpoint = buildLoansEndpoint("/api/loans", filter);
  const { data, loading, error, reload } = useApiList<ManagedLoan[]>(endpoint);
  const [success, setSuccess] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function recordReturn(loan: ManagedLoan) {
    setSuccess(null);
    setFailure(null);
    setBusyId(loan.id);
    try {
      await apiClient(`/api/loans/${loan.id}/return`, { method: "POST" });
      setSuccess("Return recorded");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setFailure(RETURN_MESSAGES[code] ?? errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  const isFiltered = hasActiveLoanFilter(filter);

  return (
    <div className="page-container" data-testid="manage-loans-page">
      <header className="page-header">
        <h1 className="page-title">Active Loans</h1>
        <p className="page-description">Monitor and filter loans for equipment items you manage.</p>
      </header>

      <Feedback success={success} error={failure} />

      <LoansFilterBar
        filter={filter}
        onChange={setFilter}
        searchPlaceholder="Search item, asset tag, or borrower"
      />

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && data.length === 0 && (
        <EmptyState message={isFiltered ? "No matching loans" : "No active loans"} />
      )}
      {!loading && !error && data && data.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Asset tag</th>
              <th>Item</th>
              <th>Borrower</th>
              <th>Checked out</th>
              <th>Due date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.map((l) => (
              <tr key={l.id} data-testid={`manage-loan-row-${l.item.assetTag}`}>
                <td>{l.item.assetTag}</td>
                <td>{l.item.name}</td>
                <td>{l.borrower.displayName}</td>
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
                <td>
                  {l.status === "ACTIVE" && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      data-testid={`return-button-${l.item.assetTag}`}
                      disabled={busyId === l.id}
                      onClick={() => void recordReturn(l)}
                    >
                      {busyId === l.id ? "Returning..." : "Return"}
                    </button>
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
