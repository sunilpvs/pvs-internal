import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { leaveService } from "../../services/lms/leaveService";
import { formatDate, safeArray, getServerMessage, isFlagEnabled, getEmployeeDisplayName } from "./lmsUtils";

const LmsApprovalInbox = () => {
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [approvedLeaves, setApprovedLeaves] = useState([]);
  const [rejectedLeaves, setRejectedLeaves] = useState([]);
  const [cancellationRequests, setCancellationRequests] = useState([]);
  const [activeQueue, setActiveQueue] = useState("leaves");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [processingKey, setProcessingKey] = useState(null);
  const [managerComments, setManagerComments] = useState({});
  const [searchQuery, setSearchQuery] = useState("");

  const matchesLeaveReference = (item) => {
    const query = searchQuery.trim().toLowerCase();
    return !query || String(item.leave_reference || "").toLowerCase().includes(query);
  };

  const refreshInbox = useCallback(async () => {
    const [pendingRes, approvedRes, rejectedRes, cancellationRes] = await Promise.all([
      leaveService.getPendingApprovals(1, 50),
      leaveService.getApprovedLeaves(1, 50),
      leaveService.getRejectedLeaves(1, 50),
      leaveService.getCancellationRequests(1, 50),
    ]);
    setPendingLeaves(safeArray(pendingRes?.data));
    setApprovedLeaves(safeArray(approvedRes?.data));
    setRejectedLeaves(safeArray(rejectedRes?.data));
    setCancellationRequests(safeArray(cancellationRes?.data));
  }, []);

  useEffect(() => {
    refreshInbox()
      .catch((error) => setLoadError(getServerMessage(error, "Unable to load approval inbox.")))
      .finally(() => setLoading(false));
  }, [refreshInbox]);

  const handleDecision = async (item, decision) => {
    const requestId = item.id || item.leave_request_id;
    const requestKey = `leave-${requestId}`;
    const comment = managerComments[requestKey] || "";
    const requiresComment = isFlagEnabled(item.balance_exception_required);

    if (!requestId || processingKey === requestKey) return;
    if (decision === "approve" && requiresComment && !comment.trim()) {
      toast.error("Add a comment to authorize this balance exception.");
      return;
    }

    setProcessingKey(requestKey);
    try {
      if (decision === "approve") {
        await leaveService.approveLeave(requestId, comment);
      } else {
        await leaveService.rejectLeave(requestId, comment);
      }
    } catch (error) {
      toast.error(getServerMessage(error, leaveService.getErrorMessage(error)));
      setProcessingKey(null);
      return;
    }

    toast.success(`Leave request ${decision}d successfully.`);
    try {
      await refreshInbox();
    } catch (error) {
      toast.error(getServerMessage(error, "The decision was saved, but the approval lists could not be refreshed."));
    } finally {
      setProcessingKey(null);
    }
  };

  const handleCancellationDecision = async (item, decision) => {
    const cancellationId = item.cancellation_request_id || item.id;
    const requestKey = `cancellation-${cancellationId}`;
    if (!cancellationId || processingKey === requestKey) return;

    setProcessingKey(requestKey);
    try {
      const comment = managerComments[requestKey] || "";
      if (decision === "approve") {
        await leaveService.approveCancellation(cancellationId, comment);
      } else {
        await leaveService.rejectCancellation(cancellationId, comment);
      }
    } catch (error) {
      toast.error(getServerMessage(error, "Unable to process this cancellation."));
      setProcessingKey(null);
      return;
    }

    toast.success(`Cancellation ${decision}d successfully.`);
    try {
      await refreshInbox();
    } catch (error) {
      toast.error(getServerMessage(error, "The cancellation decision was saved, but the approval lists could not be refreshed."));
    } finally {
      setProcessingKey(null);
    }
  };

  const setComment = (key, value) => setManagerComments((current) => ({ ...current, [key]: value }));

  const renderLeaveItems = (items) => {
    const filteredItems = items.filter(matchesLeaveReference);
    if (!filteredItems.length) {
      return <p>{items.length ? "No leave requests match that reference." : "No leave requests found."}</p>;
    }

    return (
      <div className="lms-list-stack">
        {filteredItems.map((item, index) => (
          <div key={`leave-${item.id || index}`} className="lms-card nested-card">
            <div className="lms-request-topline">
              <div>
                <strong>{getEmployeeDisplayName(item)}</strong>
                <small>{item.employee_email || item.employeeEmail || "—"}</small>
              </div>
              <span className="lms-badge">Leave</span>
            </div>
            <p>{item.leave_title || item.leaveTitle || "Leave request"} · {item.leave_type_name || item.leaveTypeName || "—"}</p>
            <p>{formatDate(item.start_date || item.startDate)} - {formatDate(item.end_date || item.endDate)}</p>
            <p>Requested days: {item.planned_leave_days ?? item.plannedLeaveDays ?? "—"}</p>
            <p>{item.reason || "No reason provided."}</p>
            {item.event_type && <p>Event: {item.event_type.replace(/_/g, " ")}</p>}
            {item.event_date && <p>Event date: {formatDate(item.event_date)}</p>}
            {item.expected_delivery_date && <p>Expected delivery: {formatDate(item.expected_delivery_date)}</p>}
            {item.previous_children != null && <p>Previous children: {item.previous_children}</p>}
            {item.relationship && <p>Relationship: {item.relationship}</p>}
            {item.admin_comments && <p>Existing comments: {item.admin_comments}</p>}
            {item.document_verified != null && (
              <p>Document verification: {isFlagEnabled(item.document_verified) ? "Verified" : "Not verified"}</p>
            )}
            {isFlagEnabled(item.balance_exception_required) && (
              <p className="lms-policy-note">This request exceeds the available balance. A manager comment is required to approve.</p>
            )}
            <label className="lms-field-label" htmlFor={`manager-comment-leave-${item.id}`}>
              Manager comments{isFlagEnabled(item.balance_exception_required) ? " (required to approve)" : ""}
            </label>
            <textarea
              id={`manager-comment-leave-${item.id}`}
              className="lms-textarea"
              value={managerComments[`leave-${item.id}`] || ""}
              onChange={(event) => setComment(`leave-${item.id}`, event.target.value)}
              placeholder="Add a comment for the employee"
              rows={3}
              disabled={processingKey === `leave-${item.id}`}
            />
            <div className="lms-actions-inline">
              <Link to={`/lms/request/${item.id}`} className="lms-link-btn">Open details</Link>
              <button
                type="button"
                className="lms-success-btn"
                onClick={() => handleDecision(item, "approve")}
                disabled={processingKey === `leave-${item.id}`}
              >
                Approve
              </button>
              <button
                type="button"
                className="lms-danger-btn"
                onClick={() => handleDecision(item, "reject")}
                disabled={processingKey === `leave-${item.id}`}
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderCancellationItems = () => {
    const filteredRequests = cancellationRequests.filter(matchesLeaveReference);
    if (!filteredRequests.length) {
      return <p>{cancellationRequests.length ? "No cancellation requests match that reference." : "No cancellation requests found."}</p>;
    }
    return (
      <div className="lms-list-stack">
        {filteredRequests.map((item, index) => {
          const cancellationId = item.cancellation_request_id || item.id;
          const requestKey = `cancellation-${cancellationId}`;
          const isPendingCancellation = item.cancellation_status_code === 16;
          const cancellationBadgeClass = {
            Pending: "pending",
            Approved: "approved",
            Rejected: "rejected",
          }[item.cancellation_status] || "unknown";
          return (
            <div key={requestKey || index} className="lms-card nested-card">
              <div className="lms-request-topline">
                <div>
                  <strong>{getEmployeeDisplayName(item)}</strong>
                  <small>{item.employee_email || "—"}</small>
                </div>
                <span className="lms-badge">Cancellation</span>
              </div>
              <p>Cancellation reference: {item.cancellation_reference || "—"}</p>
              <p>
                Leave reference:{" "}
                {item.leave_reference ? (
                  <Link to={`/lms/request/${item.leave_request_id || item.leave_reference}`}>{item.leave_reference}</Link>
                ) : "—"}
              </p>
              <p>{item.leave_title || "Leave request"} · {item.leave_type_name || "—"}</p>
              <p>{formatDate(item.start_date)} - {formatDate(item.end_date)}</p>
              <p>Reason: {item.reason || item.cancellation_reason || "No reason provided."}</p>
              <p>
                Leave status: {item.leave_status_name || "—"}
              </p>
              <p>
                Cancellation decision:{" "}
                <span className={`lms-status-badge ${cancellationBadgeClass}`}>
                  {item.cancellation_status || "—"}
                </span>
              </p>
              <p>Manager comments: {item.cancellation_manager_comments || item.manager_comments || "—"}</p>
              {isPendingCancellation && (
                <>
                  <label className="lms-field-label" htmlFor={`manager-comment-${requestKey}`}>Manager comments</label>
                  <textarea
                    id={`manager-comment-${requestKey}`}
                    className="lms-textarea"
                    value={managerComments[requestKey] || ""}
                    onChange={(event) => setComment(requestKey, event.target.value)}
                    rows={3}
                    disabled={processingKey === requestKey}
                  />
                  <div className="lms-actions-inline">
                    <button type="button" className="lms-success-btn" onClick={() => handleCancellationDecision(item, "approve")} disabled={processingKey === requestKey}>Approve cancellation</button>
                    <button type="button" className="lms-danger-btn" onClick={() => handleCancellationDecision(item, "reject")} disabled={processingKey === requestKey}>Reject cancellation</button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderReadOnlyItems = (items) => {
    const filteredItems = items.filter(matchesLeaveReference);
    if (!filteredItems.length) {
      return <p>{items.length ? "No leave requests match that reference." : "No leave requests found."}</p>;
    }
    return (
      <div className="lms-list-stack">
        {filteredItems.map((item, index) => (
          <div key={`leave-${item.id || index}`} className="lms-card nested-card">
            <div className="lms-request-topline">
              <div>
                <strong>{getEmployeeDisplayName(item)}</strong>
                <small>{item.employee_email || item.employeeEmail || "—"}</small>
              </div>
              <span className={`lms-status-badge ${activeQueue === "approved" ? "approved" : "rejected"}`}>{activeQueue === "approved" ? "Approved" : "Rejected"}</span>
            </div>
            <p>{item.leave_title || item.leaveTitle || "Leave request"} · {item.leave_type_name || item.leaveTypeName || "—"}</p>
            <p>{formatDate(item.start_date || item.startDate)} - {formatDate(item.end_date || item.endDate)}</p>
            <p>{item.reason || "No reason provided."}</p>
            {item.admin_comments && <p>Manager comments: {item.admin_comments}</p>}
            <Link to={`/lms/request/${item.id}`} className="lms-link-btn">Open details</Link>
          </div>
        ))}
      </div>
    );
  };

  if (loading) return <div className="lms-page container"><div className="lms-loader">Loading approval inbox...</div></div>;
  if (loadError) return <div className="lms-page container"><div className="lms-card lms-error-state" role="alert">{loadError}</div></div>;

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>Approval inbox</h2>
        </div>
      </div>

      <div className="lms-search-bar">
        <label htmlFor="approval-reference-search">Search by leave reference</label>
        <input
          id="approval-reference-search"
          className="lms-search-input"
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="e.g. LR-00000123"
        />
      </div>

      <div className="lms-filter-row" role="tablist" aria-label="Approval queues">
        <button type="button" role="tab" aria-selected={activeQueue === "leaves"} className={activeQueue === "leaves" ? "lms-filter active" : "lms-filter"} onClick={() => setActiveQueue("leaves")}>
          Pending ({pendingLeaves.length})
        </button>
        <button type="button" role="tab" aria-selected={activeQueue === "cancellations"} className={activeQueue === "cancellations" ? "lms-filter active" : "lms-filter"} onClick={() => setActiveQueue("cancellations")}>
          Cancellation requests ({cancellationRequests.length})
        </button>
        <button type="button" role="tab" aria-selected={activeQueue === "approved"} className={activeQueue === "approved" ? "lms-filter active" : "lms-filter"} onClick={() => setActiveQueue("approved")}>
          Approved ({approvedLeaves.length})
        </button>
        <button type="button" role="tab" aria-selected={activeQueue === "rejected"} className={activeQueue === "rejected" ? "lms-filter active" : "lms-filter"} onClick={() => setActiveQueue("rejected")}>
          Rejected ({rejectedLeaves.length})
        </button>
      </div>

      <div className="lms-card">
        <h3>
          {activeQueue === "leaves" ? "New leave requests"
            : activeQueue === "cancellations" ? "Cancellation requests"
              : activeQueue === "approved" ? "Approved leave requests" : "Rejected leave requests"}
        </h3>
        {activeQueue === "leaves" ? renderLeaveItems(pendingLeaves)
          : activeQueue === "cancellations" ? renderCancellationItems()
            : renderReadOnlyItems(activeQueue === "approved" ? approvedLeaves : rejectedLeaves)}
      </div>
    </div>
  );
};

export default LmsApprovalInbox;
