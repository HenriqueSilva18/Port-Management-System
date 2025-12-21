:- module(scheduling_data, [
    small_vessels/1,
    medium_vessels/1,
    large_vessels/1
]).

% ==============================================================================
% Test Case A: Small Dataset (6 vessels) - triggers Brute Force
% ==============================================================================

small_vessels([
    vessel(v01, 6, 63, 10, 16),
    vessel(v02, 23, 50, 9, 7),
    vessel(v03, 8, 40, 5, 12),
    vessel(v04, 27, 40, 0, 8),
    vessel(v05, 36, 70, 12, 0),
    vessel(v06, 40, 60, 8, 6)
]).

% ==============================================================================
% Test Case B: Medium Dataset (10 vessels) - triggers DSPT (fast) or Hybrid
% ==============================================================================

medium_vessels([
    vessel(v01, 6, 63, 10, 16),
    vessel(v02, 23, 50, 9, 7),
    vessel(v03, 8, 40, 5, 12),
    vessel(v04, 27, 40, 0, 8),
    vessel(v05, 36, 70, 12, 0),
    vessel(v06, 40, 60, 8, 6),
    vessel(v07, 52, 80, 9, 10),
    vessel(v08, 61, 90, 13, 8),
    vessel(v09, 74, 100, 7, 7),
    vessel(v10, 81, 110, 6, 8)
]).

% ==============================================================================
% Test Case C: Large Dataset (15 vessels) - triggers DSPT (fast) or Hybrid
% ==============================================================================

large_vessels([
    vessel(v01, 6, 63, 10, 16),
    vessel(v02, 23, 50, 9, 7),
    vessel(v03, 8, 40, 5, 12),
    vessel(v04, 27, 40, 0, 8),
    vessel(v05, 36, 70, 12, 0),
    vessel(v06, 40, 60, 8, 6),
    vessel(v07, 52, 80, 9, 10),
    vessel(v08, 61, 90, 13, 8),
    vessel(v09, 74, 100, 7, 7),
    vessel(v10, 81, 110, 6, 8),
    vessel(v11, 90, 140, 22, 18),
    vessel(v12, 95, 150, 10, 15),
    vessel(v13, 102, 160, 8, 11),
    vessel(v14, 110, 170, 9, 9),
    vessel(v15, 115, 180, 12, 10)
]).