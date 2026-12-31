# AI Prompt: Leave Management System Frontend Integration

You are building the frontend for an existing Leave Management System (LMS) API.
Create a production-ready, responsive employee and manager experience using the API contract below. Do not invent backend behavior. Keep identity and authorization controlled by the authenticated JWT.

## Product Goal

Build an LMS where:

- Every authenticated LMS user has the base employee role.
- Every user can apply for and manage their own leave requests.
- A manager can also approve or reject leave and modification requests assigned to that manager.
- A manager must be able to use the employee workflow for their own leave. Being a manager must not remove or replace the employee experience.
- Employees must never be able to view, create, modify, approve, reject, or retrieve the history of another employee's request by changing an email, ID, or root request ID in the UI.
- The frontend must not expose an employee selector for employee leave creation or modification creation.

The authenticated user is the source of truth for employee identity. The frontend must not send an employee email in a create request and must not treat a user-entered email as authorization.

## Authorization Rules

All LMS endpoints require:

```text
Authorization: Bearer <jwt_token>
```

The backend requires the authenticated user to have:

```text
module_id = 2
user_role_id = 5
role name = BASE_EMPLOYEE
enabled = 1
```

Use the backend response as authoritative:

- `401`: unauthenticated, expired, or invalid token.
- `403`: authenticated user does not have LMS base employee access or is not allowed to act on the resource.
- `400`: invalid request or business validation error.
- `404`: resource not found or not visible to the current user.
- `409`: duplicate active or pending leave request.
- `405`: unsupported HTTP method.
- `500`: unexpected server error.

Never make approval decisions in the frontend. The server decides whether the current user is the assigned approver.

## Recommended Application Shell

Use a clear LMS navigation with separate employee and approval areas.

### Always available to a base employee

- Dashboard
- Apply for Leave
- My Leave Requests
- My Leave History
- My Leave Balance
- My Profile or Manager Information

### Available when the authenticated user has assigned approval work

- Approval Inbox
- Approved Team Leaves
- Rejected Team Leaves
- Approval Request Details

Do not hide the employee navigation when the user is a manager. Show a manager indicator or approval badge only when approval work exists; do not use the presence of a manager screen to change the user's employee identity.

## Employee Experience

### Employee dashboard

Show:

- Current year leave balance by leave type.
- Pending request count.
- Approved request count.
- Rejected request count.
- Active upcoming leaves.
- A primary action to apply for leave.
- A link to view approval work only when the user has assigned requests.

Use compact, scannable status labels:

```text
Pending = 16
Approved = 17
Rejected = 18
Cancelled = 19
```

### Apply for Leave page

Fields:

- Leave title.
- Leave type.
- Start date.
- End date.
- Reason.
- Calculated planned leave days, if available from the UI logic.
- Manager information as read-only context.

Do not show an employee email field. Do not allow the user to apply on behalf of another employee.

On success, show the created confirmation and refresh My Leave Requests. The current create endpoint returns a message rather than a request ID, so refresh the pending list to locate the new request.

### My Leave Requests page

Provide tabs or filters for:

- All my requests.
- Pending.
- Approved.
- Rejected.
- Active.
- Leave report.

Each row should show:

- Leave title.
- Leave type.
- Start and end dates.
- Planned and actual days when present.
- Status.
- Assigned approver name/email when returned.
- Admin comments when returned.
- View details and history actions.

The page must only display records returned for the authenticated user.

### Leave detail and history

Show the selected request and its version history in chronological or newest-first order. For a modification flow, clearly distinguish:

- Original request.
- Pending modification.
- Current effective version.
- Inactive previous versions.

Do not allow a user to open a request by typing another employee's email. Treat a `404` or empty result as not visible to the current user.

### Modification page

A modification can only be created for the authenticated employee's own approved active leave.

Workflow:

1. Load the employee's own approved active leaves.
2. Select one leave record.
3. Enter new start date, new end date, and adjustment reason.
4. Submit the modification.
5. Refresh the leave history and show the new pending modification.
6. Wait for the assigned manager's decision.

Do not show an employee selector or employee email input.

### Employee balance page

Show only the authenticated employee's balance for the selected year. Display one row per leave type:

- Leave type.
- Annual quota.
- Leaves taken.
- Remaining leaves.
- Year.

The backend now restricts balance access to the authenticated employee. Do not build an all-employees balance screen from the balance endpoint.

## Manager Experience

A manager is still an employee. The manager should have both employee pages and separate approval pages.

### Approval Inbox page

Use this page only for requests where the authenticated manager is the stored `approver_email`.

Show pending requests grouped or filtered by:

- New leave requests.
- Modification requests.

Each request card or row should show:

- Employee name and employee email returned by the API.
- Leave title and leave type.
- Requested dates.
- Planned days.
- Reason or adjustment reason.
- Created date.
- Current status.
- Request type.

Actions:

