% ==============================================================================
% Resource-Constrained Test Data
% Includes vessels, cranes, and staff teams with availability windows
% ==============================================================================

:- module(resource_test_data, [
    test_vessel/5,
    test_crane/4,
    test_staff_team/3
]).

% ==============================================================================
% VESSEL DATA
% test_vessel(Id, ArrivalTime, DepartureTime, UnloadTime, LoadTime)
% Times are in minutes from start of day (00:00)
% ==============================================================================

test_vessel(v1, 0, 300, 60, 60).     % Arrives 00:00, departs 05:00, 2h processing
test_vessel(v2, 30, 330, 90, 30).    % Arrives 00:30, departs 05:30, 2h processing
test_vessel(v3, 60, 360, 45, 45).    % Arrives 01:00, departs 06:00, 1.5h processing
test_vessel(v4, 120, 420, 60, 60).   % Arrives 02:00, departs 07:00, 2h processing
test_vessel(v5, 180, 480, 30, 30).   % Arrives 03:00, departs 08:00, 1h processing
test_vessel(v6, 240, 540, 75, 45).   % Arrives 04:00, departs 09:00, 2h processing

% ==============================================================================
% CRANE DATA
% test_crane(Id, ContainersPerHour, AvailableFrom, AvailableTo)
% ==============================================================================

test_crane(c1, 30, 0, 480).      % Crane 1: 00:00-08:00 (morning shift)
test_crane(c2, 30, 240, 720).    % Crane 2: 04:00-12:00 (late shift)
test_crane(c3, 25, 0, 360).      % Crane 3: 00:00-06:00 (early shift, slower crane)

% ==============================================================================
% STAFF TEAM DATA
% test_staff_team(Id, AvailableFrom, AvailableTo)
% ==============================================================================

test_staff_team(team1, 0, 480).     % Team 1: 00:00-08:00 (morning shift)
test_staff_team(team2, 240, 720).   % Team 2: 04:00-12:00 (late shift)
test_staff_team(team3, 120, 600).   % Team 3: 02:00-10:00 (mid shift)
