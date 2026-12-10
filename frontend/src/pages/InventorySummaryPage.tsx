import { useApiList } from "../hooks/useApiList";
import { LoadingState } from "../components/common/LoadingState";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import type { InventorySummary, InventorySummaryCounts } from "../types/domain";

const KPI_CARDS: Array<{
  key: keyof InventorySummaryCounts;
  label: string;
  emphasis?: "overdue";
}> = [
  { key: "totalItems", label: "Total Items" },
  { key: "available", label: "Available" },
  { key: "onLoan", label: "On Loan" },
  { key: "maintenance", label: "Maintenance" },
  { key: "retired", label: "Retired" },
  { key: "overdue", label: "Overdue", emphasis: "overdue" },
];

export function InventorySummaryPage() {
  const { data, loading, error, reload } = useApiList<InventorySummary>("/api/inventory/summary");

  return (
    <div className="page-container" data-testid="inventory-summary-page">
      <header className="page-header">
        <h1 className="page-title">Inventory Summary</h1>
        <p className="page-description">
          Status overview and overdue loans for the equipment you manage.
        </p>
      </header>

      {loading && <LoadingState message="Loading inventory summary..." />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && data && (
        <>
          <section aria-label="Inventory counts" className="summary-grid" data-testid="summary-kpi-grid">
            {KPI_CARDS.map((card) => (
              <div
                key={card.key}
                className={`summary-card ${card.emphasis === "overdue" ? "summary-card-overdue" : ""}`}
                data-testid={`summary-card-${card.key}`}
              >
                <span className="summary-card-label">{card.label}</span>
                <span
                  className="summary-card-value"
                  data-testid={`summary-count-${card.key}`}
                >
                  {data.counts[card.key]}
                </span>
              </div>
            ))}
          </section>

          <section aria-label="Overdue loans">
            <h2 className="section-title">Overdue Loans</h2>
            {data.overdueLoans.length === 0 ? (
              <EmptyState message="No overdue loans" />
            ) : (
              <table className="data-table" data-testid="overdue-loans-table">
                <thead>
                  <tr>
                    <th>Asset tag</th>
                    <th>Item</th>
                    <th>Borrower</th>
                    <th>Checked out</th>
                    <th>Due date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.overdueLoans.map((loan) => (
                    <tr key={loan.id} data-testid={`overdue-loan-row-${loan.item.assetTag}`}>
                      <td>{loan.item.assetTag}</td>
                      <td>{loan.item.name}</td>
                      <td>
                        {loan.borrower.displayName} ({loan.borrower.username})
                      </td>
                      <td>{new Date(loan.checkedOutAt).toLocaleDateString()}</td>
                      <td>
                        {new Date(loan.dueAt).toLocaleDateString()}
                        <span
                          className="status-badge status-overdue"
                          data-testid={`overdue-badge-${loan.item.assetTag}`}
                        >
                          OVERDUE
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
