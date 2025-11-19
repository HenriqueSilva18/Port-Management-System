:- consult('planning_heuristic.pl').
:- consult('planning_logic.pl').
:- consult('planning_data_8.pl').

run_test_8 :-
    write('=========================================='), nl,
    write('TESTING 8 VESSELS SCENARIO'), nl,
    write('=========================================='), nl, nl,

    % 1. Run Heuristic
    write('--- Running Heuristic (Greedy + LS) ---'), nl,
    get_time(TStartH),
    findall(V, vessel(V,_,_,_,_), LV),
    greedy_order_by_insertion(LV, GreedySeq),
    local_improvement(GreedySeq, HeuristicSeq, HeuristicDelay),
    sequence_temporization_simulated(HeuristicSeq, HeuristicTriplets),
    get_time(TEndH),
    TimeH is TEndH - TStartH,
    
    format('Heuristic Delay: ~2f minutes', [HeuristicDelay]), nl,
    format('Heuristic Time: ~3f seconds', [TimeH]), nl,
    print_seq(HeuristicTriplets), nl,

    % 2. Run Optimal
    write('--- Running Optimal (Permutation) ---'), nl,
    get_time(TStartO),
    obtain_seq_shortest_delay(OptimalTriplets, OptimalDelay),
    get_time(TEndO),
    TimeO is TEndO - TStartO,

    format('Optimal Delay: ~2f minutes', [OptimalDelay]), nl,
    format('Optimal Time: ~3f seconds', [TimeO]), nl,
    print_seq(OptimalTriplets), nl,

    % 3. Conclusion
    write('=========================================='), nl,
    write('CONCLUSION:'), nl,
    (HeuristicDelay =:= OptimalDelay ->
        write('RESULT: MATCH (Heuristic found optimal solution)')
    ;
        Diff is HeuristicDelay - OptimalDelay,
        format('RESULT: DIFFERENCE (Heuristic is ~2f min worse)', [Diff])
    ), nl,
    write('=========================================='), nl.