- Open details/history.
- Approve.
- Reject.

Approval and rejection must require a confirmation dialog with optional admin comments. Disable repeated submission while the request is processing. Refresh the inbox after success.

The frontend must not show approve/reject buttons on the employee's own request unless the request is also legitimately assigned to that user as approver. The API remains the final authority.

### Approved Team Leaves page

Show approved active leave requests assigned to the authenticated manager. Include employee, dates, leave type, days, and current status. This is a read-only team view.

### Rejected Team Leaves page

Show rejected requests assigned to the authenticated manager. This is a read-only history view.

### Manager's own leave

The manager uses:

- Apply for Leave.
- My Leave Requests.
- My Leave History.
- My Leave Balance.
- Create Modification.

These pages must operate on the manager's authenticated identity, not on a selected employee identity.

## API Contract

Base URL:

```text
<API_BASE_URL>
```

All JSON requests must send:

```http
Content-Type: application/json
Authorization: Bearer <jwt_token>
```

Dates must be quoted strings in `YYYY-MM-DD` format.

### Leave type reads

Get all leave types:

```http
GET /api/lms/leave-type/get.php
```

Get leave type combo data:

```http
GET /api/lms/leave-type/get.php?type=combo
```

Get one leave type:

```http
GET /api/lms/leave-type/get.php?id=<leave_type_id>
```

Use leave type data to populate the leave form. Do not hard-code leave type IDs.

### Leave policy reads

Get all policies:

```http
GET /api/lms/leave-policy/get.php
```

Get policies for a year:

```http
GET /api/lms/leave-policy/get.php?year=<year>
```

Get one policy:

```http
GET /api/lms/leave-policy/get.php?id=<policy_id>
```

### Create an employee leave request

```http
POST /api/lms/leave/create.php
```

Request body:

```json
{
  "leaveTitle": "Annual Leave",
  "startDate": "2026-10-12",
  "endDate": "2026-10-14",
  "leaveType": 1,
  "reason": "Family vacation"
}
```

Do not send `emailOfEmployee`. The backend takes the employee email from the JWT.

Success:

```json
{
  "message": "Leave request created successfully."
}
```

### Employee leave reads

Get all own leaves:

```http
GET /api/lms/leave/get.php?type=my-leaves&page=1&limit=10
```

Get own pending leaves:

```http
GET /api/lms/leave/get.php?type=my-pending-leaves&page=1&limit=10
```

Get own approved leaves:

```http
GET /api/lms/leave/get.php?type=my-approved-leaves&page=1&limit=10
```

Get own rejected leaves:

```http
GET /api/lms/leave/get.php?type=my-rejected-leaves&page=1&limit=10
```

Get own active leaves:

```http
GET /api/lms/leave/get.php?type=my-active-leaves&page=1&limit=10
```

Get own leave history:

```http
GET /api/lms/leave/get.php?type=leave-history&root-req-id=<root_request_id>&page=1&limit=10
```

Get the current effective version of an own leave:

```http
GET /api/lms/leave/get.php?type=current-effective-leave&root-req-id=<root_request_id>
```

Get own leave report:

```http
GET /api/lms/leave/get.php?type=leave-report
```

Get the authenticated user's manager:

```http
GET /api/lms/leave/get.php?type=manager-info
```

The frontend should use the returned manager information as read-only display data. It must not allow the employee to replace the approver.

### Manager approval reads

Get pending requests assigned to the manager:

```http
GET /api/lms/leave/get.php?type=pending-approvals&page=1&limit=10
```

Get approved requests assigned to the manager:

```http
GET /api/lms/leave/get.php?type=approved-leaves&page=1&limit=10
```

Get rejected requests assigned to the manager:

```http
GET /api/lms/leave/get.php?type=rejected-leaves&page=1&limit=10
```

Get assigned request history:

```http
GET /api/lms/leave/get.php?type=leave-history&root-req-id=<root_request_id>&page=1&limit=10
```

The same history route supports employee-owned and manager-assigned visibility. The backend decides whether the authenticated user may see that root request.

### Approve or reject a new leave request

Approve:

```http
POST /api/lms/leave/approve.php
```

Reject:

```http
POST /api/lms/leave/reject.php
```

Request body for both:

```json
{
  "id": 123,
  "adminComments": "Approved for the requested dates."
}
```

Only the manager assigned to the request may complete the action. Employees cannot approve or reject their own requests through the UI.

### Create a modification request

```http
POST /api/lms/modification/create.php
```

Request body:

```json
{
  "rootRequestId": 123,
  "startDate": "2026-10-13",
  "endDate": "2026-10-16",
  "adjustmentReason": "Travel dates changed"
}
```

The `rootRequestId` must belong to the authenticated employee and must refer to an approved active leave. Do not send employee email.

### Modification reads

Get one visible modification request:

```http
GET /api/lms/modification/get.php?type=by-id&id=<modification_id>
```

