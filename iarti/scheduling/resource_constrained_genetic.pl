% ==============================================================================
% Resource-Constrained Genetic Algorithm (RC-Genetic)
% Extends Genetic Algorithm to consider crane and staff availability windows
% ==============================================================================

:- module(resource_constrained_genetic, [
    rc_genetic/5,
    rc_genetic_from_data/3
]).

:- use_module(resource_test_data).

:- dynamic rc_generations/1.
:- dynamic rc_population/1.
:- dynamic rc_prob_crossover/1.
:- dynamic rc_prob_mutation/1.
:- dynamic rc_vessels/1.

% ==============================================================================
% ENTRY POINTS
% ==============================================================================

% rc_genetic(+Vessels, +Cranes, +StaffTeams, -Schedule, -TotalDelay)
rc_genetic([], _, _, [], 0) :- !.  % Handle empty vessels
rc_genetic([V], Cranes, StaffTeams, Schedule, TotalDelay) :- !,
    % Single vessel - no optimization needed
    V = vessel(VId, TIn, TOut, TUnload, TLoad),
    ProcessingTime is TUnload + TLoad,
    EndTime is TIn + ProcessingTime,
    Delay is max(0, EndTime - TOut),
    find_resources_at(TIn, EndTime, Cranes, AvailCranes),
    find_resources_at(TIn, EndTime, StaffTeams, AvailStaff),
    get_crane_ids(AvailCranes, 1, CraneIds),
    get_staff_id(AvailStaff, StaffId),
    Schedule = [scheduled_op(VId, TIn, EndTime, TOut, CraneIds, StaffId)],
    TotalDelay = Delay.
rc_genetic(Vessels, Cranes, StaffTeams, Schedule, TotalDelay) :-
    % Set default parameters
    (retract(rc_generations(_));true), asserta(rc_generations(100)),
    (retract(rc_population(_));true), asserta(rc_population(10)),
    (retract(rc_prob_crossover(_));true), asserta(rc_prob_crossover(0.8)),
    (retract(rc_prob_mutation(_));true), asserta(rc_prob_mutation(0.3)),
    
    % Setup vessel count
    length(Vessels, NumV),
    (retract(rc_vessels(_));true), asserta(rc_vessels(NumV)),
    
    % Generate initial population
    extract_vessel_ids(Vessels, VesselIds),
    generate_rc_population(VesselIds, NumV, Pop),
    
    % Evaluate initial population
    evaluate_rc_population(Pop, Vessels, Cranes, StaffTeams, PopValue),
    order_rc_population(PopValue, PopOrd),
    
    % Run evolution
    rc_generations(NG),
    rc_generate_generation(0, NG, PopOrd, Vessels, Cranes, StaffTeams, FinalPop),
    
    % Extract best result
    FinalPop = [BestSequence*TotalDelay | _],
    
    % Generate schedule with resources
    rc_sequence_temporization(BestSequence, Vessels, Cranes, StaffTeams, 0, [], Schedule).

% rc_genetic_from_data(-Schedule, -TotalDelay, -ComputationTime)
rc_genetic_from_data(Schedule, TotalDelay, ComputationTime) :-
    get_time(Start),
    
    findall(vessel(V, TIn, TOut, TUnload, TLoad), 
            resource_test_data:test_vessel(V, TIn, TOut, TUnload, TLoad), 
            Vessels),
    findall(crane(C, CPH, CFrom, CTo), 
            resource_test_data:test_crane(C, CPH, CFrom, CTo), 
            Cranes),
    findall(staff(S, SFrom, STo), 
            resource_test_data:test_staff_team(S, SFrom, STo), 
            StaffTeams),
    
    rc_genetic(Vessels, Cranes, StaffTeams, Schedule, TotalDelay),
    
    get_time(End),
    ComputationTime is End - Start.

% ==============================================================================
% POPULATION GENERATION
% ==============================================================================

extract_vessel_ids([], []).
extract_vessel_ids([vessel(Id,_,_,_,_)|Rest], [Id|Ids]) :-
    extract_vessel_ids(Rest, Ids).

