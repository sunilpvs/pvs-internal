import React, { useEffect, useState } from "react";
import { balanceService } from "../../services/lms/balanceService";

const LmsBalance = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchBalance = async () => {
      try {
        setLoading(true);
        setLoadError("");
        const response = await balanceService.getBalance(year);
        const payload = response?.data?.data || response?.data?.items || response?.data || [];
        setRows(Array.isArray(payload) ? payload : []);
      } catch (error) {
        setLoadError(balanceService.getErrorMessage(error));
        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBalance();
  }, [year]);

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>My leave balance</h2>
        </div>
        <select value={year} onChange={(event) => setYear(Number(event.target.value))} className="lms-select">
          {[year - 1, year, year + 1].map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="lms-loader">Loading leave balance...</div>
      ) : loadError ? (
        <div className="lms-card lms-error-state" role="alert">{loadError}</div>
      ) : rows.length ? (
        <div className="lms-card">
          <table className="lms-table">
            <thead>
              <tr>
                <th>Leave type</th>
                <th>Annual quota</th>
                <th>Leaves taken</th>
                <th>Remaining leaves</th>
                <th>Year</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.leave_type_name || row.leaveTypeName || "balance"}-${index}`}>
                  <td>{row.leave_type_name || row.leaveTypeName || "—"}</td>
                  <td>{row.annual_quota ?? row.annualQuota ?? "—"}</td>
                  <td>{row.leaves_taken ?? row.leavesTaken ?? "—"}</td>
                  <td>{row.remaining_leaves ?? row.remainingLeaves ?? "—"}</td>
                  <td>{row.year ?? year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="lms-card empty-state"><p>No balance rows were returned for this year.</p></div>
      )}
    </div>
  );
};

export default LmsBalance;
