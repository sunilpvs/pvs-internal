import React from "react";
import { NavLink, Outlet } from "react-router-dom";

const LmsLayout = () => {
  return (
    <div className="lms-shell">
      <aside className="lms-sidebar">
        <h3>Leave Management</h3>
        <nav className="lms-nav">
          <NavLink to="/lms/dashboard">Dashboard</NavLink>
          <NavLink to="/lms/apply">Apply for Leave</NavLink>
          <NavLink to="/lms/my-requests">My Leave Requests</NavLink>
          <NavLink to="/lms/my-balance">My Leave Balance</NavLink>
          <NavLink to="/lms/approval-inbox">Approval Inbox</NavLink>
        </nav>
      </aside>

      <main className="lms-content">
        <Outlet />
      </main>
    </div>
  );
};

export default LmsLayout;
