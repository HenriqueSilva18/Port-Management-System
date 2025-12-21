:- module(balancing_data, [
    vessel/5,
    dock/2
]).

% Docks (ID, NumCranes)
dock(d1, 1).                                               % Small dock
dock(d2, 1).                                               % Small dock
dock(d3, 2).                                               % Medium dock
dock(d4, 4).                                               % Large dock

% Vessels (ID, Arr, Dep, Unload, Load)
vessel(v01, 6, 63, 10, 16).                                % Early arrival
vessel(v02, 23, 50, 9, 7).                                 % Early arrival
vessel(v03, 8, 40, 5, 12).                                 % Early arrival
vessel(v04, 27, 40, 0, 8).                                 % Early arrival
vessel(v05, 36, 70, 12, 0).                                % Early arrival
vessel(v06, 40, 60, 8, 6).                                 % Early arrival
vessel(v07, 52, 80, 9, 10).                                % Early arrival
vessel(v08, 61, 90, 13, 8).                                % Early arrival
vessel(v09, 74, 100, 7, 7).                                % Early arrival
vessel(v10, 81, 110, 6, 8).                                % Early arrival
vessel(v11, 90, 140, 22, 18).                              % Mid arrival
vessel(v12, 95, 150, 10, 15).                              % Mid arrival
vessel(v13, 102, 160, 8, 11).                              % Mid arrival
vessel(v14, 110, 170, 14, 9).                              % Mid arrival
vessel(v15, 115, 180, 11, 5).                              % Mid arrival
vessel(v16, 121, 190, 9, 9).                               % Mid arrival
vessel(v17, 130, 200, 12, 12).                             % Mid arrival
vessel(v18, 138, 210, 15, 7).                              % Mid arrival
vessel(v19, 145, 220, 6, 10).                              % Mid arrival
vessel(v20, 155, 230, 10, 10).                             % Mid arrival
vessel(v21, 160, 250, 20, 15).                             % Late arrival
vessel(v22, 168, 260, 11, 8).                              % Late arrival
vessel(v23, 175, 270, 9, 6).                               % Late arrival
vessel(v24, 182, 280, 13, 13).                             % Late arrival
vessel(v25, 190, 290, 7, 14).                              % Late arrival
vessel(v26, 198, 300, 10, 5).                              % Late arrival
vessel(v27, 205, 310, 16, 9).                              % Late arrival
vessel(v28, 212, 320, 8, 8).                               % Late arrival
vessel(v29, 220, 330, 12, 11).                             % Late arrival
vessel(v30, 230, 340, 18, 10).                             % Late arrival