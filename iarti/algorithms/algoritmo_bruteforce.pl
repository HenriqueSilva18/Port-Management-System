% ==============================================================================
% US 3.4.2 - Algoritmo de Escalonamento (Força Bruta)
% Versão "Pura" - Sem operadores '->' (setas)
% ==============================================================================

% Declarações dinâmicas
:- dynamic vessel/5.
:- dynamic shortest_delay/2.

% ==============================================================================
% BASE DE CONHECIMENTO (Dados do scheduling_vessels_2.pl)
% vessel(ID, Chegada, SaidaDesejada, TempoDescarga, TempoCarga)
% ==============================================================================

vessel(va, 6, 63, 10, 16).
vessel(vb, 23, 50, 9, 7).
vessel(vc, 8, 40, 5, 12).
vessel(vd, 27, 40, 0, 8).
vessel(ve, 36, 70, 12, 0).

% Navios adicionais (Descomenta um a um para testar performance)
vessel(vf, 40, 60, 8, 6).
vessel(vg, 52, 80, 9, 10).
vessel(vi, 61, 90, 13, 8).
vessel(vj, 74, 100, 7, 7).
vessel(vk, 81, 110, 6, 8).
%vessel(vl, 90, 140, 22, 18).
%vessel(vm, 112, 140, 8, 7).
%vessel(vn, 82, 135, 13, 12).

% ==============================================================================
% MOTOR DE INFERÊNCIA
% ==============================================================================

% obtain_seq_shortest_delay/2
% Ponto de entrada principal.
obtain_seq_shortest_delay(SeqBetterTriplets, SShortestDelay):-
    get_time(Ti),
    (obtain_seq_shortest_delay1; true),
    retract(shortest_delay(SeqBetterTriplets, SShortestDelay)),
    get_time(Tf),
    T is Tf - Ti,
    nl, write('--- RESULTADOS ---'), nl,
    write('Better Sequence: '), write(SeqBetterTriplets), nl,
    write('Shortest Delay: '), write(SShortestDelay), nl,
    write('Time to generate: '), write(T), write(' seconds'), nl.

% obtain_seq_shortest_delay1/0
% Gera todas as permutações e guarda a melhor.
obtain_seq_shortest_delay1:-
    asserta(shortest_delay([], 100000)),
    findall(V, vessel(V,_,_,_,_), LV),
    permutation(LV, SeqV),
    sequence_temporization(SeqV, SeqTriplets),
    sum_delays(SeqTriplets, S),
    compare_shortest_delay(SeqTriplets, S),
    fail.

% ==============================================================================
% CÁLCULO DE TEMPOS (Sem Setas)
% Lógica dividida em cláusulas separadas
% ==============================================================================

sequence_temporization(LV, SeqTriplets):-
    sequence_temporization1(0, LV, SeqTriplets).

sequence_temporization1(_, [], []).

% CASO 1: O navio chega DEPOIS do anterior ter acabado.
% O início é a hora de chegada (TIn).
sequence_temporization1(EndPrevSeq, [V|LV], [(V, TIn, TEndLoad)|SeqTriplets]):-
    vessel(V, TIn, _, TUnload, TLoad),
    TIn > EndPrevSeq, !, % Cut impede de ir para o CASO 2 se isto for verdade
    TEndLoad is TIn + TUnload + TLoad - 1,
    sequence_temporization1(TEndLoad, LV, SeqTriplets).

% CASO 2: O navio chegou ANTES ou DURANTE o anterior.
% O início é logo após o anterior (EndPrevSeq + 1).
sequence_temporization1(EndPrevSeq, [V|LV], [(V, TInUnload, TEndLoad)|SeqTriplets]):-
    vessel(V, _, _, TUnload, TLoad),
    % Não precisamos de verificar TIn =< EndPrevSeq explicitamente por causa do Cut (!) acima
    TInUnload is EndPrevSeq + 1,
    TEndLoad is TInUnload + TUnload + TLoad - 1,
    sequence_temporization1(TEndLoad, LV, SeqTriplets).

% ==============================================================================
% CÁLCULO DE ATRASOS (Sem Setas)
% Usamos um predicado auxiliar 'calc_delay' para evitar IFs complexos
% ==============================================================================

sum_delays([], 0).
sum_delays([(V, _, TEndLoad)|LV], S):-
    vessel(V, _, TDep, _, _),
    calc_delay(TEndLoad, TDep, SV),
    sum_delays(LV, SLV),
    S is SV + SLV.

% Auxiliar: Se houver atraso
calc_delay(TEndLoad, TDep, Delay) :-
    TPossibleDep is TEndLoad + 1,
    TPossibleDep > TDep, !,
    Delay is TPossibleDep - TDep.

% Auxiliar: Se NÃO houver atraso (zero)
calc_delay(_, _, 0).

% ==============================================================================
% COMPARAÇÃO E ATUALIZAÇÃO (Sem Setas)
% ==============================================================================

% Caso 1: Encontramos uma solução MELHOR (menor atraso)
compare_shortest_delay(SeqTriplets, S):-
    shortest_delay(_, SLower),
    S < SLower, !,
    retract(shortest_delay(_,_)),
    asserta(shortest_delay(SeqTriplets, S)).

% Caso 2: A solução não é melhor, não fazemos nada (true)
compare_shortest_delay(_, _).
