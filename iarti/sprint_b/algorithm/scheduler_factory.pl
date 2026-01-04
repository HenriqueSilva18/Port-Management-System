:- module(scheduler_factory, [run_scheduling/4, get_scheduling_algorithm/4]).

:- use_module(library(lists)).

% Load common.pl into USER module first to prevent conflicts when algorithms try to load it
:- user:consult('common.pl').

% Now load the algorithms (they will skip loading common.pl since it's already loaded)
:- ensure_loaded('brute_force.pl').
:- ensure_loaded('dspt.pl').
:- ensure_loaded('genetic.pl').

% ==============================================================================
% PUBLIC API
% ==============================================================================

% run_scheduling(+Vessels, +TimeLimit, -Output, -DebugInfo)
% Executa o processo de seleção e agendamento.
% Output = planning_response(Algorithm, Schedule, Delay, Reason)
run_scheduling(Vessels, TimeLimit, Output, DebugInfo) :-
    length(Vessels, NumVessels),
    
    % 1. Selecionar Estratégia
    get_scheduling_algorithm(NumVessels, TimeLimit, SelectedAlgo, SelectionReason),
    
    % 2. Preparar factos dinâmicos (necessário para os algoritmos existentes que usam vessel/5 dinâmico)
    % Limpa e insere os novos navios em AMBOS os namespaces (global e genetic module).
    retractall(vessel(_, _, _, _, _)),
    retractall(genetic:vessel(_, _, _, _, _)),
    maplist(assert_vessel_term, Vessels),
    maplist(assert_vessel_genetic, Vessels),
    
    % Set vessels/1 for genetic algorithm (in both namespaces)
    (retract(vessels(_)); true), asserta(vessels(NumVessels)),
    (retract(genetic:vessels(_)); true), asserta(genetic:vessels(NumVessels)),
    
    % 3. Executar Algoritmo
    execute_algorithm(SelectedAlgo, Schedule, Delay),
    
    % 4. Construir Resposta
    Output = planning_response(SelectedAlgo, Schedule, Delay, SelectionReason),
    DebugInfo = debug(NumVessels, TimeLimit).

% Helper para assertar vessel/5 no namespace principal
assert_vessel_term(vessel(Id, Arr, Dep, Unload, Load)) :-
    assertz(vessel(Id, Arr, Dep, Unload, Load)).

% Helper para assertar vessel/5 no módulo genetic
assert_vessel_genetic(vessel(Id, Arr, Dep, Unload, Load)) :-
    assertz(genetic:vessel(Id, Arr, Dep, Unload, Load)).

% ==============================================================================
% SELECTION POLICY
% ==============================================================================

% get_scheduling_algorithm(+NumVessels, +TimeLimit, -Algorithm, -Reason)

% Regra 1: Optimal (Brute Force)
% "total_operations < 10 and time_limit < 13s"
get_scheduling_algorithm(N, T, brute_force, "Optimal: Small dataset (N < 10) and sufficient time") :-
    N < 10,
    T < 13, !.

% Regra 2: Genetic (Grande)
% "total_operations > 20"
get_scheduling_algorithm(N, _, genetic, "Genetic: Large dataset (N > 20)") :-
    N > 20, !.

% Regra 3: Genetic (Tempo Muito Curto em dataset médio/grande)
% "time_limit is very tight (< 10s) for a large dataset"
get_scheduling_algorithm(N, T, genetic, "Genetic: Tight time limit (< 10s) for medium/large dataset") :-
    N >= 10,
    T < 10, !.

% Regra 4: Heuristic (DSPT)
% "total_operations is between 10 and 20"
get_scheduling_algorithm(N, _, dspt, "Heuristic: Medium dataset (10 <= N <= 20)") :-
    N >= 10,
    N =< 20, !.

% Fallback para N < 10 com T >= 13
get_scheduling_algorithm(N, _, brute_force, "Optimal: Fallback for small dataset") :-
    N < 10, !.

% Fallback geral
get_scheduling_algorithm(_, _, dspt, "Heuristic: Default fallback").

% ==============================================================================
% EXECUTION WRAPPERS
% ==============================================================================

execute_algorithm(brute_force, Schedule, Delay) :-
    brute_force(Schedule, Delay).

execute_algorithm(dspt, Schedule, Delay) :-
    heuristic_dspt(Schedule, Delay).

execute_algorithm(genetic, Schedule, Delay) :-
    run_genetic(Schedule, Delay).
