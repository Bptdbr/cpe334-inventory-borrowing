export type ItemStatus = "AVAILABLE" | "ON_LOAN" | "MAINTENANCE" | "RETIRED";
export type RequestStatus = "PENDING" | "FULFILLED" | "REJECTED" | "CANCELLED";

export interface ItemRef {
  id: string;
  assetTag: string;
  name: string;
}

export interface PersonRef {
  id: string;
  username: string;
  displayName: string;
}

export interface CatalogItem extends ItemRef {
  description: string;
  category: string | null;
  status: ItemStatus;
  managedBy: string;
  createdAt: string;
}

// GET /api/requests/mine
export interface MyRequest {
  id: string;
  itemId: string;
  status: RequestStatus;
  createdAt: string;
  fulfilledAt: string | null;
  rejectReason: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  item: ItemRef;
}

// GET /api/loans/mine
export interface MyLoan {
  id: string;
  itemId: string;
  requestId: string;
  custodianId: string;
  status: "ACTIVE" | "RETURNED";
  checkedOutAt: string;
  dueAt: string;
  returnedAt: string | null;
  overdue: boolean;
  item: ItemRef;
}

// GET /api/requests (custodian)
export interface ManagedRequest {
  id: string;
  itemId: string;
  borrowerId: string;
  status: RequestStatus;
  createdAt: string;
  fulfilledAt: string | null;
  rejectReason: string | null;
  rejectedAt: string | null;
  cancelledAt: string | null;
  borrower: PersonRef;
  item: ItemRef;
}

// GET /api/loans (custodian)
export interface ManagedLoan {
  id: string;
  itemId: string;
  borrowerId: string;
  requestId: string;
  custodianId: string;
  status: "ACTIVE" | "RETURNED";
  checkedOutAt: string;
  dueAt: string;
  returnedAt: string | null;
  overdue: boolean;
  borrower: PersonRef;
  item: ItemRef;
}

// GET /api/inventory/summary (custodian, F-12)
export interface InventorySummaryCounts {
  totalItems: number;
  available: number;
  onLoan: number;
  maintenance: number;
  retired: number;
  overdue: number;
}

export interface OverdueLoanSummary {
  id: string;
  itemId: string;
  dueAt: string;
  checkedOutAt: string;
  item: ItemRef;
  borrower: PersonRef;
}

export interface InventorySummary {
  counts: InventorySummaryCounts;
  overdueLoans: OverdueLoanSummary[];
}
