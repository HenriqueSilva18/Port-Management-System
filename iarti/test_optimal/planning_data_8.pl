% planning_data_8.pl
% Extends the 6-vessel scenario with 2 more vessels.

% ==============================================================================
% RESOURCES
% ==============================================================================
staff(101, 360, 720).
staff(102, 780, 1320).
crane(201, 480, 720, 20).
crane(202, 780, 1200, 40).

% ==============================================================================
% VESSELS
% ==============================================================================

% ORIGINAL 4
vessel('V_URGENT', 810, 870, 20, 20).
vessel('V_HEAVY', 600, 960, 50, 50).
vessel('V_LATE', 1020, 1110, 20, 20).
vessel('V_MORNING', 480, 660, 20, 20).

% ADDED IN 6
vessel('V_SHORT', 540, 690, 10, 10).
vessel('V_LONG', 840, 1080, 30, 30).

% NEW 2
% 7. V_CONFLICT: Arrives 10:00 (Same as V_HEAVY). Needs 30 containers.
% Speed: Slow Crane -> 90 mins.
% Due: 12:00 (720). Must be done before lunch gap.
% Conflict: V_HEAVY also wants to start at 10:00.
vessel('V_CONFLICT', 600, 720, 15, 15).

% 8. V_NIGHT: Arrives 19:00. Needs 20 containers.
% Speed: Fast Crane -> 30 mins.
% Due: 20:00 (1200). Very end of shift.
vessel('V_NIGHT', 1140, 1200, 10, 10).
