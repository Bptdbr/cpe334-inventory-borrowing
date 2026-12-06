export type LoanStatusFilter = "ACTIVE" | "RETURNED" | "ALL";

export interface LoansFilterState {
  q: string;
  status: LoanStatusFilter;
  overdueOnly: boolean;
}

export function buildLoansEndpoint(basePath: string, filter: LoansFilterState): string {
  const params = new URLSearchParams();
  if (filter.status !== "ACTIVE") {
    params.set("status", filter.status);
  }
  if (filter.overdueOnly) {
    params.set("overdue", "true");
  }
  const trimmed = filter.q.trim();
  if (trimmed) {
    params.set("q", trimmed);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function hasActiveLoanFilter(filter: LoansFilterState): boolean {
  return filter.q.trim().length > 0 || filter.status !== "ACTIVE" || filter.overdueOnly;
}

export function LoansFilterBar({
  filter,
  onChange,
  searchPlaceholder = "Search by item or asset tag",
}: {
  filter: LoansFilterState;
  onChange: (next: LoansFilterState) => void;
  searchPlaceholder?: string;
}) {
  return (
    <div className="filter-bar" role="search" aria-label="Filter loans">
      <div className="filter-field">
        <label className="form-label" htmlFor="loans-search-input">Search</label>
        <input
          id="loans-search-input"
          type="search"
          className="form-input"
          placeholder={searchPlaceholder}
          data-testid="loans-search-input"
          value={filter.q}
          onChange={(e) => onChange({ ...filter, q: e.target.value })}
        />
      </div>
      <div className="filter-field">
        <label className="form-label" htmlFor="loans-status-filter">Status</label>
        <select
          id="loans-status-filter"
          className="form-input"
          data-testid="loans-status-filter"
          value={filter.status}
          onChange={(e) => onChange({ ...filter, status: e.target.value as LoanStatusFilter })}
        >
          <option value="ACTIVE">ACTIVE</option>
          <option value="RETURNED">RETURNED</option>
          <option value="ALL">ALL</option>
        </select>
      </div>
      <label className="filter-checkbox" htmlFor="loans-overdue-filter">
        <input
          id="loans-overdue-filter"
          type="checkbox"
          data-testid="loans-overdue-filter"
          checked={filter.overdueOnly}
          onChange={(e) => onChange({ ...filter, overdueOnly: e.target.checked })}
        />
        <span>Overdue only</span>
      </label>
    </div>
  );
}
