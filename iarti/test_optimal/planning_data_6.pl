% planning_data_6.pl
% Extends the 4-vessel scenario with 2 more vessels.

% ==============================================================================
% RESOURCES (Same as original)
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

% NEW 2
% 5. V_SHORT: Arrives 09:00. Needs 20 containers.
% Speed: Slow Crane (20 CPH) -> 60 mins.
% Due: 11:30 (690). Fits easily in morning.
vessel('V_SHORT', 540, 690, 10, 10).

% 6. V_LONG: Arrives 14:00. Needs 60 containers.
% Speed: Fast Crane (40 CPH) -> 90 mins.
% Due: 18:00 (1080). Fits in afternoon but competes with V_URGENT/V_LATE.
vessel('V_LONG', 840, 1080, 30, 30).
