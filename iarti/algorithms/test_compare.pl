% ==============================================================================
% Teste Comparativo: Força Bruta vs. Heurística
% Localização: iarti/test_optimal/test_compare.pl
% ==============================================================================

% Carregar os dois algoritmos
:- consult('algoritmo_bruteforce.pl').
:- consult('algoritmo_heuristico.pl').

% Limpar dados antigos
:- retractall(vessel(_,_,_,_,_)).

% ==============================================================================
% DADOS DE TESTE (13 Navios)
% vessel(ID, TIn, TDep, TUnload, TLoad)
% ==============================================================================

assert_data :-
    % --- Conjunto "Armadilha Heurística" (5 Navios) ---
    % Este conjunto é desenhado para enganar uma heurística gulosa.
    % 'va' tem alta prioridade e chega cedo, mas tem um tempo de doca muito longo.
    % Uma heurística pode escolhê-lo primeiro, bloqueando a doca e fazendo os outros navios esperar.
    % A força bruta encontrará a solução ótima, que é processar os navios mais rápidos primeiro.
    assertz(vessel(va, 5, 100, 10, 10)), % O navio "armadilha"
    assertz(vessel(vb, 10, 15, 5, 5)),   % Navio rápido 1
    assertz(vessel(vc, 10, 15, 5, 5)),   % Navio rápido 2
    assertz(vessel(vd, 10, 15, 5, 5)),   % Navio rápido 3
    assertz(vessel(ve, 15, 20, 6, 6)),

    % --- Conjunto Médio (Até 10 Navios) - Força Bruta demora ~1 min ---
    % Descomentado para mostrar a diferença de desempenho.
    assertz(vessel(vf, 40, 60, 8, 6)),
    assertz(vessel(vg, 52, 80, 9, 10)),
    assertz(vessel(vi, 61, 90, 13, 8)),
    assertz(vessel(vj, 74, 100, 7, 7)),
    assertz(vessel(vk, 81, 110, 6, 8)),

    % --- Conjunto Pesado (13 Navios) - Força Bruta IMPOSSÍVEL (Anos) ---
    % Só a Heurística consegue resolver isto em tempo útil.
    %assertz(vessel(vl, 90, 140, 22, 18)),
    %assertz(vessel(vm, 112, 140, 8, 7)),
    %assertz(vessel(vn, 82, 135, 13, 12)),
    
    true.

% ==============================================================================
% EXECUÇÃO E COMPARAÇÃO
% ==============================================================================

run_compare :-
    % 1. Preparar Dados
    retractall(vessel(_,_,_,_,_)),
    assert_data,
    findall(ID, vessel(ID,_,_,_,_), L),
    length(L, N),
    
    format('~n==================================================================', []),
    format('~nCOMPARAÇÃO DE ALGORITMOS - ~w NAVIOS', [N]),
    format('~n==================================================================~n', []),

    % ------------------------------------------------------------------
    % 2. Executar Força Bruta (US 3.4.2)
    % ------------------------------------------------------------------
    write('-> A executar Forca Bruta... '), flush_output,
    get_time(TStartBF),
    
    % Nota: obtain_seq_shortest_delay/2 já imprime coisas, podemos usar catch ou
    % ignorar o output se quisermos limpar a consola, mas aqui vamos deixar.
    obtain_seq_shortest_delay(SeqBF, DelayBF),
    
    get_time(TEndBF),
    TimeBF is TEndBF - TStartBF,
    format('Concluido em ~3f s.~n', [TimeBF]),

    % ------------------------------------------------------------------
    % 3. Executar Heurística (US 3.4.4)
    % ------------------------------------------------------------------
    write('-> A executar Heuristica...  '), flush_output,
    get_time(TStartHeu),
    
    run_heuristic_schedule(SeqHeu, DelayHeu),
    
    get_time(TEndHeu),
    TimeHeu is TEndHeu - TStartHeu,
    format('Concluido em ~3f s.~n', [TimeHeu]),

    % ------------------------------------------------------------------
    % 4. Tabela de Resultados
    % ------------------------------------------------------------------
    format('~n------------------------------------------------------------------', []),
    format('~n| Métrica            | Forca Bruta (Otimo) | Heuristica (Aprox) |', []),
    format('~n|--------------------|---------------------|--------------------|', []),
    format('~n| Tempo Computacao   | ~10f s        | ~10f s       |', [TimeBF, TimeHeu]),
    format('~n| Atraso Total       | ~10f h        | ~10f h       |', [DelayBF, DelayHeu]),
    
    % Cálculo do Desvio (Gap)
    (DelayBF > 0 -> Gap is ((DelayHeu - DelayBF) / DelayBF) * 100 ; Gap is 0),
    format('~n| Desvio Qualidade   | -                   | +~2f %           |', [Gap]),
    format('~n------------------------------------------------------------------~n', []),
    
    % Comparação de Sequências
    write('Sequencia BF:  '), write(SeqBF), nl,
    write('Sequencia Heu: '), write(SeqHeu), nl,
    nl.

% Inicialização
:- initialization(run_compare, main).
