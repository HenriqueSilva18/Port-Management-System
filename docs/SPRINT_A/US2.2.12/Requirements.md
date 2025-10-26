# US2.2.12 Requirements - Register and Manage Physical Resources

## User Story
As a **Logistics Operator**, I want to **register and manage physical resources (create, update, deactivate)**, so that they can be accurately considered during planning and scheduling operations.

## Acceptance Criteria

1. Resources must include cranes (fixed and mobile), trucks, and other equipment directly involved in vessel and yard operations.
2. Each resource must have a unique alphanumeric code (≤ 20 characters) and a description (≤ 255 characters).
3. Each resource must store its operational capacity, which varies according to the kind of resource:
   - Crane → average containers per hour
   - Truck → containers per trip and average speed per hour
4. A resource may be assigned to an area (Dock, Yard, etc.) if it is a fixed resource; mobile resources have no assigned area.
5. Each resource includes:
   - Status: active, inactive, or under maintenance
   - Setup time: stored internally in seconds, shown in a readable format
   - Qualification requirements, if applicable
6. When a resource is deactivated, the system must:
   - Store the reason for deactivation
   - Preserve historical data for auditing purposes
   - Allow reactivation later
7. On update, all fields except the unique code are editable.
8. Newly created resources default to active status unless otherwise specified.
9. Resources are searchable and filterable by code, description, type, and status.

## Dependencies
- US2.2.13 - Register and Manage Qualifications (Resources may require qualifications to be operated)

