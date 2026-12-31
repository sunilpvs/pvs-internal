import React from "react";
import SupportingDocumentLink from "./SupportingDocumentLink";
import { formatDate, getStatusLabel, getStatusClass, isFlagEnabled, getEmployeeDisplayName } from "../../pages/lms/lmsUtils";

const RequestHistoryPanel = ({ request, title = "Request detail" }) => {
  const requestData = request && Array.isArray(request) ? request[0] : request;

  if (!requestData) {
    return (
      <div className="lms-card">
        <h3>{title}</h3>
        <p>No request details are available.</p>
      </div>
    );
  }

  const statusText = requestData.status_name || getStatusLabel(requestData.status || requestData.status_id);

  return (
    <div className="lms-card">
      <h3>{title}</h3>

      <div className="lms-detail-grid">
        <div>
          <label>Leave reference</label>
          <strong>{requestData.leave_reference || "—"}</strong>
        </div>
        <div>
          <label>Leave title</label>
          <strong>{requestData.leave_title || requestData.leaveTitle || "—"}</strong>
        </div>
        <div>
          <label>Leave type</label>
          <strong>{requestData.leave_type_name || requestData.leaveTypeName || "—"}</strong>
        </div>
        <div>
          <label>Employee</label>
          <strong>{getEmployeeDisplayName(requestData)}</strong>
        </div>
        <div>
          <label>Approver</label>
          <strong>{requestData.approver_name || requestData.approverName || requestData.approver_email || requestData.approverEmail || "—"}</strong>
        </div>
        <div>
          <label>Dates</label>
          <strong>
            {formatDate(requestData.start_date || requestData.startDate)} - {formatDate(requestData.end_date || requestData.endDate)}
          </strong>
        </div>
        <div>
          <label>Leave status</label>
          <strong><span className={`lms-status-badge ${getStatusClass(requestData.status || requestData.status_id)}`}>{statusText}</span></strong>
        </div>
        {(requestData.cancellation_status || requestData.cancellation_reference || requestData.cancellation_request_id) && (
          <>
            <div>
              <label>Cancellation reference</label>
              <strong>{requestData.cancellation_reference || "—"}</strong>
            </div>
            <div>
              <label>Cancellation decision</label>
              <strong>{requestData.cancellation_status || "—"}</strong>
            </div>
            {requestData.cancellation_manager_comments && (
              <div className="lms-span-2">
                <label>Cancellation manager comments</label>
                <strong>{requestData.cancellation_manager_comments}</strong>
              </div>
            )}
          </>
        )}
        {requestData.planned_leave_days != null && <div><label>Requested days</label><strong>{requestData.planned_leave_days}</strong></div>}
        {requestData.event_type && <div><label>Event type</label><strong>{requestData.event_type.replace(/_/g, " ")}</strong></div>}
        {requestData.event_date && <div><label>Event date</label><strong>{formatDate(requestData.event_date)}</strong></div>}
        {requestData.expected_delivery_date && <div><label>Expected delivery</label><strong>{formatDate(requestData.expected_delivery_date)}</strong></div>}
        {requestData.previous_children != null && <div><label>Previous children</label><strong>{requestData.previous_children}</strong></div>}
        {requestData.relationship && <div><label>Relationship</label><strong>{requestData.relationship}</strong></div>}
        {requestData.supporting_document_url && (
          <div className="lms-span-2">
            <label>Supporting document</label>
            <SupportingDocumentLink requestId={requestData.id} />
            {requestData.document_verified != null && (
              <span className="lms-document-state">{isFlagEnabled(requestData.document_verified) ? "Verified" : "Not verified"}</span>
            )}
          </div>
        )}
        <div className="lms-span-2">
          <label>Reason</label>
          <strong>{requestData.reason || "—"}</strong>
        </div>
        <div className="lms-span-2">
          <label>Admin comments</label>
          <strong>{requestData.admin_comments || requestData.adminComments || "—"}</strong>
        </div>
      </div>

    </div>
  );
};

export default RequestHistoryPanel;
