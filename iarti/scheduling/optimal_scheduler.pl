:- module(optimal_scheduler, [
    run_optimal_schedule/2
]).

% This module reads `vessel/6` facts, which are declared
% dynamic in the main `server.pl` module.

% This fact is used locally to store the best-so-far solution
:- dynamic shortest_delay/2.

%% run_optimal_schedule(-SeqBetterTriplets, -SShortestDelay)
%
% Main entry point. Runs the permutation loop and retracts
% the best solution.
%
run_optimal_schedule(SeqBetterTriplets, SShortestDelay) :-
    (   obtain_seq_shortest_delay1
    ;   true % This 'true' catches the final 'fail'
    ),
    % Once the loop is done, retract the best solution found
    retract(shortest_delay(SeqBetterTriplets, SShortestDelay)),!.

%% obtain_seq_shortest_delay1
%
% This is the "generate-and-test" engine from scheduling_vessels_2.pl
% It will fail after all permutations are checked.
%
obtain_seq_shortest_delay1 :-
    % 1. Initialize with a very high delay
    asserta(shortest_delay(_, 100000)),

    % 2. Find all vessels that were asserted by the transformer
    % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
    findall(V, vessel(V,_,_,_,_,_), LV),

    % 3. Check if we have any vessels to schedule
    (   LV \= []
    ->  true
    ;   throw(error(no_vessels_found, 'No vessels to schedule for the given day.'))
    ),

    % 4. Generate one permutation (e.g., [va,vb,vc])
    permutation(LV, SeqV),

    % 5. Calculate its timeline
    sequence_temporization(SeqV, SeqTriplets),

    % 6. Calculate its total delay
    sum_delays(SeqTriplets, S),

    % 7. Compare and update the best-so-far
    compare_shortest_delay(SeqTriplets, S),

    % 8. Force backtracking to permutation/2 to get the next sequence
    fail.

% ============================================
% --- LOGIC FROM scheduling_vessels_2.pl ---
% (No changes needed below this line)
% ============================================

%% sequence_temporization(+LV, -SeqTriplets)
%
% Calculates the timeline for a single sequence of vessels.
%
sequence_temporization(LV, SeqTriplets):-
        sequence_temporization1(0, LV, SeqTriplets).

sequence_temporization1(EndPrevSeq, [V|LV], [(V,TInUnload,TEndLoad)|SeqTriplets]):-
            % Find the fact for this vessel
            % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
            vessel(V, _, TIn, _, TUnload, TLoad),

            % Start time is either arrival time or (end of previous + 1)
            ( (TIn > EndPrevSeq, !, TInUnload is TIn)
            ; TInUnload is EndPrevSeq + 1
            ),

            TEndLoad is TInUnload + TUnload + TLoad - 1,
            sequence_temporization1(TEndLoad, LV, SeqTriplets).
sequence_temporization1(_, [], []).

%% sum_delays(+SeqTriplets, -S)
%
% Calculates the total delay for a single timed sequence.
%
sum_delays([], 0).
sum_delays([(V, _, TEndLoad)|LV], S):-
        % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
        vessel(V, _, _, TDep, _, _),
        TPossibleDep is TEndLoad + 1,

        % If possible departure > desired, calculate delay
        ( (TPossibleDep > TDep, !, SV is TPossibleDep - TDep)
        ; SV is 0 % Otherwise, delay is 0
        ),

        sum_delays(LV, SLV),
        S is SV + SLV.

%% compare_shortest_delay(+SeqTriplets, +S)
%
% Compares the current sequence's delay (S) with the
% best-so-far (SLower) and updates if it's better.
%
compare_shortest_delay(SeqTriplets, S):-
    shortest_delay(_, SLower),
    (   (S < SLower, !,
        retract(shortest_delay(_, _)),
        asserta(shortest_delay(SeqTriplets, S))
        )
    ;   true
    ).
