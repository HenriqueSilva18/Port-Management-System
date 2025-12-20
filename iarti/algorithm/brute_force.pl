% Primeiro suporte para o projeto IARTI 2025/2026
% Agendamento de Carga/Descarga de Navios
% NOTA: Este algoritmo encontra a solução ótima, mas tem um custo computacional muito elevado (N!).

:- ((current_predicate(sequence_temporization/2), !,true) ; consult('common.pl')).
:- dynamic shortest_delay/2.

% Lógica principal para força bruta, retorna a melhor sequência e o seu atraso.
brute_force(SeqBetterTriplets, SShortestDelay):-
    (brute_force_permutations;true),                                % Executa a lógica de permutação.
    retract(shortest_delay(SeqBetterTriplets, SShortestDelay)).     % Recupera o melhor resultado encontrado.

brute_force_permutations:-
    asserta(shortest_delay(_,100000)),                              % Inicializa com um valor de atraso muito alto.
    findall(V,vessel(V,_,_,_,_),LV),                                % Obtém todos os navios.
    permutation(LV,SeqV),                                           % Gera uma permutação da lista de navios.
    sequence_temporization(SeqV,SeqTriplets),                       % Calcula o tempo de agendamento para esta sequência.
    sum_delays(SeqTriplets,S),                                      % Calcula o atraso total para esta sequência.
    compare_shortest_delay(SeqTriplets,S),                          % Verifica se esta sequência é melhor que a melhor atual.
    fail.                                                           % Força o backtracking para tentar a próxima permutação.

compare_shortest_delay(SeqTriplets,S):-
    shortest_delay(_,SLower),                                       % Obtém o melhor atraso atual.
    ((S<SLower,!,                                                   % Se o novo atraso for melhor,
    retract(shortest_delay(_,_)),                                   % remove o melhor antigo,
    asserta(shortest_delay(SeqTriplets,S)));true).                  % e afirma o novo melhor.
