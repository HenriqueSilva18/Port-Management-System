% planning_data.pl

% ==============================================================================
% RESOURCES
% ==============================================================================

% STAFF (Global Pool)
staff('STF0000001', 360, 720).                                  % Morning: 06:00 - 12:00
staff('STF0000002', 780, 1320).                                 % Afternoon: 13:00 - 22:00

% CRANES (Assigned to Specific Docks)
crane('RES0000001', 'DCK0000001', 480, 1200, 40).               % Dock 1: Fast (40 CPH)
crane('RES0000002', 'DCK0000002', 480, 1200, 20).               % Dock 2: Slow (20 CPH)
crane('RES0000003', 'DCK0000003', 540, 1080, 30).               % Dock 3: Med (30 CPH)

% ==============================================================================
% VESSELS (Assigned to Docks)
% Format: vessel(Imo, DockId, Arrival, Due, CUnload, CLoad).
% ==============================================================================

% --- DOCK 1 ---
vessel('IMO0000001', 'DCK0000001', 480, 660, 40, 40).           % 80 containers, Due 11:00
vessel('IMO0000002', 'DCK0000001', 780, 900, 30, 30).           % 60 containers, Due 15:00

% --- DOCK 2 ---
vessel('IMO0000003', 'DCK0000002', 480, 720, 30, 30).           % 60 containers, Due 12:00
vessel('IMO0000004', 'DCK0000002', 840, 1020, 20, 20).          % 40 containers, Due 17:00

% --- DOCK 3 ---
vessel('IMO0000005', 'DCK0000003', 480, 720, 30, 30).           % 60 containers, Due 12:00
vessel('IMO0000006', 'DCK0000003', 690, 960, 45, 45).           % 90 containers, Due 16:00