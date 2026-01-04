% Ficheiro de teste para avaliar o desempenho da heurística Multi-Crane.

% --- IMPORTANTE ---
% Este ficheiro consulta 'test_data_v1.pl' que contém 11 navios.

:- consult('../algorithm/common.pl'). % Usa a versão padrão do common.pl para 11 navios
:- consult('../algorithm/multi_crane.pl').

% Ponto de entrada principal para o teste iterativo de guindastes.
run_mc_heuristic_test :-
    write('--- Running Iterative Multi-Crane Heuristic (N=11) ---'), nl,
    % Iniciar o teste com um máximo de 1 guindaste.
    iterative_crane_test(1).

% iterative_crane_test(+MaxCranes)
% Executa o teste para um número máximo de guindastes e decide se deve continuar.

% Caso 1: O teste é bem-sucedido e o atraso é zero. Parar aqui.
iterative_crane_test(MaxCranes) :-
    run_and_report_mc(MaxCranes, Delay),
    Delay =< 0,
    !,
    write('--- Delay eliminated. Stopping test. ---'), nl.

% Caso 2: O teste é bem-sucedido, mas o atraso persiste. Tentar com mais guindastes.
iterative_crane_test(MaxCranes) :-
    MaxCranes < 5, % Definir um limite máximo para evitar loops infinitos
    !,
    NextMaxCranes is MaxCranes + 1,
    iterative_crane_test(NextMaxCranes).

% Caso 3: Atingiu o limite de guindastes. Parar.
iterative_crane_test(MaxCranes) :-
    format('--- Reached crane limit (~w). Stopping test. ---~n', [MaxCranes]).


% run_and_report_mc(+MaxCranes, -TotalDelay)
% Executa a heurística para um dado número máximo de guindastes e reporta os resultados.
run_and_report_mc(MaxCranes, TotalDelay) :-
    format('--- Testing with Max ~w Crane(s) ---~n', [MaxCranes]),
    get_time(Ti),
    (   heuristic_multi_crane(MaxCranes, Seq, TotalDelay, CraneReport)
    ->  get_time(Tf),
        T is Tf - Ti,
        length(Seq, NumVessels),
        format('Sequence Length: ~w~n', [NumVessels]),
        format('Total Delay: ~w~n', [TotalDelay]),
        format('Execution Time: ~fs~n', [T]),
        write('Crane Usage Report:'), nl,
        write_crane_report(CraneReport),
        nl
    ;   TotalDelay is -1, % Indicar falha
        write('Execution failed or produced no result.'), nl, nl
    ).

% write_crane_report(+CraneReport)
% Imprime o relatório de uso de guindastes de forma legível.
write_crane_report([]).
write_crane_report([vessel_crane(Vessel, Cranes)|T]) :-
    format('  - Vessel ~w: ~w crane(s)~n', [Vessel, Cranes]),
    write_crane_report(T).
