import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { apiClient, ApiClientError } from "../api/client";
import { errorMessage, useApiList } from "../hooks/useApiList";
import { LoadingState } from "../components/common/LoadingState";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorState } from "../components/common/ErrorState";
import { StatusBadge } from "../components/common/StatusBadge";
import { Feedback } from "../components/common/Feedback";
import type { CatalogItem, ItemStatus } from "../types/domain";

type LifecycleTarget = Extract<ItemStatus, "AVAILABLE" | "MAINTENANCE" | "RETIRED">;

const STATUS_SUCCESS_MESSAGES: Record<LifecycleTarget, string> = {
  MAINTENANCE: "Item set to maintenance",
  AVAILABLE: "Item set to available",
  RETIRED: "Item retired",
};

export function CatalogPage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ItemStatus>("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");

  const queryParams = new URLSearchParams();
  if (searchQuery.trim()) queryParams.set("q", searchQuery.trim());
  if (statusFilter !== "ALL") queryParams.set("status", statusFilter);
  if (categoryFilter.trim()) queryParams.set("category", categoryFilter.trim());
  const qs = queryParams.toString();
  const itemsEndpoint = qs ? `/api/items?${qs}` : "/api/items";
  const hasActiveFilter =
    searchQuery.trim().length > 0 || statusFilter !== "ALL" || categoryFilter.trim().length > 0;

  const { data, loading, error, reload } = useApiList<CatalogItem[]>(itemsEndpoint);
  const [success, setSuccess] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState({ assetTag: "", name: "", description: "", category: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", category: "" });
  const [editFieldErrors, setEditFieldErrors] = useState<Record<string, string>>({});
  const [retiringId, setRetiringId] = useState<string | null>(null);

  const isBorrower = user?.role === "BORROWER";
  const isCustodian = user?.role === "CUSTODIAN";

  function openEdit(item: CatalogItem) {
    setSuccess(null);
    setFailure(null);
    setEditFieldErrors({});
    setRetiringId(null);
    setEditingId(item.id);
    setEditForm({ name: item.name, description: item.description, category: item.category ?? "" });
  }

  function closeEdit() {
    setEditingId(null);
    setEditFieldErrors({});
  }

  async function requestItem(item: CatalogItem) {
    setSuccess(null);
    setFailure(null);
    setBusyId(item.id);
    try {
      await apiClient("/api/requests", { method: "POST", body: JSON.stringify({ itemId: item.id }) });
      setSuccess("Request submitted");
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(null);
    setFailure(null);
    setFieldErrors({});
    setAdding(true);
    try {
      await apiClient("/api/items", {
        method: "POST",
        body: JSON.stringify({
          assetTag: form.assetTag,
          name: form.name,
          description: form.description,
          category: form.category.trim() || null,
        }),
      });
      setSuccess("Item added");
      setForm({ assetTag: "", name: "", description: "", category: "" });
      await reload();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 422 && Array.isArray(err.details)) {
        const next: Record<string, string> = {};
        for (const d of err.details as unknown as Array<{ path?: (string | number)[]; field?: string; message: string }>) {
          next[d.field ?? String(d.path?.[0] ?? "form")] = d.message;
        }
        setFieldErrors(next);
      } else {
        setFailure(errorMessage(err));
      }
    } finally {
      setAdding(false);
    }
  }

  async function saveEdit(item: CatalogItem) {
    setSuccess(null);
    setFailure(null);
    setEditFieldErrors({});

    const trimmedName = editForm.name.trim();
    if (trimmedName.length === 0 || trimmedName.length > 100) {
      setEditFieldErrors({ name: "Name must be between 1 and 100 characters." });
      return;
    }
    if (editForm.description.length > 1000) {
      setEditFieldErrors({ description: "Description cannot exceed 1000 characters." });
      return;
    }
    const trimmedCategory = editForm.category.trim();
    if (trimmedCategory.length > 50) {
      setEditFieldErrors({ category: "Category cannot exceed 50 characters." });
      return;
    }

    setBusyId(item.id);
    try {
      await apiClient(`/api/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: trimmedName,
          description: editForm.description,
          category: trimmedCategory.length > 0 ? trimmedCategory : null,
        }),
      });
      setSuccess("Item updated");
      closeEdit();
      await reload();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 422 && Array.isArray(err.details)) {
        const next: Record<string, string> = {};
        for (const d of err.details as unknown as Array<{ path?: (string | number)[]; field?: string; message: string }>) {
          next[d.field ?? String(d.path?.[0] ?? "form")] = d.message;
        }
        setEditFieldErrors(next);
      } else {
        setFailure(errorMessage(err));
        await reload();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function changeStatus(item: CatalogItem, targetStatus: LifecycleTarget) {
    setSuccess(null);
    setFailure(null);
    setBusyId(item.id);
    try {
      await apiClient(`/api/items/${item.id}/status`, {
        method: "POST",
        body: JSON.stringify({ status: targetStatus }),
      });
      setSuccess(STATUS_SUCCESS_MESSAGES[targetStatus]);
      if (targetStatus === "RETIRED") {
        setRetiringId(null);
        if (editingId === item.id) closeEdit();
      }
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusyId(null);
      await reload();
    }
  }

  return (
    <div className="page-container" data-testid="catalog-page">
      <header className="page-header">
        <h1 className="page-title">Equipment Catalog</h1>
        <p className="page-description">Browse equipment items and their availability.</p>
      </header>

      <Feedback success={success} error={failure} />

      {isCustodian && (
        <form className="inline-form" onSubmit={addItem} noValidate>
          <h2 className="section-title">Add item</h2>
          {(["assetTag", "name", "description", "category"] as const).map((field) => (
            <div className="form-group" key={field}>
              <label className="form-label" htmlFor={`add-${field}`}>
                {field === "assetTag"
                  ? "Asset tag"
                  : field === "name"
                    ? "Name"
                    : field === "description"
                      ? "Description"
                      : "Category"}
              </label>
              <input
                id={`add-${field}`}
                className="form-input"
                value={form[field]}
                maxLength={field === "category" ? 50 : undefined}
                placeholder={field === "category" ? "Optional" : undefined}
                data-testid={`add-item-${field === "assetTag" ? "asset-tag" : field}`}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                disabled={adding}
              />
              {fieldErrors[field] && <span className="field-error-text" role="alert">{fieldErrors[field]}</span>}
            </div>
          ))}
          <button type="submit" className="btn btn-primary" disabled={adding} data-testid="add-item-submit">
            {adding ? "Adding..." : "Add item"}
          </button>
        </form>
      )}

      <div className="filter-bar" role="search" aria-label="Filter catalog">
        <div className="filter-field">
          <label className="form-label" htmlFor="catalog-search-input">Search</label>
          <input
            id="catalog-search-input"
            type="search"
            className="form-input"
            placeholder="Search by name or asset tag"
            data-testid="catalog-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label className="form-label" htmlFor="catalog-status-filter">Status</label>
          <select
            id="catalog-status-filter"
            className="form-input"
            data-testid="catalog-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | ItemStatus)}
          >
            <option value="ALL">ALL</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="ON_LOAN">ON_LOAN</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
            <option value="RETIRED">RETIRED</option>
          </select>
        </div>
        <div className="filter-field">
          <label className="form-label" htmlFor="catalog-category-filter">Category</label>
          <input
            id="catalog-category-filter"
            type="search"
            className="form-input"
            placeholder="Filter by category"
            maxLength={50}
            data-testid="catalog-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          />
        </div>
      </div>

      {loading && <LoadingState />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && data && data.length === 0 && (
        <EmptyState message={hasActiveFilter ? "No matching items" : "No items in the catalog"} />
      )}
      {!loading && !error && data && data.length > 0 && (
        <table className="data-table" data-testid="catalog-table">
          <thead>
            <tr>
              <th>Asset tag</th><th>Name</th><th>Category</th><th>Description</th><th>Status</th>
              {(isBorrower || isCustodian) && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((item) => {
              const isOwner = isCustodian && user?.id === item.managedBy;
              const isBusy = busyId === item.id;
              return (
                <tr key={item.id} data-testid={`item-row-${item.assetTag}`}>
                  <td>{item.assetTag}</td>
                  <td>{item.name}</td>
                  <td data-testid={`item-category-${item.assetTag}`}>{item.category ?? "—"}</td>
                  <td>{item.description}</td>
                  <td><StatusBadge status={item.status} testId={`item-status-${item.assetTag}`} /></td>
                  {isBorrower && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary"
                        data-testid={`request-button-${item.assetTag}`}
                        disabled={item.status !== "AVAILABLE" || isBusy}
                        onClick={() => void requestItem(item)}
                      >
                        {isBusy ? "Requesting..." : "Request"}
                      </button>
                    </td>
                  )}
                  {isCustodian && (
                    <td>
                      {isOwner && (
                        <div className="action-stack">
                          <div className="action-group">
                            {item.status !== "RETIRED" && editingId !== item.id && (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                data-testid={`edit-item-button-${item.assetTag}`}
                                disabled={isBusy}
                                onClick={() => openEdit(item)}
                              >
                                Edit
                              </button>
                            )}
                            {item.status === "AVAILABLE" && (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                data-testid={`maintenance-item-button-${item.assetTag}`}
                                disabled={isBusy}
                                onClick={() => void changeStatus(item, "MAINTENANCE")}
                              >
                                {isBusy ? "Updating..." : "Maintenance"}
                              </button>
                            )}
                            {item.status === "MAINTENANCE" && (
                              <button
                                type="button"
                                className="btn btn-primary"
                                data-testid={`activate-item-button-${item.assetTag}`}
                                disabled={isBusy}
                                onClick={() => void changeStatus(item, "AVAILABLE")}
                              >
                                {isBusy ? "Updating..." : "Activate"}
                              </button>
                            )}
                            {(item.status === "AVAILABLE" || item.status === "MAINTENANCE") && retiringId !== item.id && (
                              <button
                                type="button"
                                className="btn btn-danger"
                                data-testid={`retire-item-button-${item.assetTag}`}
                                disabled={isBusy}
                                onClick={() => {
                                  setSuccess(null);
                                  setFailure(null);
                                  closeEdit();
                                  setRetiringId(item.id);
                                }}
                              >
                                Retire
                              </button>
                            )}
                          </div>

                          {editingId === item.id && (
                            <div className="inline-panel">
                              <div className="form-group">
                                <label className="form-label" htmlFor={`edit-name-${item.id}`}>Name</label>
                                <input
                                  id={`edit-name-${item.id}`}
                                  type="text"
                                  className={`form-input ${editFieldErrors.name ? "input-error" : ""}`}
                                  data-testid={`edit-item-name-${item.assetTag}`}
                                  value={editForm.name}
                                  maxLength={100}
                                  disabled={isBusy}
                                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                />
                                {editFieldErrors.name && (
                                  <span className="field-error-text" role="alert">{editFieldErrors.name}</span>
                                )}
                              </div>
                              <div className="form-group">
                                <label className="form-label" htmlFor={`edit-desc-${item.id}`}>Description</label>
                                <input
                                  id={`edit-desc-${item.id}`}
                                  type="text"
                                  className={`form-input ${editFieldErrors.description ? "input-error" : ""}`}
                                  data-testid={`edit-item-description-${item.assetTag}`}
                                  value={editForm.description}
                                  maxLength={1000}
                                  disabled={isBusy}
                                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                />
                                {editFieldErrors.description && (
                                  <span className="field-error-text" role="alert">{editFieldErrors.description}</span>
                                )}
                              </div>
                              <div className="form-group">
                                <label className="form-label" htmlFor={`edit-category-${item.id}`}>Category</label>
                                <input
                                  id={`edit-category-${item.id}`}
                                  type="text"
                                  className={`form-input ${editFieldErrors.category ? "input-error" : ""}`}
                                  data-testid={`edit-item-category-${item.assetTag}`}
                                  value={editForm.category}
                                  maxLength={50}
                                  placeholder="Optional"
                                  disabled={isBusy}
                                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                                />
                                {editFieldErrors.category && (
                                  <span className="field-error-text" role="alert">{editFieldErrors.category}</span>
                                )}
                              </div>
                              {editFieldErrors.form && (
                                <span className="field-error-text" role="alert">{editFieldErrors.form}</span>
                              )}
                              <div className="action-group">
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  data-testid={`save-item-button-${item.assetTag}`}
                                  disabled={isBusy}
                                  onClick={() => void saveEdit(item)}
                                >
                                  {isBusy ? "Saving..." : "Save"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  data-testid={`cancel-edit-item-button-${item.assetTag}`}
                                  disabled={isBusy}
                                  onClick={closeEdit}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}

                          {retiringId === item.id && (
                            <div className="inline-panel">
                              <p className="confirm-text">Confirm permanent retirement?</p>
                              <div className="action-group">
                                <button
                                  type="button"
                                  className="btn btn-danger"
                                  data-testid={`confirm-retire-button-${item.assetTag}`}
                                  disabled={isBusy}
                                  onClick={() => void changeStatus(item, "RETIRED")}
                                >
                                  {isBusy ? "Retiring..." : "Confirm retire"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  data-testid={`cancel-retire-button-${item.assetTag}`}
                                  disabled={isBusy}
                                  onClick={() => setRetiringId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