Get visible modification history:

```http
GET /api/lms/modification/get.php?type=history&root-req-id=<root_request_id>&page=1&limit=10
```

Get own modifications:

```http
GET /api/lms/modification/get.php?type=my-modifications&page=1&limit=10
```

Optional status filter:

```text
status=16  Pending
status=17  Approved
status=18  Rejected
status=19  Cancelled
```

Get modifications assigned to the manager:

```http
GET /api/lms/modification/get.php?type=pending-approvals&page=1&limit=10
GET /api/lms/modification/get.php?type=approved-leaves&page=1&limit=10
GET /api/lms/modification/get.php?type=rejected-leaves&page=1&limit=10
GET /api/lms/modification/get.php?type=all-modifications&page=1&limit=10
```

The manager views must contain only modifications assigned to the authenticated manager. Do not use `email`, `employee_id`, or an employee selector to broaden the result.

### Approve or reject a modification request

Approve:

```http
POST /api/lms/modification/approve.php
```

Reject:

```http
POST /api/lms/modification/reject.php
```

Request body for both:

```json
{
  "id": 456,
  "adminComments": "Approved with the revised leave dates."
}
```

Only the assigned manager may perform the action. On approval, show the modification as the current effective active version and the previous version as inactive. On rejection, keep the previous approved version effective.

### Leave balance

Get the authenticated employee's balance:

```http
GET /api/lms/balance/get.php?year=2026
```

The endpoint also accepts an authenticated user's own email or ID for compatibility, but the frontend should prefer the year-only request and must never send another employee's identifier.

Legacy own-balance route:

```http
GET /api/lms/leave/get.php?type=leave-balance
```

Show balance rows using:

```text
employee_name
leave_type_name
annual_quota
leaves_taken
remaining_leaves
year
```

### Leave type and policy administration

These endpoints exist for configuration screens:

```http
POST   /api/lms/leave-type/create.php
PUT    /api/lms/leave-type/update.php?id=<leave_type_id>
DELETE /api/lms/leave-type/delete.php?id=<leave_type_id>

POST   /api/lms/leave-policy/create.php
PUT    /api/lms/leave-policy/update.php?id=<policy_id>
DELETE /api/lms/leave-policy/delete.php?id=<policy_id>
```

Leave type create body:

```json
{
  "leave_type_name": "Annual Leave",
  "description": "Planned annual vacation leave"
}
```

Leave policy create/update body:

```json
{
  "leave_type_id": 1,
  "annual_quota": 20,
  "year": 2026,
  "carry_forward": true
}
```

Treat these as separate administration screens. The current backend files contain TODO notes for stricter HR-admin role enforcement, so do not present these controls to ordinary employees. Keep them behind a dedicated administrative permission feature flag until the backend exposes and enforces the final admin role contract.

## UI State and Error Handling

Implement loading, empty, success, and error states for every page.

- `401`: clear local session state and redirect to login.
- `403`: show an access-denied message and do not retry automatically.
- `404`: show that the request is unavailable or no longer visible.
- `409`: show the duplicate-date validation and link to the existing request list.
- `422` if returned by a future validation layer: map field errors to the form.
- `500`: show a recoverable error with a retry action.

After create, approve, reject, or modification actions:

1. Disable the submitting control.
2. Show a progress state.
3. Display the server message on success.
4. Refetch the affected list, balance, or history.
5. Preserve the current filter and pagination when possible.

## Frontend Security Requirements

- Never trust route parameters as authorization.
- Never use a user-entered employee email to select an employee for leave creation.
- Never render approve/reject actions solely because a request ID exists.
- Never expose all employee balances through a client-side loop or by changing the balance query parameters.
- Never store or display another employee's request after a `403` or unauthorized `404` response.
- Escape all server-provided text before rendering.
- Keep tokens in the existing application's approved authentication mechanism.
- Keep API calls in one typed client/service layer so authorization and error handling are consistent.

## Deliverable

Produce:

- Separate employee request pages and manager approval pages.
- A shared request detail/history component that supports employee and assigned-manager visibility.
- A leave creation form usable by both employees and managers for their own leave.
- A modification form limited to the authenticated user's approved active leaves.
- Approval and rejection dialogs with comments and confirmation.
- Balance, status, pagination, loading, empty, and error states.
- Separate service classes for leave, modification, balance, leave type, and leave policy endpoints under services folder.

## Points to remember:
- Make sure the design is consistent with the existing application shell and navigation.
- use toast for notifications and error messages.
- ensure to display the correct response messages from the backend for all actions.
- the response may have id integers, but do not display them in the UI. Use them only for API calls and internal state management.
- the frontend should only show the values not the ids for leave type, status, and other enumerations.
- Add Leave Management System Menu Item under Tools in the home navigation bar. 

The backend is the source of truth for identity, ownership, manager assignment, status transitions, and authorization.
