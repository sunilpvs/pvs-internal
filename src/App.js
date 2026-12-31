import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./pages/Home";
import About from "./pages/About";
import Services from "./pages/Services";
import Careers from "./pages/Careers";
import Contact from "./pages/Contact";
import AccessDenied from "./pages/accessRequest/AccessDenied";
import PageNotFound from "./pages/errors/PageNotFound";
import LoginForm from "./components/auth/LoginForm";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import HolidayCalendar from "./pages/HolidayCalendar";
import UnderDevelopment from "./pages/UnderDevelopment";

import UserLicenses from "./pages/userLicenses/UserLicenses";

import Header from "./components/Header";
import Footer from "./components/Footer";
import LmsLayout from "./pages/lms/LmsLayout";
import LmsDashboard from "./pages/lms/LmsDashboard";
import LmsApplyLeave from "./pages/lms/LmsApplyLeave";
import LmsMyRequests from "./pages/lms/LmsMyRequests";
import LmsRequestDetails from "./pages/lms/LmsRequestDetails";
import LmsBalance from "./pages/lms/LmsBalance";
import LmsApprovalInbox from "./pages/lms/LmsApprovalInbox";
import FinancialInformation from "./pages/FinancialInformation";
import Attendance from "./pages/Attendance";

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" reverseOrder={false} />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginForm />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/under-development" element={<UnderDevelopment />} />

        <Route
          path="/holiday-calendar"
          element={
            <ProtectedRoute>
              <HolidayCalendar />
            </ProtectedRoute>
          }
        />

        <Route
          path="/financial-information"
          element={
            <ProtectedRoute>
              <FinancialInformation />
            </ProtectedRoute>
          }
        />

        <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
        <Route path="/hr/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
        <Route path="/manager/attendance-approvals" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />

        <Route
          path="/user-licenses"
          element={
            <ProtectedRoute>
              <UserLicenses />
            </ProtectedRoute>
          }
        />

        <Route
          path="/lms"
          element={
            <ProtectedRoute>
              <LmsLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<LmsDashboard />} />
          <Route path="apply" element={<LmsApplyLeave />} />
          <Route path="my-requests" element={<LmsMyRequests />} />
          <Route path="request/:requestId" element={<LmsRequestDetails />} />
          <Route path="my-balance" element={<LmsBalance />} />
          <Route path="approval-inbox" element={<LmsApprovalInbox />} />
        </Route>

        <Route path="*" element={<PageNotFound />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
