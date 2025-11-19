% planning_data.pl

% ==============================================================================
% RESOURCES (Time in Minutes from 00:00)
% ==============================================================================

% STAFF
% Morning Shift: 06:00 (360) to 12:00 (720)
staff(101, 360, 720).
% Afternoon Shift: 13:00 (780) to 22:00 (1320)
% GAP: 12:00 to 13:00 (Lunch)
staff(102, 780, 1320).

% CRANES
% Crane 1 (Slow): 20 CPH. Works 08:00 (480) to 12:00 (720).
crane(201, 480, 720, 20).

% Crane 2 (Fast): 40 CPH. Works 13:00 (780) to 20:00 (1200).
crane(202, 780, 1200, 40).

% ==============================================================================
% VESSELS (Container Based)
% Format: vessel(Imo, Arrival, Due, CUnload, CLoad).
% ==============================================================================

% 1. V_URGENT: Arrives 13:30. Needs 40 containers.
% Speed: Fast Crane (40 CPH) -> 60 mins work.
% Due: 14:30 (870). VERY TIGHT.
vessel('V_URGENT', 810, 870, 20, 20).

% 2. V_HEAVY: Arrives 10:00. Needs 100 containers.
% If done by Slow Crane: 5 hours.
% If done by Fast Crane: 2.5 hours.
% Due: 16:00 (960).
vessel('V_HEAVY', 600, 960, 50, 50).

% 3. V_LATE: Arrives 17:00. Needs 40 containers.
% Speed: Fast Crane (40 CPH) -> 60 mins work.
% Due: 18:30 (1110).
vessel('V_LATE', 1020, 1110, 20, 20).

% 4. V_MORNING: Arrives 08:00. Needs 40 containers.
% Speed: Slow Crane (20 CPH) -> 120 mins work.
% Due: 11:00 (660).
vessel('V_MORNING', 480, 660, 20, 20).