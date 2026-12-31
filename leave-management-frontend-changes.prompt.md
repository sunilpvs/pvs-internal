# Leave Management Frontend Changes

Update the Leave Management frontend to use one leave-request workflow.

## Workflow

1. An employee submits a leave request using `POST /api/lms/leave/create.php`.
2. The manager sees it in `GET /api/lms/leave/get.php?type=pending-approvals`.
3. The manager approves or rejects it using the existing leave endpoints:
   - `POST /api/lms/leave/approve.php`
   - `POST /api/lms/leave/reject.php`
4. To change an existing leave, the employee submits another normal leave request through `POST /api/lms/leave/create.php` with the revised dates and details. There is no modification form, modification ID, parent request, or root request ID.
5. When the manager approves the latest request, any older approved active leave for that employee with the same dates is automatically marked `status: 19` and `is_active: 0`.

## Remove From Frontend

Remove modification and cancellation screens, routes, API clients, query parameters, and state:

- `/api/lms/modification/create.php`
- `/api/lms/modification/get.php`
- `/api/lms/modification/approve.php`
- `/api/lms/modification/reject.php`
- `rootRequestId`
- `root-req-id`
- `parent_request_id`
- `request_type` checks for `MODIFICATION` or `CANCELLATION`
- `is_latest`, `version`, and `adjustment_reason`

Do not call `leave-history`, `current-effective-leave`, or `approver-active-leaves`; those root/version-based operations have been removed.

## Create Request

Continue sending JSON with:

```json
{
  "leaveTitle": "Annual Leave",
  "startDate": "2026-10-01",
  "endDate": "2026-10-05",
  "leaveType": 1,
  "reason": "Personal leave"
}
```

Dates must be strings in `YYYY-MM-DD` format. The employee email comes from the authenticated JWT.

## Request Lists

Use these leave types:

- `my-leaves`
- `my-pending-leaves`
- `my-approved-leaves`
- `my-rejected-leaves`
- `my-active-leaves`
- `pending-approvals`
- `approved-leaves`
- `rejected-leaves`

Each supports `page` and `limit`.

## UI Behavior

- Show a normal leave form for both first-time and replacement requests.
- Label a replacement as a new pending request until manager approval; do not show a special modification status.
- After approval, refresh the employee and manager leave lists. The old matching leave should appear cancelled/inactive and the newly approved leave should be active.
- Keep manager comments on approval and rejection.
- Treat HTTP `409` from create as an existing pending request with the same employee and dates.
- Treat HTTP `16`, `17`, `18`, and `19` as Pending, Approved, Rejected, and Cancelled respectively.

## Balance

Use the existing balance endpoints. Balance usage counts only approved active rows (`status = 17` and `is_active = 1`), so a cancelled older leave is not counted.
