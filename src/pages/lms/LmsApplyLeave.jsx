import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { leaveTypeService } from "../../services/lms/leaveTypeService";
import { leaveService } from "../../services/lms/leaveService";
import { balanceService } from "../../services/lms/balanceService";
import { safeArray, calculateDayCount, getLeaveTypeCode, getServerMessage } from "./lmsUtils";

const EMPTY_FORM = {
  leaveTitle: "",
  leaveType: "",
  startDate: "",
  endDate: "",
  reason: "",
  eventType: "",
  expectedDeliveryDate: "",
  previousChildren: "",
  eventDate: "",
  relationship: "",
  supportingDocument: null,
};

const LmsApplyLeave = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balanceRows, setBalanceRows] = useState([]);
  const [managerInfo, setManagerInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [typesRes, managerRes] = await Promise.all([
          leaveTypeService.getCombo(),
          leaveService.getManagerInfo(),
        ]);

        const types = safeArray(typesRes?.data?.data || typesRes?.data?.items || typesRes?.data || typesRes?.data?.result);
        setLeaveTypes(types);
        setManagerInfo(managerRes?.data?.data || managerRes?.data || null);
      } catch (error) {
        setLoadError(getServerMessage(error, "Unable to load leave options."));
      } finally {
        setLoading(false);
      }
    };

    fetchOptions();
  }, []);

  const selectedType = leaveTypes.find((type) => String(type.id || type.leave_type_id) === String(form.leaveType));
  const leaveTypeCode = getLeaveTypeCode(selectedType);
  const requiresDocument = leaveTypeCode === "ML" || leaveTypeCode === "PL";
  const calendarDays = form.startDate && form.endDate ? calculateDayCount(form.startDate, form.endDate) : 0;
  const selectedTypeId = selectedType?.id || selectedType?.leave_type_id;
  const currentBalance = balanceRows.find((row) =>
    (selectedTypeId != null && row.leave_type_id != null && String(row.leave_type_id) === String(selectedTypeId)) ||
    getLeaveTypeCode({ leave_type_name: row.leave_type_name || row.leaveTypeName }) === leaveTypeCode
  );

  useEffect(() => {
    if (!["CL", "SL"].includes(leaveTypeCode)) {
      setBalanceRows([]);
      return;
    }

    let active = true;
    const fetchBalance = async () => {
      setBalanceLoading(true);
      try {
        const response = await balanceService.getBalance(new Date().getFullYear());
        if (active) setBalanceRows(safeArray(response?.data));
      } catch (error) {
        if (active) {
          setBalanceRows([]);
          toast.error(balanceService.getErrorMessage(error, "Unable to load the current-year leave balance."));
        }
      } finally {
        if (active) setBalanceLoading(false);
      }
    };

    fetchBalance();
    return () => { active = false; };
  }, [leaveTypeCode]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "leaveType" ? {
        eventType: "",
        expectedDeliveryDate: "",
        previousChildren: "",
        eventDate: "",
        relationship: "",
        supportingDocument: null,
      } : {}),
    }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    const extension = file?.name.split(".").pop()?.toLowerCase();
    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    const allowedExtensions = ["pdf", "jpg", "jpeg", "png"];
    if (file && (!allowedExtensions.includes(extension) || (file.type && !allowedTypes.includes(file.type)))) {
      toast.error("Choose a PDF, JPG, or PNG document.");
      event.target.value = "";
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      toast.error("The supporting document must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }
    setForm((current) => ({ ...current, supportingDocument: file }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.endDate < form.startDate) {
      toast.error("The end date cannot be before the start date.");
      return;
    }
    if (requiresDocument && !form.supportingDocument) {
      toast.error("A supporting document is required for this leave type.");
      return;
    }
    setSubmitting(true);

    try {
      const requestFields = {
        leaveTitle: form.leaveTitle,
        startDate: form.startDate,
        endDate: form.endDate,
        leaveType: Number(form.leaveType),
        reason: form.reason,
      };
      let payload = requestFields;

      if (form.supportingDocument || leaveTypeCode === "ML" || leaveTypeCode === "PL") {
        payload = new FormData();
        Object.entries(requestFields).forEach(([key, value]) => payload.append(key, value));
        if (form.supportingDocument) payload.append("supportingDocument", form.supportingDocument);
      }

      if (leaveTypeCode === "BL") {
        payload.relationship = form.relationship;
      } else if (leaveTypeCode === "ML" || leaveTypeCode === "PL") {
        payload.append("eventType", form.eventType);
        if (form.eventType === "MATERNITY_BIRTH") {
          payload.append("expectedDeliveryDate", form.expectedDeliveryDate);
          payload.append("previousChildren", form.previousChildren);
        } else {
          payload.append("eventDate", form.eventDate);
        }
      }

      const response = await leaveService.createLeave(payload);
      const message = response?.data?.message || "Leave request created successfully.";
      const leaveReference = response?.data?.data?.leave_reference;
      toast.success(leaveReference ? `${message} Reference: ${leaveReference}` : message);
      setForm(EMPTY_FORM);
      navigate("/lms/my-requests");
    } catch (error) {
      toast.error(getServerMessage(error, "Unable to create the leave request."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="lms-page container"><div className="lms-loader">Loading leave form...</div></div>;
  if (loadError) return <div className="lms-page container"><div className="lms-card lms-error-state" role="alert">{loadError}</div></div>;

  return (
    <div className="lms-page container">
      <div className="lms-header-row">
        <div>
          <p className="lms-eyebrow">Leave Management System</p>
          <h2>Apply for leave</h2>
        </div>
        <Link to="/lms/my-requests" className="lms-secondary-btn">My leave requests</Link>
      </div>

      <form className="lms-card lms-form" onSubmit={handleSubmit}>
        <p className="lms-help-text">Fields marked <span aria-hidden="true">*</span> are required.</p>
        <div className="lms-form-grid">
          <div>
            <label htmlFor="leaveTitle">Leave title <span aria-hidden="true">*</span></label>
            <input id="leaveTitle" name="leaveTitle" value={form.leaveTitle} onChange={handleChange} required />
          </div>
          <div>
            <label htmlFor="leaveType">Leave type <span aria-hidden="true">*</span></label>
            <select id="leaveType" name="leaveType" value={form.leaveType} onChange={handleChange} required>
              <option value="">Select a leave type</option>
              {leaveTypes.map((type) => (
                <option key={type.id || type.leave_type_id} value={type.id || type.leave_type_id}>
                  {type.name || type.leave_type_name || "Leave type"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="startDate">Start date <span aria-hidden="true">*</span></label>
            <input id="startDate" type="date" name="startDate" value={form.startDate} onChange={handleChange} required />
          </div>
          <div>
            <label htmlFor="endDate">End date <span aria-hidden="true">*</span></label>
            <input id="endDate" type="date" name="endDate" value={form.endDate} min={form.startDate || undefined} onChange={handleChange} required />
          </div>
          <div className="lms-span-2">
            <label htmlFor="reason">Reason <span aria-hidden="true">*</span></label>
            <textarea id="reason" name="reason" value={form.reason} onChange={handleChange} rows="4" required />
          </div>
          <div className="lms-span-2">
            <label>Calendar days in selected range (preview)</label>
            <div className="lms-readout">{calendarDays || 0} day(s); policy day counts are calculated by the leave service.</div>
          </div>
          {leaveTypeCode === "ML" && (
            <>
              <div>
                <label htmlFor="eventType">Maternity event <span aria-hidden="true">*</span></label>
                <select id="eventType" name="eventType" value={form.eventType} onChange={handleChange} required>
                  <option value="">Select event</option>
                  <option value="MATERNITY_BIRTH">Birth</option>
                  <option value="MATERNITY_MISCARRIAGE">Miscarriage</option>
                  <option value="MATERNITY_TERMINATION">Medical termination</option>
                </select>
              </div>
              {form.eventType === "MATERNITY_BIRTH" ? (
                <>
                  <div>
                    <label htmlFor="expectedDeliveryDate">Expected delivery date <span aria-hidden="true">*</span></label>
                    <input id="expectedDeliveryDate" type="date" name="expectedDeliveryDate" value={form.expectedDeliveryDate} onChange={handleChange} required />
                  </div>
                  <div>
                    <label htmlFor="previousChildren">Previous children <span aria-hidden="true">*</span></label>
                    <input id="previousChildren" type="number" min="0" step="1" name="previousChildren" value={form.previousChildren} onChange={handleChange} required />
                  </div>
                </>
              ) : form.eventType ? (
                <div>
                  <label htmlFor="eventDate">Event date <span aria-hidden="true">*</span></label>
                  <input id="eventDate" type="date" name="eventDate" value={form.eventDate} onChange={handleChange} required />
                </div>
              ) : null}
              <p className="lms-policy-note lms-span-2">Maternity leave requires a supporting document. Eligibility and entitlement are validated by the leave service.</p>
            </>
          )}
          {leaveTypeCode === "PL" && (
            <>
              <div>
                <label htmlFor="eventType">Paternity event <span aria-hidden="true">*</span></label>
                <select id="eventType" name="eventType" value={form.eventType} onChange={handleChange} required>
                  <option value="">Select event</option>
                  <option value="PATERNITY_BIRTH">Birth</option>
                  <option value="PATERNITY_ADOPTION">Adoption</option>
                </select>
              </div>
              <div>
                <label htmlFor="eventDate">Event date <span aria-hidden="true">*</span></label>
                <input id="eventDate" type="date" name="eventDate" value={form.eventDate} onChange={handleChange} required />
              </div>
              <p className="lms-policy-note lms-span-2">Paternity leave requires a supporting document. Service eligibility, event limits, and dates are validated by the leave service.</p>
            </>
          )}
          {leaveTypeCode === "BL" && (
            <div>
              <label htmlFor="relationship">Relationship <span aria-hidden="true">*</span></label>
              <select id="relationship" name="relationship" value={form.relationship} onChange={handleChange} required>
                <option value="">Select relationship</option>
                <option value="Parent">Parent</option>
                <option value="Sibling">Sibling</option>
                <option value="Spouse">Spouse</option>
                <option value="Child">Child</option>
              </select>
            </div>
          )}
          {["SL", "ML", "PL"].includes(leaveTypeCode) && (
            <div className="lms-span-2">
              <label htmlFor="supportingDocument">
                Supporting document{requiresDocument ? " (required)" : " (if required by policy)"}
              </label>
              <input
                id="supportingDocument"
                name="supportingDocument"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFileChange}
                required={requiresDocument}
              />
              <small className="lms-help-text">PDF, JPG, or PNG; maximum 10 MB. Sick leave documentation may be required based on working days; the server validates this policy.</small>
            </div>
          )}
          {leaveTypeCode === "CL" && (
            <p className="lms-policy-note lms-span-2">Casual leave has a 12-day calendar-year entitlement. The service validates working-day usage and any balance exception.</p>
          )}
          {["CL", "SL"].includes(leaveTypeCode) && (
            <div className="lms-span-2 lms-policy-note" aria-live="polite">
              <strong>Current-year {selectedType?.leave_type_name || selectedType?.name} balance: </strong>
              {balanceLoading
                ? "Loading..."
                : currentBalance
                  ? `${currentBalance.remaining_leaves ?? currentBalance.remainingLeaves ?? "—"} day(s) remaining`
                  : "No balance row is available."}
            </div>
          )}
          {leaveTypeCode === "SL" && (
            <p className="lms-policy-note lms-span-2">Sick leave has a 12-day calendar-year entitlement. A medical certificate is required for requests exceeding 3 working days; the service validates eligibility, working days, and documentation.</p>
          )}
          {leaveTypeCode === "ML" && (
            <p className="lms-policy-note lms-span-2">
              Birth entitlement is 26 weeks for the first or second child and 12 weeks for a third or subsequent child; leave may start no more than 8 weeks before expected delivery. Miscarriage and medical termination entitlement is 6 weeks. Service eligibility is validated by the leave service.
            </p>
          )}
          {leaveTypeCode === "PL" && (
            <p className="lms-policy-note lms-span-2">Paternity leave is up to 3 working days per event. Eligibility requires over one year of continuous service, leave must start within 30 days of the event, and no more than two events are allowed. The leave service validates these rules.</p>
          )}
          {leaveTypeCode === "BL" && (
            <p className="lms-policy-note lms-span-2">Bereavement leave is up to 11 continuous calendar days; weekends and public holidays are included.</p>
          )}
        </div>

        <div className="lms-manager-box">
          <h4>Manager information</h4>
          <p>
            {managerInfo ? (
              <>
                {managerInfo.name || managerInfo.employee_name || "Manager"} <br />
                {managerInfo.email || managerInfo.manager_email || "No manager assigned"}
              </>
            ) : (
              "No manager information is available."
            )}
          </p>
        </div>

        <div className="lms-actions">
          <button type="submit" className="lms-primary-btn" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit leave request"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default LmsApplyLeave;
