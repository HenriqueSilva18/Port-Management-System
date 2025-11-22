% Heurística: Menor Tempo de Folga Dinâmico (DMST)
% Melhoria sobre o MST padrão ao calcular dinamicamente o tempo de folga.

% ==============================================================================
% PONTO DE ENTRADA
% ==============================================================================

heuristic_dmst(SeqTriplets, TotalDelay) :-
    findall(V, vessel(V, _, _, _, _), AllVessels),      % Obter todos os navios do conjunto de dados.
    dmst_schedule(AllVessels, 0, [], FinalVesselSequence), % Iniciar o processo de agendamento dinâmico.
    sequence_temporization(FinalVesselSequence, SeqTriplets), % Calcular o tempo final para a sequência gerada.
    sum_delays(SeqTriplets, TotalDelay), !.             % Calcular o atraso total.

% ==============================================================================
% LÓGICA DO ALGORITMO DMST
% ==============================================================================

% dmst_schedule(+NaoAgendados, +TempoAtual, +AgendamentoAcumulado, -AgendamentoFinal)
dmst_schedule([], _, FinalSchedule, FinalSchedule).     % Caso base: todos os navios foram agendados.

dmst_schedule(Unscheduled, CurrentTime, AccSchedule, FinalSchedule) :-
    find_most_urgent_vessel(Unscheduled, CurrentTime, BestVessel), % Encontrar o navio mais urgente com base na folga dinâmica atual.

    append(AccSchedule, [BestVessel], NewAccSchedule),      % Adicionar o navio escolhido ao agendamento.
    select(BestVessel, Unscheduled, RemainingUnscheduled),  % Removê-lo da lista de não agendados.

    vessel(BestVessel, TIn, _, TUnload, TLoad),         % Obter dados do navio para calcular o seu tempo de conclusão.
    StartTime is max(TIn, CurrentTime),                         % O navio começa no tempo atual ou na sua chegada, o que for mais tarde.
    EndTime is StartTime + TUnload + TLoad,                 % Calcular quando o navio terminará o processamento.

    dmst_schedule(RemainingUnscheduled, EndTime, NewAccSchedule, FinalSchedule). % Recursar com o tempo e listas atualizados.


% --- Predicados Auxiliares ---

% Encontra o navio com a menor folga dinâmica.
find_most_urgent_vessel(Unscheduled, CurrentTime, BestVessel) :-
    findall(DynamicSlack-V, (
        member(V, Unscheduled),
        vessel(V, TIn, TDep, TUnload, TLoad),
        PossibleStartTime is max(TIn, CurrentTime),         % Calcular o tempo de início possível a partir de agora.
        ProjectedFinishTime is PossibleStartTime + TUnload + TLoad, % Projetar o seu tempo de conclusão.
        DynamicSlack is TDep - ProjectedFinishTime          % Calcular a folga restante (urgência).
    ), Pairs),
    keysort(Pairs, [_-BestVessel|_]).                       % Ordenar por folga para encontrar o navio mais urgente.
