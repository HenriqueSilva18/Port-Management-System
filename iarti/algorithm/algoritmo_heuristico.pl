% ==============================================================================
% Algoritmo Heurístico (Guloso + Pesquisa Local)
% ==============================================================================

% ==============================================================================
% PONTO DE ENTRADA
% ==============================================================================

run_heuristic_schedule(SeqTriplets, TotalDelay) :-
    findall(V, vessel(V,_,_,_,_), LV),                      % Obter todos os navios.
    (   LV \= [],                                           % Verificar se existem navios para agendar.
        schedule_greedy_improved(LV, SeqTriplets, TotalDelay) % Executar a lógica principal de agendamento.
    ;   write('ERRO: Nao existem navios para escalonar.'), nl, fail
    ).

% ==============================================================================
% HEURÍSTICA 1: INSERÇÃO GULOSA (CONSTRUTIVA)
% ==============================================================================

greedy_order_by_insertion(LV, OrderedLV) :-
    greedy_insertion_build(LV, [], OrderedLV).              % Iniciar o processo de construção recursiva.

greedy_insertion_build([], Acc, Acc).                       % Caso base: não há mais navios para inserir.
greedy_insertion_build(Rem, Acc, Ordered) :-
    calc_delay_atual(Acc, CurrD),                           % Calcular o atraso da sequência parcial atual.
    findall(Inc-V, (                                        % Encontrar o melhor navio para inserir a seguir.
        member(V, Rem),                                     % Para cada navio restante,
        append(Acc, [V], NewSeqV),                          % criar uma nova sequência de teste.
        sequence_temporization(NewSeqV, Trip),              % Calcular o seu tempo e atraso.
        sum_delays(Trip, D),
        Inc is D - CurrD                                    % O "custo" é o aumento no atraso.
    ), Pairs),
    keysort(Pairs, [_ - BestV | _]),                        % Ordenar por custo para encontrar o melhor navio (menor aumento).
    select(BestV, Rem, Rem2),                               % Remover o navio escolhido da lista de restantes.
    append(Acc, [BestV], Acc2),                             % Adicioná-lo à nossa sequência acumulada.
    greedy_insertion_build(Rem2, Acc2, Ordered).            % Recursar.

calc_delay_atual([], 0) :- !.
calc_delay_atual(Acc, CurrD) :-
    sequence_temporization(Acc, AccTrip),
    sum_delays(AccTrip, CurrD).

% ==============================================================================
% HEURÍSTICA 2: PESQUISA LOCAL (HILL CLIMBING)
% ==============================================================================

local_improvement(SeqV, BestSeqV, BestDelay) :-
    sequence_temporization(SeqV, Trip),                     % Calcular o tempo e atraso iniciais.
    sum_delays(Trip, Delay),
    local_swap_optimize(SeqV, Delay, BestSeqV, BestDelay).  % Iniciar o processo de otimização.

local_swap_optimize(Seq, Delay, BestSeq, BestDelay) :-
    length(Seq, N),
    findall(D2-Swapped, (                                   % Encontrar todas as trocas de pares possíveis.
        between(1, N, I),
        Jstart is I + 1,
        between(Jstart, N, J),
        swap_positions(Seq, I, J, Swapped),                 % Criar uma nova sequência trocando dois elementos.
        sequence_temporization(Swapped, T2),                % Calcular o atraso da nova sequência.
        sum_delays(T2, D2)
    ), Results),
    (   Results \= [],                                      % Se alguma troca foi possível,
        keysort(Results, [MinD-BestCandidate|_]),           % encontrar a troca que resultou no menor atraso.
        (   MinD < Delay                                    % Se esse atraso for melhor que o nosso atraso atual,
        ->  local_swap_optimize(BestCandidate, MinD, BestSeq, BestDelay) % recursar com a sequência melhorada.
        ;   BestSeq = Seq, BestDelay = Delay                % Caso contrário, nenhuma melhoria foi encontrada, então terminamos.
        )
    ;   BestSeq = Seq, BestDelay = Delay                    % Nenhuma troca foi possível, então terminamos.
    ).

% ==============================================================================
% UTILITÁRIOS
% ==============================================================================

swap_positions(Seq, I, J, SeqOut) :-
    nth1(I, Seq, ElemI),
    nth1(J, Seq, ElemJ),
    set_nth1(Seq, I, ElemJ, Temp),
    set_nth1(Temp, J, ElemI, SeqOut).

set_nth1([_|T], 1, Elem, [Elem|T]).
set_nth1([H|T], N, Elem, [H|R]) :-
    N > 1,
    N1 is N - 1,
    set_nth1(T, N1, Elem, R).

schedule_greedy_improved(LV, FinalSeqTriplets, FinalDelay) :-
    greedy_order_by_insertion(LV, OrdLV),                   % 1. Obter sequência inicial da Inserção Gulosa.
    local_improvement(OrdLV, BestSeqV, FinalDelay),         % 2. Melhorar a sequência usando Pesquisa Local.
    sequence_temporization(BestSeqV, FinalSeqTriplets).     % 3. Calcular o tempo final para a melhor sequência encontrada.
