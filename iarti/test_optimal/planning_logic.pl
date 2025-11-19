% planning_logic.pl
% :- consult('planning_data.pl').
:- dynamic vessel/5.
:- dynamic staff/3.
:- dynamic crane/4.
:- dynamic shortest_delay/2.

% ============================================================
% 1. PRODUCTIVITY CHECK (Dynamic Speed)
% ============================================================

% get_productivity(+Time, -ContainersPerMinute)
get_productivity(Time, CPM) :-
    staff(_, SStart, SEnd), Time >= SStart, Time < SEnd,
    crane(_, CStart, CEnd, CPH), Time >= CStart, Time < CEnd,
    CPM is CPH / 60.

% ============================================================
% 2. WORK SIMULATION (Decrement Containers)
% ============================================================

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
    (NextMin > 1440 -> fail ; process_cargo(NextMin, ContainersLeft, FinalTime)).

find_first_start(Time, Time) :- get_productivity(Time, _), !.
find_first_start(Time, ActualStart) :-
    Next is Time + 1,
    (Next > 1440 -> fail ; find_first_start(Next, ActualStart)).

% ============================================================
% 3. SCHEDULING ALGORITHM
% ============================================================

sequence_temporization(LV, SeqTriplets) :-
    sequence_temporization1(0, LV, SeqTriplets).

sequence_temporization1(_, [], []).

sequence_temporization1(EndPrevSeq, [V|LV], [(V, ActualStart, ActualEnd)|SeqTriplets]) :-
    vessel(V, Arrival, _, CUnload, CLoad),
    (Arrival > EndPrevSeq -> P1 = Arrival ; P1 = EndPrevSeq),
    find_first_start(P1, ActualStart),
    TotalContainers is CUnload + CLoad,
    process_cargo(ActualStart, TotalContainers, ActualEnd),
    sequence_temporization1(ActualEnd, LV, SeqTriplets).

% ============================================================
% 4. SOLVER
% ============================================================

sum_delays([], 0).
sum_delays([(V, _, ActualEnd)|LV], S) :-
    vessel(V, _, ETDeparture, _, _),
    (ActualEnd > ETDeparture -> Delay is ActualEnd - ETDeparture ; Delay is 0),
    sum_delays(LV, RemDelays),
    S is Delay + RemDelays.

obtain_seq_shortest_delay(_, _) :-
    retractall(shortest_delay(_, _)),
    asserta(shortest_delay([], 999999)),
    findall(Imo, vessel(Imo,_,_,_,_), LV),
    permutation(LV, SeqV),
    sequence_temporization(SeqV, SeqTriplets),
    sum_delays(SeqTriplets, Cost),
    compare_shortest_delay(SeqTriplets, Cost),
    fail.

obtain_seq_shortest_delay(Seq, Cost) :-
    shortest_delay(Seq, Cost).

compare_shortest_delay(SeqTriplets, S) :-
    shortest_delay(_, CurrentBest),
    S < CurrentBest, !,
    retract(shortest_delay(_, _)),
    asserta(shortest_delay(SeqTriplets, S)).
compare_shortest_delay(_, _).

% ============================================================
% 5. DEBUG & VISUALIZATION
% ============================================================

% Call this predicate to run the test and print the results nicely
test_debug :-
    write('--- STARTING SIMULATION ---'), nl,
    get_time(TStart),
    obtain_seq_shortest_delay(Seq, Delay),
    get_time(TEnd),
    TotalTime is TEnd - TStart,
    
    nl, write('--- OPTIMAL SCHEDULE FOUND ---'), nl,
    print_seq(Seq),
    nl,
    format('Total Delay Cost: ~2f minutes', [Delay]), nl,
    format('Computation Time: ~3f seconds', [TotalTime]), nl.

print_seq([]).
print_seq([(V, Start, End)|T]) :-
    format_time(Start, S_Str),
    format_time(End, E_Str),
    format('~w: ~w -> ~w', [V, S_Str, E_Str]), nl,
    print_seq(T).

% Converts Minutes to HH:MM string
format_time(Min, Str) :-
    H is floor(Min) div 60,
    M is floor(Min) mod 60,
    format(string(Str), '~d:~|~`0t~d~2+', [H, M]).