generate_rc_population(VesselIds, NumV, Pop) :-
    rc_population(PopSize),
    generate_rc_population(PopSize, VesselIds, NumV, Pop).

generate_rc_population(0, _, _, []) :- !.
generate_rc_population(N, VesselIds, NumV, [Ind|Rest]) :-
    N1 is N - 1,
    generate_rc_population(N1, VesselIds, NumV, Rest),
    generate_rc_individual(VesselIds, NumV, Ind),
    \+ member(Ind, Rest).
generate_rc_population(N, VesselIds, NumV, L) :-
    generate_rc_population(N, VesselIds, NumV, L).

generate_rc_individual([G], 1, [G]) :- !.
generate_rc_individual(VesselIds, NumV, [G|Rest]) :-
    NumTemp is NumV + 1,
    random(1, NumTemp, N),
    rc_remove(N, VesselIds, G, NewList),
    NumV1 is NumV - 1,
    generate_rc_individual(NewList, NumV1, Rest).

rc_remove(1, [G|Rest], G, Rest).
rc_remove(N, [G1|Rest], G, [G1|Rest1]) :-
    N1 is N - 1,
    rc_remove(N1, Rest, G, Rest1).

% ==============================================================================
% EVALUATION WITH RESOURCES
% ==============================================================================

evaluate_rc_population([], _, _, _, []).
evaluate_rc_population([Ind|Rest], Vessels, Cranes, Staff, [Ind*V|Rest1]) :-
    evaluate_rc(Ind, Vessels, Cranes, Staff, V),
    evaluate_rc_population(Rest, Vessels, Cranes, Staff, Rest1).

evaluate_rc(Sequence, Vessels, Cranes, Staff, Fitness) :-
    rc_sequence_temporization(Sequence, Vessels, Cranes, Staff, 0, [], Schedule),
    calculate_rc_delay(Schedule, Fitness).

% Temporization with resource constraints
rc_sequence_temporization([], _, _, _, _, Acc, Acc).
rc_sequence_temporization([VId|Rest], Vessels, Cranes, Staff, CurrentTime, Acc, Schedule) :-
    % Get vessel data
    member(vessel(VId, TIn, TOut, TUnload, TLoad), Vessels),
    ProcessingTime is TUnload + TLoad,
    StartTime is max(TIn, CurrentTime),
    
    % Find available resources
    find_resources_at(StartTime, StartTime + ProcessingTime, Cranes, AvailCranes),
    find_resources_at(StartTime, StartTime + ProcessingTime, Staff, AvailStaff),
    
    % Calculate crane speedup
    length(AvailCranes, NumCranes),
    (NumCranes > 0 -> 
        CranesToUse is min(NumCranes, 2),
        AdjustedTime is round(ProcessingTime / CranesToUse)
    ; 
        CranesToUse = 0,
        AdjustedTime = ProcessingTime
    ),
    EndTime is StartTime + AdjustedTime,
    
    % Get resource IDs
    get_crane_ids(AvailCranes, CranesToUse, CraneIds),
    get_staff_id(AvailStaff, StaffId),
    
    % Create entry
    Entry = scheduled_op(VId, StartTime, EndTime, TOut, CraneIds, StaffId),
    append(Acc, [Entry], NewAcc),
    
    rc_sequence_temporization(Rest, Vessels, Cranes, Staff, EndTime, NewAcc, Schedule).

find_resources_at(Start, End, Resources, Available) :-
    findall(R, (
        member(R, Resources),
        resource_available(R, Start, End)
    ), Available).

% Check if resource is available during time window (using time-of-day for multi-day scheduling)
% Resources are assumed to repeat each day, so we check if their daily window covers the operation
resource_available(crane(_, _, AvailFrom, AvailTo), Start, End) :-
    StartOfDay is Start mod 1440,
    EndOfDay is End mod 1440,
    (EndOfDay >= StartOfDay ->
        AvailFrom =< StartOfDay, AvailTo >= EndOfDay
    ;
        AvailFrom =< StartOfDay, AvailTo >= 1439
    ).
