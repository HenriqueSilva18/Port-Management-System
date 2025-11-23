% ============================================================
% CONFIGURAÇÃO
% ============================================================
% :- consult('planning_data.pl'). % Removed to allow dynamic data loading
:- dynamic vessel/5.
:- dynamic staff/3.
:- dynamic crane/4.
:- use_module(library(lists)).
:- use_module(library(debug)).

% ============================================================
% 1. LÓGICA DE SIMULAÇÃO (Copiada e Adaptada do planning_logic.pl)
% ============================================================

% Verifica a produtividade num determinado minuto
% get_productivity(+Time, -ContainersPerMinute)
get_productivity(Time, CPM) :-
    staff(_, SStart, SEnd), Time >= SStart, Time < SEnd,
    crane(_, CStart, CEnd, CPH), Time >= CStart, Time < CEnd,
    CPM is CPH / 60.

% Encontra o primeiro minuto válido para começar (salta "buracos")
find_first_start(Time, Time) :- get_productivity(Time, _), !.
find_first_start(Time, ActualStart) :-
    Next is Time + 1,
    (Next > 2880 -> fail ; find_first_start(Next, ActualStart)). % Limite aumentado para 48h (2 dias) por segurança

% Simula o trabalho minuto a minuto (Decrementa carga)
% process_cargo(+CurrentTime, +ContainersLeft, -FinalTime)
process_cargo(CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft =< 0.001,
    FinalTime is CurrentTime.

process_cargo(CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft > 0.001,
    get_productivity(CurrentTime, CPM), !,
    NextMin is CurrentTime + 1,
    RemainingContainers is ContainersLeft - CPM,
    process_cargo(NextMin, RemainingContainers, FinalTime).

process_cargo(CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft > 0.001,
    \+ get_productivity(CurrentTime, _),
    NextMin is CurrentTime + 1,
    (NextMin > 2880 -> fail ; process_cargo(NextMin, ContainersLeft, FinalTime)).

% ============================================================
% 2. SEQUENCIAMENTO E AVALIAÇÃO
% ============================================================

% Transforma uma lista de navios em (Inicio, Fim) usando a simulação
sequence_temporization_simulated(LV, SeqTriplets) :-
    sequence_temporization1_sim(0, LV, SeqTriplets).

sequence_temporization1_sim(_, [], []).

sequence_temporization1_sim(EndPrevSeq, [V|LV], [(V, ActualStart, ActualEnd)|SeqTriplets]) :-
    % Ler dados do planning_data.pl: vessel(Imo, Arrival, Due, CUnload, CLoad)
    vessel(V, Arrival, _, CUnload, CLoad),

    % 1. Início Teórico (Chegada ou Fim do Anterior)
    (Arrival > EndPrevSeq -> P1 = Arrival ; P1 = EndPrevSeq),

    % 2. Início Real (Ajustado aos Recursos)
    find_first_start(P1, ActualStart),

    % 3. Simulação do Trabalho
    TotalContainers is CUnload + CLoad,
    process_cargo(ActualStart, TotalContainers, ActualEnd),

    % 4. Próximo
    sequence_temporization1_sim(ActualEnd, LV, SeqTriplets).

% Calcula o atraso total
sum_delays_simulated([], 0).
sum_delays_simulated([(V, _, ActualEnd)|LV], S) :-
    vessel(V, _, ETDeparture, _, _),
    (ActualEnd > ETDeparture -> Delay is ActualEnd - ETDeparture ; Delay is 0),
    sum_delays_simulated(LV, RemDelays),
    S is Delay + RemDelays.

% ============================================================
% 3. ALGORITMO HEURÍSTICO (Greedy + Local Search)
% ============================================================

% --- Fase 1: Greedy Insertion ---
greedy_order_by_insertion(LV, OrderedLV) :-
    greedy_insertion_build(LV, [], OrderedLV).

greedy_insertion_build([], Acc, Acc).
greedy_insertion_build(Rem, Acc, Ordered) :-
    % Custo atual
    (Acc = [] -> CurrD = 0 ; (sequence_temporization_simulated(Acc, Trip), sum_delays_simulated(Trip, CurrD))),

    % Testar inserção de cada navio restante
    findall(Inc-V, (
        member(V, Rem),
        append(Acc, [V], NewSeqV),
        sequence_temporization_simulated(NewSeqV, NewTrip),
        sum_delays_simulated(NewTrip, D),
        Inc is D - CurrD
    ), Pairs),

    % Escolher o de menor incremento (com backtracking)
    keysort(Pairs, SortedPairs),
    member(_-BestV, SortedPairs),

    select(BestV, Rem, Rem2),
    append(Acc, [BestV], Acc2),
    greedy_insertion_build(Rem2, Acc2, Ordered).

% --- Fase 2: Local Improvement (Hill Climbing) ---
local_improvement(SeqV, BestSeqV, BestDelay) :-
    sequence_temporization_simulated(SeqV, Trip),
    sum_delays_simulated(Trip, Delay),
    local_swap_optimize(SeqV, Delay, BestSeqV, BestDelay).

local_swap_optimize(Seq, Delay, BestSeq, BestDelay) :-
    length(Seq, N),
    findall(D2-Swapped, (
        between(1, N, I), Jstart is I+1, between(Jstart, N, J),
        swap_positions(Seq, I, J, Swapped),
        sequence_temporization_simulated(Swapped, T2),
        sum_delays_simulated(T2, D2)
    ), Results),

    ( Results = [] ->
        BestSeq = Seq, BestDelay = Delay
    ;
        keysort(Results, [MinD-BestCandidate|_]),
        (   MinD < Delay
        ->  local_swap_optimize(BestCandidate, MinD, BestSeq, BestDelay)
        ;   BestSeq = Seq, BestDelay = Delay
        )
    ).

% Helpers de lista
swap_positions(Seq, I, J, SeqOut) :-
    nth1(I, Seq, ElemI), nth1(J, Seq, ElemJ),
    replace_nth(Seq, I, ElemJ, Temp),
    replace_nth(Temp, J, ElemI, SeqOut).

replace_nth([_|T], 1, Elem, [Elem|T]).
replace_nth([H|T], N, Elem, [H|R]) :- N > 1, N1 is N-1, replace_nth(T, N1, Elem, R).

% ============================================================
% 4. VISUALIZAÇÃO E TESTE
% ============================================================

% Helper de formatação de tempo (HH:MM)
format_time_str(Min, Str) :-
    H is floor(Min) div 60,
    M is floor(Min) mod 60,
    format(string(Str), '~d:~|~`0t~d~2+', [H, M]).

print_seq([]).
print_seq([(V, Start, End)|T]) :-
    format_time_str(Start, S_Str),
    format_time_str(End, E_Str),
    format('~w: ~w -> ~w', [V, S_Str, E_Str]), nl,
    print_seq(T).

% Wrapper de Teste
test_heuristic :-
    write('--- STARTING HEURISTIC SIMULATION (Greedy + LS) ---'), nl,
    get_time(TStart),

    % 1. Obter Navios
    findall(V, vessel(V,_,_,_,_), LV),

    % 2. Executar Heurística
    greedy_order_by_insertion(LV, GreedySeq),
    local_improvement(GreedySeq, BestSeq, BestDelay),

    % 3. Obter Tempos Finais para Display
    sequence_temporization_simulated(BestSeq, FinalTriplets),

    get_time(TEnd),
    TotalTime is TEnd - TStart,

    nl, write('--- HEURISTIC SCHEDULE RESULT ---'), nl,
    print_seq(FinalTriplets),
    nl,
    format('Total Delay Cost: ~2f minutes', [BestDelay]), nl,
    format('Computation Time: ~3f seconds', [TotalTime]), nl.
