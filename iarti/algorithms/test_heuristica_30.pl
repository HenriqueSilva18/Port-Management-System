% ==============================================================================
% Teste de Performance: 30 Navios (vessel/5)
% Localização: iarti/test_optimal/test_heuristica_30.pl
% ==============================================================================

% Carregar o algoritmo
:- consult('algoritmo_heuristico.pl').

% Limpar dados antigos
:- retractall(vessel(_,_,_,_,_)).

% ==============================================================================
% DADOS DE TESTE (30 Navios)
% vessel(ID, TIn, TDep, TUnload, TLoad)
% Unidade: HORAS
% ==============================================================================

% Bloco 1: Manhã
assert_test_data :-
    assertz(vessel(n01, 10,  120, 20, 30)),
    assertz(vessel(n02, 15,  150, 40, 20)),
    assertz(vessel(n03, 30,  100, 15, 15)),
    assertz(vessel(n04, 45,  200, 50, 50)),
    assertz(vessel(n05, 60,  180, 30, 30)),
    assertz(vessel(n06, 90,  240, 40, 40)),
    assertz(vessel(n07, 100, 220, 25, 25)),
    assertz(vessel(n08, 120, 300, 60, 40)),
    assertz(vessel(n09, 150, 280, 30, 20)),
    assertz(vessel(n10, 180, 350, 45, 45)),

% Bloco 2: Tarde
    assertz(vessel(n11, 200, 400, 50, 50)),
    assertz(vessel(n12, 210, 380, 30, 30)),
    assertz(vessel(n13, 220, 450, 60, 60)),
    assertz(vessel(n14, 240, 420, 40, 40)),
    assertz(vessel(n15, 260, 480, 55, 55)),
    assertz(vessel(n16, 300, 500, 40, 40)),
    assertz(vessel(n17, 320, 520, 35, 35)),
    assertz(vessel(n18, 340, 550, 50, 50)),
    assertz(vessel(n19, 360, 580, 45, 45)),
    assertz(vessel(n20, 400, 600, 30, 30)),

% Bloco 3: Noite
    assertz(vessel(n21, 450, 650, 40, 40)),
    assertz(vessel(n22, 480, 700, 50, 50)),
    assertz(vessel(n23, 500, 720, 60, 60)),
    assertz(vessel(n24, 550, 750, 30, 30)),
    assertz(vessel(n25, 600, 800, 40, 40)),
    assertz(vessel(n26, 650, 850, 45, 45)),
    assertz(vessel(n27, 700, 900, 50, 50)),
    assertz(vessel(n28, 750, 950, 35, 35)),
    assertz(vessel(n29, 800, 1000, 40, 40)),
    assertz(vessel(n30, 900, 1200, 60, 60)).

% ==============================================================================
% EXECUTAR TESTE
% ==============================================================================

run_test_30 :-
    % 1. Carregar dados
    retractall(vessel(_,_,_,_,_)),
    assert_test_data,
    
    findall(ID, vessel(ID,_,_,_,_), L),
    length(L, N),
    format('~n--- A INICIAR TESTE DE HEURISTICA COM ~w NAVIOS ---~n', [N]),
    
    % 2. Medir tempo
    get_time(Ti),
    
    % 3. Chamar Heurística
    run_heuristic_schedule(Schedule, Delay),
    
    get_time(Tf),
    Tempo is Tf - Ti,
    
    % 4. Resultados
    format('~n--- RESULTADOS ---~n', []),
    format('Tempo de Computacao: ~3f segundos~n', [Tempo]),
    format('Atraso Total: ~2f horas~n', [Delay]),
    format('~nSequencia Completa de Agendamento:~n', []),
    format('------------------------------------------------~n', []),
    print_full_sequence(Schedule).

% Predicado para imprimir a lista toda (sem limite)
print_full_sequence([]).
print_full_sequence([(V, Start, End)|T]) :-
    format('  Navio ~w: Inicio ~w -> Fim ~w~n', [V, Start, End]),
    print_full_sequence(T).

% Inicialização automática se executado como script
:- initialization(run_test_30, main).