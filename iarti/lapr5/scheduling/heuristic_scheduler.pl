:- module(heuristic_scheduler, [
    run_heuristic_schedule/2
]).

% This module implements a heuristic scheduling algorithm
% that prioritizes computational efficiency over optimality.
% It uses a Greedy EDD (Earliest Due Date) construction
% followed by local search refinement.

%% run_heuristic_schedule(-SeqTriplets, -TotalDelay)
%
% Main entry point for the heuristic scheduler.
% Returns the best sequence found and its total delay.
%
run_heuristic_schedule(SeqTriplets, TotalDelay) :-
    % 1. Find all vessels that were asserted by the transformer
    % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
    findall(V, user:vessel(V,_,_,_,_,_), LV),

    % 2. Check if we have any vessels to schedule
    (   LV \= []
    ->  true
    ;   throw(error(no_vessels_found, 'No vessels to schedule for the given day.'))
    ),

    % 3. Construct initial solution using Greedy EDD heuristic
    greedy_edd_schedule(LV, InitialSeq),

    % 4. Improve solution using local search
    local_search_improve(InitialSeq, ImprovedSeq),

    % 5. Calculate timeline and delay for final solution
    sequence_temporization(ImprovedSeq, SeqTriplets),
    sum_delays(SeqTriplets, TotalDelay).

%% greedy_edd_schedule(+Vessels, -SortedSequence)
%
% Constructs an initial solution using Earliest Due Date (EDD) heuristic.
% Sorts vessels by desired departure time (TDep) in ascending order.
% This is a well-known heuristic for minimizing total tardiness.
%
greedy_edd_schedule(Vessels, SortedSequence) :-
    % Create pairs of (TDep, VesselID) for sorting
    % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
    findall(
        (TDep, V),
        (
            member(V, Vessels),
            user:vessel(V, _, _, TDep, _, _)
        ),
        Pairs
    ),
    % Sort by departure time (ascending)
    sort(Pairs, SortedPairs),
    % Extract vessel IDs from sorted pairs
    pairs_values(SortedPairs, SortedSequence).

%% pairs_values(+Pairs, -Values)
%
% Helper predicate to extract values from a list of Key-Value pairs.
%
pairs_values([], []).
pairs_values([(_Key, Value)|RestPairs], [Value|RestValues]) :-
    pairs_values(RestPairs, RestValues).

% ============================================
% --- REUSED LOGIC FROM optimal_scheduler ---
% ============================================

%% sequence_temporization(+LV, -SeqTriplets)
%
% Calculates the timeline for a single sequence of vessels.
% Same logic as optimal scheduler.
%
sequence_temporization(LV, SeqTriplets):-
        sequence_temporization1(0, LV, SeqTriplets).

sequence_temporization1(EndPrevSeq, [V|LV], [(V,TInUnload,TEndLoad)|SeqTriplets]):-
            % Find the fact for this vessel
            % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
            user:vessel(V, _, TIn, _, TUnload, TLoad),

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
% Same logic as optimal scheduler.
%
sum_delays([], 0).
sum_delays([(V, _, TEndLoad)|LV], S):-
        % vessel/6: vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
        user:vessel(V, _, _, TDep, _, _),
        TPossibleDep is TEndLoad + 1,

        % If possible departure > desired, calculate delay
        ( (TPossibleDep > TDep, !, SV is TPossibleDep - TDep)
        ; SV is 0 % Otherwise, delay is 0
        ),

        sum_delays(LV, SLV),
        S is SV + SLV.

% ============================================
% --- LOCAL SEARCH REFINEMENT ---
% ============================================

%% swap_adjacent(+List, +Index, -SwappedList)
%
% Swaps elements at positions Index and Index+1 in the list.
% Index is 0-based.
%
swap_adjacent(List, Index, SwappedList) :-
    % Split list at Index
    length(Prefix, Index),
    append(Prefix, [Elem1, Elem2|Suffix], List),
    % Rebuild with swapped elements
    append(Prefix, [Elem2, Elem1|Suffix], SwappedList).

%% try_all_swaps(+Sequence, -BestSequence, -BestDelay)
%
% Evaluates all adjacent pairwise swaps and returns the best one.
% If no swap improves the solution, returns the original sequence.
%
try_all_swaps(Sequence, BestSequence, BestDelay) :-
    length(Sequence, N),
    N > 1,
    MaxIndex is N - 2,
    % Generate all possible swaps and their delays
    findall(
        (Delay, SwappedSeq),
        (
            between(0, MaxIndex, I),
            swap_adjacent(Sequence, I, SwappedSeq),
            sequence_temporization(SwappedSeq, Triplets),
            sum_delays(Triplets, Delay)
        ),
        Results
    ),
    % Sort by delay and get the best
    (   Results \= []
    ->  sort(Results, [(BestDelay, BestSequence)|_])
    ;   % No swaps possible, return original
        sequence_temporization(Sequence, Triplets),
        sum_delays(Triplets, BestDelay),
        BestSequence = Sequence
    ).
try_all_swaps(Sequence, Sequence, Delay) :-
    % Single element or empty list - no swaps possible
    sequence_temporization(Sequence, Triplets),
    sum_delays(Triplets, Delay).

%% local_search_improve(+CurrentSeq, -ImprovedSeq)
%
% Iteratively applies best swaps until no improvement is found (local optimum).
% Uses hill-climbing strategy with adjacent swap neighborhood.
%
local_search_improve(CurrentSeq, ImprovedSeq) :-
    % Calculate current delay
    sequence_temporization(CurrentSeq, CurrentTriplets),
    sum_delays(CurrentTriplets, CurrentDelay),

    % Try all adjacent swaps
    try_all_swaps(CurrentSeq, BestSwap, BestDelay),

    % If improvement found, continue searching
    (   BestDelay < CurrentDelay
    ->  local_search_improve(BestSwap, ImprovedSeq)
    ;   % Local optimum reached
        ImprovedSeq = CurrentSeq
    ).
