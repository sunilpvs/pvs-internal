import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { leaveService } from "../../services/lms/leaveService";
import { formatDate, getStatusLabel, getStatusClass, safeArray, getServerMessage, isFlagEnabled } from "./lmsUtils";

const FILTERS = [
  { key: "all", label: "All my requests" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "active", label: "Active" },
  { key: "cancelled", label: "Cancelled" },
  { key: "cancellation-requests", label: "Cancellation requests" },
];

const getEmployeeLeaveList = (filter) => {
  if (filter === "pending") return leaveService.getMyPendingLeaves(1, 50);
  if (filter === "approved") return leaveService.getMyApprovedLeaves(1, 50);
  if (filter === "rejected") return leaveService.getMyRejectedLeaves(1, 50);
  if (filter === "active") return leaveService.getMyActiveLeaves(1, 50);
  if (filter === "cancelled") return leaveService.getMyCancelledLeaves(1, 50);
  return leaveService.getMyLeaves(1, 50);
};

const LmsMyRequests = () => {
  const [activeFilter, setActiveFilter] = useState("all");
  const [requests, setRequests] = useState([]);
  const [cancellationRequests, setCancellationRequests] = useState([]);
  const [cancellationReasons, setCancellationReasons] = useState({});
  const [cancellationReferences, setCancellationReferences] = useState({});
  const [cancellationModalItem, setCancellationModalItem] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        setLoadError("");
        if (activeFilter === "cancellation-requests") {
          const response = await leaveService.getMyCancellationRequests(1, 50);
          setCancellationRequests(safeArray(response?.data));
          return;
        }

        const [response, cancellationsResponse] = await Promise.all([
          getEmployeeLeaveList(activeFilter),
          leaveService.getMyCancellationRequests(1, 50),
        ]);
        setRequests(safeArray(response?.data));
        setCancellationRequests(safeArray(cancellationsResponse?.data));
      } catch (error) {
        setLoadError(getServerMessage(error, "Unable to load your leave requests."));
        setRequests([]);
        setCancellationRequests([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRequests();
  }, [activeFilter]);

  const rows = requests;
  const query = searchQuery.trim().toLowerCase();
  const filteredRows = rows.filter((item) =>
    !query || String(item.leave_reference || "").toLowerCase().includes(query)
  );
  const filteredCancellationRequests = cancellationRequests.filter((item) =>
    !query || String(item.leave_reference || "").toLowerCase().includes(query)
  );

  const handleCancellation = async (item) => {
    const requestId = item.id;
    const reason = (cancellationReasons[requestId] || "").trim();
    if (!requestId || processingId === requestId) return;
    if (!reason) {
      toast.error("Enter a reason for cancelling this leave.");
      return;
    }

    setProcessingId(requestId);
    let response;
    try {
      response = await leaveService.requestCancellation(requestId, reason);
    } catch (error) {
      toast.error(getServerMessage(error, "Unable to submit the cancellation request."));
      setProcessingId(null);
      return;
    }

    setCancellationModalItem(null);
    setCancellationReasons((current) => ({ ...current, [requestId]: "" }));
    const cancellationData = response?.data?.data;
    const successMessage = response?.data?.message || "Leave cancellation request submitted.";
    toast.success(
      cancellationData?.cancellation_reference
        ? `${successMessage} Reference: ${cancellationData.cancellation_reference}`
        : successMessage
    );
    if (cancellationData?.cancellation_reference) {
      setCancellationReferences((current) => ({
        ...current,
        [requestId]: cancellationData.cancellation_reference,
      }));
    }
    try {
      const [leaveList, history] = await Promise.all([
        getEmployeeLeaveList(activeFilter),
        leaveService.getMyCancellationRequests(1, 50),
      ]);
      setRequests(safeArray(leaveList?.data));
      setCancellationRequests(safeArray(history?.data));
      setCancellationReasons((current) => ({ ...current, [requestId]: "" }));
    } catch (error) {
      toast.error(getServerMessage(error, "The cancellation request was submitted, but its history could not be refreshed."));
    } finally {
      setProcessingId(null);
    }
  };

  useEffect(() => {
    if (!cancellationModalItem) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape" && processingId !== cancellationModalItem.id) {
        setCancellationModalItem(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [cancellationModalItem, processingId]);

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>My leave requests</h2>
        </div>
        <Link to="/lms/apply" className="lms-primary-btn">Apply for leave</Link>
      </div>

      <div className="lms-search-bar">
        <label htmlFor="my-request-reference-search">Search by leave reference</label>
        <input
          id="my-request-reference-search"
          className="lms-search-input"
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="e.g. LR-00000123"
        />
      </div>

      <div className="lms-filter-row">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className={activeFilter === filter.key ? "lms-filter active" : "lms-filter"}
            onClick={() => setActiveFilter(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="lms-loader">Loading requests...</div>
      ) : loadError ? (
        <div className="lms-card lms-error-state" role="alert">{loadError}</div>
      ) : activeFilter === "cancellation-requests" ? (
        filteredCancellationRequests.length ? (
          <div className="lms-card">
            <div className="lms-table-scroll">
            <table className="lms-table lms-request-table lms-cancellation-history-table">
              <thead>
                <tr>
                  <th className="lms-reference-column">Cancellation reference</th>
                  <th className="lms-reference-column">Leave reference</th>
                  <th>Leave</th>
                  <th>Dates</th>
                  <th>Reason</th>
                  <th>Cancellation decision</th>
                  <th>Leave status</th>
                  <th>Manager comments</th>
                </tr>
              </thead>
              <tbody>
                {filteredCancellationRequests.map((item, index) => (
                  <tr key={item.cancellation_request_id || item.id || index}>
                    <td className="lms-reference-cell">{item.cancellation_reference || "—"}</td>
                    <td className="lms-reference-cell">{item.leave_reference || "—"}</td>
                    <td>{item.leave_title || item.leave_type_name || "Leave request"}</td>
                    <td>{formatDate(item.start_date)} - {formatDate(item.end_date)}</td>
                    <td>{item.reason || "—"}</td>
                    <td>{item.cancellation_status || "—"}</td>
                    <td>{item.leave_status_name || getStatusLabel(item.leave_status_code)}</td>
                    <td>{item.manager_comments || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        ) : (
          <div className="lms-card empty-state"><p>{cancellationRequests.length ? "No cancellation requests match that reference." : "No cancellation requests found."}</p></div>
        )
      ) : filteredRows.length ? (
        <div className="lms-card">
          <div className="lms-table-scroll">
          <table className="lms-table lms-request-table">
            <thead>
              <tr>
                <th className="lms-reference-column">Leave reference</th>
                <th>Leave title</th>
                <th>Leave type</th>
                <th>Dates</th>
                <th>Leave status</th>
                <th>Cancellation decision</th>
                <th>Approver</th>
                <th className="lms-action-column">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((item, index) => (
                <tr key={`${item.id || "request"}-${index}`}>
                  <td className="lms-reference-cell">{item.leave_reference || "—"}</td>
                  <td>{item.leave_title || item.leaveTitle || "Untitled leave"}</td>
                  <td>{item.leave_type_name || item.leaveTypeName || "—"}</td>
                  <td>
                    {formatDate(item.start_date || item.startDate)} - {formatDate(item.end_date || item.endDate)}
                  </td>
                  <td><span className={`lms-status-badge ${getStatusClass(item.status || item.status_id)}`}>{getStatusLabel(item.status || item.status_id)}</span></td>
                  <td>
                    {item.cancellation_status ? (
                      <>
                        <span className={`lms-status-badge ${getStatusClass(item.cancellation_status_code)}`}>{item.cancellation_status}</span>
                        <small className="lms-document-state">{item.cancellation_reference || cancellationReferences[item.id] || "—"}</small>
                        {item.cancellation_manager_comments && <small className="lms-document-state">{item.cancellation_manager_comments}</small>}
                      </>
                    ) : cancellationReferences[item.id] ? (
                      <span>
                        {cancellationReferences[item.id]} — status awaiting refresh
                      </span>
                    ) : "—"}
                  </td>
                  <td>{item.approver_name || item.approverName || item.approver_email || item.approverEmail || "—"}</td>
                  <td>
                    <div className="lms-request-actions">
                      <Link to={`/lms/request/${item.id || item.leave_reference}`} className="lms-link-btn">View details</Link>
                      {Number(item.status || item.status_id) === 17 && isFlagEnabled(item.is_active) &&
                        Number(item.cancellation_status_code) !== 16 &&
                        !(cancellationReferences[item.id] &&
                          (item.cancellation_status_code === null || item.cancellation_status_code === undefined)) && (
                          <button
                            type="button"
                            className="lms-danger-btn"
                            onClick={() => setCancellationModalItem(item)}
                            disabled={processingId === item.id}
                          >
                            Request cancellation
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        <div className="lms-card empty-state">
          <p>{rows.length ? "No requests match that reference." : "No requests match this filter."}</p>
        </div>
      )}

      {cancellationModalItem && (
        <div className="lms-modal-backdrop">
          <section
            className="lms-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancellation-modal-title"
            aria-describedby="cancellation-modal-description"
            tabIndex="-1"
          >
            <h3 id="cancellation-modal-title">Request leave cancellation</h3>
            <p id="cancellation-modal-description">
              {cancellationModalItem.leave_reference || "Leave request"} — {cancellationModalItem.leave_title || cancellationModalItem.leave_type_name || "Leave"}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleCancellation(cancellationModalItem);
              }}
            >
              <label className="lms-field-label" htmlFor="cancellation-modal-reason">Cancellation reason</label>
              <textarea
                id="cancellation-modal-reason"
                className="lms-textarea"
                rows={4}
                value={cancellationReasons[cancellationModalItem.id] || ""}
                onChange={(event) => setCancellationReasons((current) => ({
                  ...current,
                  [cancellationModalItem.id]: event.target.value,
                }))}
                required
                autoFocus
                disabled={processingId === cancellationModalItem.id}
              />
              <div className="lms-modal-actions">
                <button
                  type="button"
                  className="lms-secondary-btn"
                  onClick={() => setCancellationModalItem(null)}
                  disabled={processingId === cancellationModalItem.id}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="lms-danger-btn"
                  disabled={processingId === cancellationModalItem.id}
                >
                  {processingId === cancellationModalItem.id ? "Submitting..." : "Submit request"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default LmsMyRequests;
