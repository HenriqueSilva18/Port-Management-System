% Test Balancing
:- use_module('../algorithm/balancing').
:- use_module('../data/balancing_data').

run_tests :-
    nl,
    run_test_basic_execution,
    run_test_verify_calculation,
    run_test_heuristic_logic,
    nl, write('Done.'), nl.

% Test 1: Real data - 30 vessels, 4 docks
run_test_basic_execution :-
    write('Test 1: Basic Execution'), nl,
    findall(vessel(Id, Ar, Dp, Un, Lo), vessel(Id, Ar, Dp, Un, Lo), Vessels),
    findall(dock(Id, Cranes), dock(Id, Cranes), Docks),
    solve_balancing(Vessels, Docks, Schedule),
    print_all(Schedule),
    print_dock_totals(Schedule),
    length(Schedule, Len),
    (Len == 30, !, write('PASS') ; write('FAIL')), nl, nl.

% Test 2: (Unload + Load + Cranes - 1) // Cranes
run_test_verify_calculation :-
    write('Test 2: Calculation Formula'), nl,
    Vessels = [vessel(v1, 10, 20, 5, 0)],
    Docks = [dock(d1, 2)],
    solve_balancing(Vessels, Docks, Schedule),
    print_all(Schedule),
    print_dock_totals(Schedule),
    (Schedule = [assignment(v1, d1, 3)], !, write('PASS') ; write('FAIL')), nl, nl.

% Test 3: Load balancing across 2 docks
run_test_heuristic_logic :-
    write('Test 3: Load Balancing'), nl,
    Docks = [dock(d1, 1), dock(d2, 1)],
    Vessels = [vessel(v1, 10, 100, 10, 0), vessel(v2, 20, 100, 5, 0), vessel(v3, 30, 100, 5, 0)],
    solve_balancing(Vessels, Docks, Schedule),
    print_all(Schedule),
    print_dock_totals(Schedule),
    (   member(assignment(v1, d1, 10), Schedule),
        member(assignment(v2, d2, 5), Schedule),
        member(assignment(v3, d2, 5), Schedule),
        !, write('PASS') ; write('FAIL')), nl, nl.

% Print all assignments
print_all([]).
print_all([assignment(V, D, T)|Rest]) :-
    format('  ~w -> ~w (time: ~w)~n', [V, D, T]),
    print_all(Rest).

% Print dock totals
print_dock_totals(Schedule) :-
    findall(D, member(assignment(_, D, _), Schedule), AllDocks),
    sort(AllDocks, UniqueDocks),
    write('Dock totals: '),
    print_each_dock_total(UniqueDocks, Schedule),
    nl.

print_each_dock_total([], _).
print_each_dock_total([D|Rest], Schedule) :-
    findall(T, member(assignment(_, D, T), Schedule), Times),
    sum_list(Times, Total),
    format('~w=~w ', [D, Total]),
    print_each_dock_total(Rest, Schedule).

sum_list([], 0).
sum_list([H|T], Sum) :- sum_list(T, Rest), Sum is H + Rest.