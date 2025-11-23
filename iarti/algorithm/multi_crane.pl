% Heurística: Multi-Crane Dynamic Shortest Processing Time (MC-DSPT)
% Usa um número variável de guindastes (até um máximo especificado) para minimizar o atraso.

% ==============================================================================
% PONTO DE ENTRADA
% ==============================================================================

% heuristic_multi_crane(+MaxCranes, -SeqTriplets, -TotalDelay, -CraneUsageReport)
heuristic_multi_crane(MaxCranes, FinalSeqTriplets, FinalTotalDelay, FinalCraneReport) :-
    findall(V, vessel(V, _, _, _, _), AllVessels),
    mc_dspt_schedule(AllVessels, 0, [], MultiCraneSequence, MaxCranes),
    mc_sequence_temporization(MultiCraneSequence, 0, [], FinalSeqTriplets),
    sum_delays(FinalSeqTriplets, FinalTotalDelay),
    FinalCraneReport = MultiCraneSequence.

% ==============================================================================
% LÓGICA DO ALGORITMO
% ==============================================================================

mc_dspt_schedule([], _, FinalSchedule, FinalSchedule, _).
mc_dspt_schedule(Unscheduled, CurrentTime, AccSchedule, FinalSchedule, MaxCranes) :-
    find_available_vessels(Unscheduled, CurrentTime, AvailableVessels),
    choose_next_vessel(AvailableVessels, Unscheduled, CurrentTime, BestVessel, NewTime),

    vessel(BestVessel, TIn, TOut, TUnload, TLoad),
    StartTime is max(TIn, NewTime),

    % Encontrar o número ideal de guindastes para este navio, até o máximo permitido
    find_optimal_cranes_for_vessel(StartTime, TOut, TUnload, TLoad, 1, MaxCranes, EndTime, CranesUsed),

    append(AccSchedule, [vessel_crane(BestVessel, CranesUsed)], NewAccSchedule),
    select(BestVessel, Unscheduled, RemainingUnscheduled),

    mc_dspt_schedule(RemainingUnscheduled, EndTime, NewAccSchedule, FinalSchedule, MaxCranes).

% find_optimal_cranes_for_vessel(+StartTime, +TOut, +TUnload, +TLoad, +CurrentCranes, +MaxCranes, -EndTime, -CranesUsed)
% Encontra recursivamente o número mínimo de guindastes necessários para evitar atraso para um navio.

% Caso 1: O número atual de guindastes evita o atraso. Sucesso.
find_optimal_cranes_for_vessel(StartTime, TOut, TUnload, TLoad, CurrentCranes, _, EndTime, CurrentCranes) :-
    TUnloadMc is round(TUnload / CurrentCranes),
    TLoadMc is round(TLoad / CurrentCranes),
    TempEndTime is StartTime + TUnloadMc + TLoadMc,
    Delay is TempEndTime - TOut,
    Delay =< 0,
    !,
    EndTime is TempEndTime.

% Caso 2: O atraso ainda existe, tentar com mais guindastes se o orçamento permitir.
find_optimal_cranes_for_vessel(StartTime, TOut, TUnload, TLoad, CurrentCranes, MaxCranes, EndTime, CranesUsed) :-
    CurrentCranes < MaxCranes,
    !,
    NextCranes is CurrentCranes + 1,
    find_optimal_cranes_for_vessel(StartTime, TOut, TUnload, TLoad, NextCranes, MaxCranes, EndTime, CranesUsed).

% Caso 3: Atingiu o orçamento máximo de guindastes. Usar o máximo e aceitar o atraso.
find_optimal_cranes_for_vessel(StartTime, _, TUnload, TLoad, MaxCranes, MaxCranes, EndTime, MaxCranes) :-
    TUnloadMc is round(TUnload / MaxCranes),
    TLoadMc is round(TLoad / MaxCranes),
    EndTime is StartTime + TUnloadMc + TLoadMc.


% ==============================================================================
% PREDICADOS AUXILIARES
% ==============================================================================

% Temporização para sequência de múltiplos guindastes
mc_sequence_temporization([], _, Acc, Acc).
mc_sequence_temporization([vessel_crane(V, Cranes)|Vs], CurrentTime, Acc, SeqTriplets) :-
    vessel(V, TIn, _, TUnload, TLoad),
    TUnloadMc is round(TUnload / Cranes),
    TLoadMc is round(TLoad / Cranes),
    StartTime is max(CurrentTime, TIn),
    EndTime is StartTime + TUnloadMc + TLoadMc,
    append(Acc, [(V, StartTime, EndTime)], NewAcc),
    mc_sequence_temporization(Vs, EndTime, NewAcc, SeqTriplets).

% --- Auxiliares do DSPT ---

choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt_vessel([H|T], BestVessel).
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).

find_available_vessels(Unscheduled, CurrentTime, Available) :-
    findall(V, (
        member(V, Unscheduled),
        vessel(V, TIn, _, _, _),
        TIn =< CurrentTime
    ), Available).

find_best_spt_vessel(VesselList, BestVessel) :-
    findall(ProcessingTime-V, (
        member(V, VesselList),
        vessel(V, _, _, TUnload, TLoad),
        ProcessingTime is TUnload + TLoad
    ), Pairs),
    keysort(Pairs, [_-BestVessel|_]).

find_earliest_arrival(Unscheduled, BestVessel, EarliestTime) :-
    findall(TIn-V, (
        member(V, Unscheduled),
        vessel(V, TIn, _, _, _)
    ), Pairs),
    keysort(Pairs, [EarliestTime-BestVessel|_]).