resource_available(staff(_, AvailFrom, AvailTo), Start, End) :-
    StartOfDay is Start mod 1440,
    EndOfDay is End mod 1440,
    (EndOfDay >= StartOfDay ->
        AvailFrom =< StartOfDay, AvailTo >= EndOfDay
    ;
        AvailFrom =< StartOfDay, AvailTo >= 1439
    ).

get_crane_ids([], _, []).
get_crane_ids(_, 0, []) :- !.
get_crane_ids([crane(Id,_,_,_)|Rest], N, [Id|Ids]) :-
    N > 0, N1 is N - 1,
    get_crane_ids(Rest, N1, Ids).

get_staff_id([], none).
get_staff_id([staff(Id,_,_)|_], Id).

calculate_rc_delay([], 0).
calculate_rc_delay([scheduled_op(_, _, EndTime, TOut, _, _)|Rest], Total) :-
    Delay is max(0, EndTime - TOut),
    calculate_rc_delay(Rest, RestDelay),
    Total is Delay + RestDelay.

% ==============================================================================
% ORDERING
% ==============================================================================

order_rc_population(PopValue, PopValueOrd) :-
    rc_bsort(PopValue, PopValueOrd).

rc_bsort([X], [X]) :- !.
rc_bsort([X|Xs], Ys) :-
    rc_bsort(Xs, Zs),
    rc_bchange([X|Zs], Ys).

rc_bchange([X], [X]) :- !.
rc_bchange([X*VX, Y*VY|L1], [Y*VY|L2]) :-
    VX > VY, !,
    rc_bchange([X*VX|L1], L2).
rc_bchange([X|L1], [X|L2]) :- rc_bchange(L1, L2).

% ==============================================================================
% GENERATION (EVOLUTION)
% ==============================================================================

rc_generate_generation(G, G, Pop, _, _, _, Pop) :- !.
rc_generate_generation(N, G, Pop, Vessels, Cranes, Staff, PopFinal) :-
    % Elitism: Keep best
    Pop = [Best | _],
    
    % Evolution
    rc_crossover(Pop, NPop1),
    rc_mutation(NPop1, NPop),
    evaluate_rc_population(NPop, Vessels, Cranes, Staff, NPopValue),
    
    % Combine with elite and order
    append([Best], NPopValue, NPopExpanded),
    order_rc_population(NPopExpanded, NPopOrdered),
    
    % Keep population size
    rc_retira_ultimo(NPopOrdered, NPopFinal),
    
    N1 is N + 1,
    rc_generate_generation(N1, G, NPopFinal, Vessels, Cranes, Staff, PopFinal).

rc_retira_ultimo([_], []).
rc_retira_ultimo([X|Xs], [X|Ys]) :- rc_retira_ultimo(Xs, Ys).

% ==============================================================================
% CROSSOVER
% ==============================================================================

rc_crossover([], []).
rc_crossover([Ind*_], [Ind]).
rc_crossover([Ind1*_, Ind2*_|Rest], [NInd1, NInd2|Rest1]) :-
    rc_generate_crossover_points(P1, P2),
    rc_prob_crossover(Pc),
    random(0.0, 1.0, R),
    (R =< Pc ->
        rc_cross(Ind1, Ind2, P1, P2, NInd1),
        rc_cross(Ind2, Ind1, P1, P2, NInd2)
    ;
        NInd1 = Ind1, NInd2 = Ind2
    ),
    rc_crossover(Rest, Rest1).

rc_generate_crossover_points(P1, P2) :-
    rc_vessels(N),
    NTemp is N + 1,
    random(1, NTemp, P11),
    random(1, NTemp, P21),
    P11 \== P21, !,
    (P11 < P21 -> (P1 = P11, P2 = P21) ; (P1 = P21, P2 = P11)).
rc_generate_crossover_points(P1, P2) :-
    rc_generate_crossover_points(P1, P2).

