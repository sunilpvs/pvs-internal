import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { leaveService } from "../../services/lms/leaveService";
import RequestHistoryPanel from "../../components/lms/RequestHistoryPanel";

const LmsRequestDetails = () => {
  const { requestId } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!requestId) {
      setRequest(null);
      setLoadError("A leave request ID or reference is required.");
      setLoading(false);
      return;
    }

    const fetchRequest = async () => {
      setLoading(true);
      try {
        setLoadError("");
        const response = await leaveService.getLeaveDetails(requestId);
        const payload = response?.data?.data ?? response?.data;
        const requestData = Array.isArray(payload)
          ? payload.find((item) =>
              String(item.id) === String(requestId) ||
              String(item.leave_reference || "").toLowerCase() === String(requestId).toLowerCase()
            )
          : payload;
        setRequest(requestData || null);
      } catch (error) {
        setLoadError(leaveService.getErrorMessage(error, "Unable to load this request."));
      } finally {
        setLoading(false);
      }
    };

    fetchRequest();
  }, [requestId]);

  if (loading) return <div className="lms-page container"><div className="lms-loader">Loading request details...</div></div>;
  if (loadError) return <div className="lms-page container"><div className="lms-card lms-error-state" role="alert">{loadError}</div></div>;

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>Request details</h2>
        </div>
      </div>

      <RequestHistoryPanel request={request} title="Leave request details" />
    </div>
  );
};

export default LmsRequestDetails;
