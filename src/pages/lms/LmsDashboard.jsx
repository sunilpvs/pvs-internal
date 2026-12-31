import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { leaveService } from "../../services/lms/leaveService";
import { balanceService } from "../../services/lms/balanceService";
import { formatDate, getStatusLabel, safeArray, getServerMessage } from "./lmsUtils";

const LmsDashboard = () => {
  const [balanceRows, setBalanceRows] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [approvedRequests, setApprovedRequests] = useState([]);
  const [rejectedRequests, setRejectedRequests] = useState([]);
  const [upcomingLeaves, setUpcomingLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [balanceRes, pendingRes, approvedRes, rejectedRes, activeRes] = await Promise.all([
          balanceService.getBalance(new Date().getFullYear()),
          leaveService.getMyPendingLeaves(1, 10),
          leaveService.getMyApprovedLeaves(1, 10),
          leaveService.getMyRejectedLeaves(1, 10),
          leaveService.getMyActiveLeaves(1, 10),
        ]);

        setBalanceRows(safeArray(balanceRes?.data?.data || balanceRes?.data?.rows || balanceRes?.data?.items || balanceRes?.data));
        setPendingRequests(safeArray(pendingRes?.data?.data || pendingRes?.data?.items || pendingRes?.data));
        setApprovedRequests(safeArray(approvedRes?.data?.data || approvedRes?.data?.items || approvedRes?.data));
        setRejectedRequests(safeArray(rejectedRes?.data?.data || rejectedRes?.data?.items || rejectedRes?.data));
        setUpcomingLeaves(safeArray(activeRes?.data?.data || activeRes?.data?.items || activeRes?.data));
      } catch (error) {
        setLoadError(getServerMessage(error, "Unable to load the leave dashboard."));
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <div className="lms-page container"><div className="lms-loader">Loading dashboard...</div></div>;
  if (loadError) return <div className="lms-page container"><div className="lms-card lms-error-state" role="alert">{loadError}</div></div>;

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>Employee dashboard</h2>
        </div>
        <Link to="/lms/apply" className="lms-primary-btn">Apply for leave</Link>
      </div>

      <div className="lms-dashboard-grid">
        <div className="lms-card stat-card">
          <span>Current year balance</span>
          <strong>{balanceRows.length ? balanceRows.reduce((sum, item) => sum + Number(item.remaining_leaves || item.remainingLeaves || 0), 0) : 0}</strong>
        </div>
        <div className="lms-card stat-card">
          <span>Pending</span>
          <strong>{pendingRequests.length}</strong>
        </div>
        <div className="lms-card stat-card">
          <span>Approved</span>
          <strong>{approvedRequests.length}</strong>
        </div>
        <div className="lms-card stat-card">
          <span>Rejected</span>
          <strong>{rejectedRequests.length}</strong>
        </div>
      </div>

      <div className="lms-row-two">
        <div className="lms-card">
          <h3>Leave balance by type</h3>
          {balanceRows.length ? (
            <table className="lms-table">
              <thead>
                <tr>
                  <th>Leave type</th>
                  <th>Annual quota</th>
                  <th>Taken</th>
                  <th>Remaining</th>
                </tr>
              </thead>
              <tbody>
                {balanceRows.map((row, index) => (
                  <tr key={`${row.leave_type_name || row.leaveTypeName || "type"}-${index}`}>
                    <td>{row.leave_type_name || row.leaveTypeName || "—"}</td>
                    <td>{row.annual_quota ?? row.annualQuota ?? "—"}</td>
                    <td>{row.leaves_taken ?? row.leavesTaken ?? "—"}</td>
                    <td>{row.remaining_leaves ?? row.remainingLeaves ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No leave balance data is available.</p>
          )}
        </div>

        <div className="lms-card">
          <h3>Upcoming active leaves</h3>
          {upcomingLeaves.length ? (
            <ul className="lms-list">
              {upcomingLeaves.slice(0, 5).map((leave, index) => (
                <li key={`${leave.id || "leave"}-${index}`}>
                  <span>{leave.leave_title || leave.leaveTitle || "Untitled leave"}</span>
                  <small>{formatDate(leave.start_date || leave.startDate)} - {formatDate(leave.end_date || leave.endDate)}</small>
                  <small>{getStatusLabel(leave.status || leave.status_id)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p>No active upcoming leaves.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LmsDashboard;