rc_cross(Ind1, Ind2, P1, P2, NInd) :-
    rc_sublist(Ind1, P1, P2, Sub1),
    rc_vessels(NumV),
    R is NumV - P2,
    rc_rotate_right(Ind2, R, Ind21),
    rc_remove_list(Ind21, Sub1, Sub2),
    P3 is P2 + 1,
    rc_insert_list(Sub2, Sub1, P3, NInd1),
    rc_removeh(NInd1, NInd).

rc_sublist(L1, I1, I2, L) :- I1 < I2, !, rc_sublist1(L1, I1, I2, L).
rc_sublist(L1, I1, I2, L) :- rc_sublist1(L1, I2, I1, L).

rc_sublist1([X|R1], 1, 1, [X|H]) :- !, rc_fillh(R1, H).
rc_sublist1([X|R1], 1, N2, [X|R2]) :- !, N3 is N2 - 1, rc_sublist1(R1, 1, N3, R2).
rc_sublist1([_|R1], N1, N2, [h|R2]) :- N3 is N1 - 1, N4 is N2 - 1, rc_sublist1(R1, N3, N4, R2).

rc_fillh([], []).
rc_fillh([_|R1], [h|R2]) :- rc_fillh(R1, R2).

rc_rotate_right(L, K, L1) :- rc_vessels(N), T is N - K, rc_rr(T, L, L1).
rc_rr(0, L, L) :- !.
rc_rr(N, [X|R], R2) :- N1 is N - 1, append(R, [X], R1), rc_rr(N1, R1, R2).

rc_remove_list([], _, []) :- !.
rc_remove_list([X|R1], L, [X|R2]) :- \+ member(X, L), !, rc_remove_list(R1, L, R2).
rc_remove_list([_|R1], L, R2) :- rc_remove_list(R1, L, R2).

rc_insert_list([], L, _, L) :- !.
rc_insert_list([X|R], L, N, L2) :-
    rc_vessels(T),
    (N > T -> N1 is N mod T ; N1 = N),
    rc_insert1(X, N1, L, L1),
    N2 is N + 1,
    rc_insert_list(R, L1, N2, L2).

rc_insert1(X, 1, L, [X|L]) :- !.
rc_insert1(X, N, [Y|L], [Y|L1]) :- N1 is N - 1, rc_insert1(X, N1, L, L1).

rc_removeh([], []).
rc_removeh([h|R1], R2) :- !, rc_removeh(R1, R2).
rc_removeh([X|R1], [X|R2]) :- rc_removeh(R1, R2).

% ==============================================================================
% MUTATION
% ==============================================================================

rc_mutation([], []).
rc_mutation([Ind|Rest], [NInd|Rest1]) :-
    rc_prob_mutation(Pm),
    random(0.0, 1.0, R),
    (R < Pm -> rc_mutate(Ind, NInd) ; NInd = Ind),
    rc_mutation(Rest, Rest1).

rc_mutate(Ind, NInd) :-
    rc_generate_crossover_points(P1, P2),
    rc_swap(Ind, P1, P2, NInd).

rc_swap([G1|Ind], 1, P2, [G2|NInd]) :- !, P21 is P2 - 1, rc_swap2(G1, P21, Ind, G2, NInd).
rc_swap([G|Ind], P1, P2, [G|NInd]) :- P11 is P1 - 1, P21 is P2 - 1, rc_swap(Ind, P11, P21, NInd).

rc_swap2(G1, 1, [G2|Ind], G2, [G1|Ind]) :- !.
rc_swap2(G1, P, [G|Ind], G2, [G|NInd]) :- P1 is P - 1, rc_swap2(G1, P1, Ind, G2, NInd).

% ==============================================================================
% OUTPUT FORMAT
% ==============================================================================

schedule_to_dicts([], []).
schedule_to_dicts([scheduled_op(VId, Start, End, _, Cranes, Staff)|Rest], [Dict|Dicts]) :-
    Dict = _{
        vesselId: VId,
        startTime: Start,
        endTime: End,
        assignedCranes: Cranes,
        assignedStaff: Staff
    },
    schedule_to_dicts(Rest, Dicts).
