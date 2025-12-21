% Heurística: Menor Tempo de Processamento Dinâmico (DSPT)
% Melhoria sobre o SPT padrão ao considerar a disponibilidade dos navios.

% ==============================================================================
% PONTO DE ENTRADA
% ==============================================================================

heuristic_dspt(SeqTriplets, TotalDelay) :-
    findall(V, vessel(V, _, _, _, _), AllVessels),      % Obter todos os navios do conjunto de dados.
    dspt_schedule(AllVessels, 0, [], FinalVesselSequence), % Iniciar o processo de agendamento dinâmico.
    sequence_temporization(FinalVesselSequence, SeqTriplets), % Calcular o tempo final para a sequência gerada.
    sum_delays(SeqTriplets, TotalDelay), !.             % Calcular o atraso total.

% ==============================================================================
% LÓGICA DO ALGORITMO DSPT
% ==============================================================================

% dspt_schedule(+NaoAgendados, +TempoAtual, +AgendamentoAcumulado, -AgendamentoFinal)
dspt_schedule([], _, FinalSchedule, FinalSchedule).     % Caso base: todos os navios foram agendados.

dspt_schedule(Unscheduled, CurrentTime, AccSchedule, FinalSchedule) :-
    find_available_vessels(Unscheduled, CurrentTime, AvailableVessels), % Encontrar todos os navios que já chegaram.
    choose_next_vessel(AvailableVessels, Unscheduled, CurrentTime, BestVessel, NewTime),

    append(AccSchedule, [BestVessel], NewAccSchedule),      % Adicionar o navio escolhido ao agendamento.
    select(BestVessel, Unscheduled, RemainingUnscheduled),  % Removê-lo da lista de não agendados.

    vessel(BestVessel, TIn, _, TUnload, TLoad),         % Obter dados do navio para calcular o seu tempo de conclusão.
    StartTime is max(TIn, NewTime),                         % O navio começa no tempo atual ou na sua chegada, o que for mais tarde.
    EndTime is StartTime + TUnload + TLoad,                 % Calcular quando o navio terminará o processamento.

    dspt_schedule(RemainingUnscheduled, EndTime, NewAccSchedule, FinalSchedule). % Recursar com o tempo e listas atualizados.


% --- Predicados Auxiliares ---

% choose_next_vessel(+Available, +Unscheduled, +CurrentTime, -BestVessel, -NewTime)
% Predicado para escolher o próximo navio a ser agendado.

% Caso 1: Existem navios disponíveis (a lista `Available` não está vazia).
% Seleciona o melhor navio com base no tempo de processamento (SPT).
choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt_vessel([H|T], BestVessel).

% Caso 2: Não existem navios disponíveis (a lista `Available` está vazia).
% Avança o tempo para a chegada do próximo navio.
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).


% Encontra navios cuja hora de chegada é <= TempoAtual
find_available_vessels(Unscheduled, CurrentTime, Available) :-
    findall(V, (
        member(V, Unscheduled),
        vessel(V, TIn, _, _, _),
        TIn =< CurrentTime
    ), Available).

% Encontra o navio com o menor tempo de processamento (SPT) de uma lista
find_best_spt_vessel(VesselList, BestVessel) :-
    findall(ProcessingTime-V, (
        member(V, VesselList),
        vessel(V, _, _, TUnload, TLoad),
        ProcessingTime is TUnload + TLoad
    ), Pairs),
    keysort(Pairs, [_-BestVessel|_]).

% Encontra o navio que chega mais cedo de uma lista de não agendados
find_earliest_arrival(Unscheduled, BestVessel, EarliestTime) :-
    findall(TIn-V, (
        member(V, Unscheduled),
        vessel(V, TIn, _, _, _)
    ), Pairs),
    keysort(Pairs, [EarliestTime-BestVessel|_]).
