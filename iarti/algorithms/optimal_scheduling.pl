
% First support for IARTI project 2025/2026
% Scheduling Vessels Unload/Load

:-dynamic shortest_delay/2.                                            % Declares shortest_delay/2 as a dynamic predicate so it can be updated at runtime


vessel(va, 6, 63, 10, 16).                                             % Defines vessel va: Arrival=6, Deadline=63, Unload=10, Load=16
vessel(vb, 23, 50, 9, 7).                                              % Defines vessel vb: Arrival=23, Deadline=50, Unload=9, Load=7
vessel(vc, 8, 40, 5, 12).                                              % Defines vessel vc: Arrival=8, Deadline=40, Unload=5, Load=12
vessel(vd, 27, 40, 0, 8).                                              % Defines vessel vd: Arrival=27, Deadline=40, Unload=0, Load=8
vessel(ve, 36, 70, 12, 0).                                             % Defines vessel ve: Arrival=36, Deadline=70, Unload=12, Load=0
vessel(vf, 40, 60, 8, 6).                                              % Defines vessel vf: Arrival=40, Deadline=60, Unload=8, Load=6
vessel(vg, 52, 80, 9, 10).                                             % Defines vessel vg: Arrival=52, Deadline=80, Unload=9, Load=10
vessel(vi, 61, 90, 13, 8).                                             % Defines vessel vi: Arrival=61, Deadline=90, Unload=13, Load=8
vessel(vj, 74, 100, 7, 7).                                             % Defines vessel vj: Arrival=74, Deadline=100, Unload=7, Load=7
vessel(vk, 81, 110, 6, 8).                                             % Defines vessel vk: Arrival=81, Deadline=110, Unload=6, Load=8
%vessel(vl, 90, 140, 22, 18).                                          % Commented out vessel vl
%vessel(vm, 112, 140, 8, 7).                                           % Commented out vessel vm
%vessel(vn, 82, 135, 13, 12).                                          % Commented out vessel vn





sequence_temporization(LV,SeqTriplets):-                               % Main predicate to calculate timing for a sequence of vessels
		sequence_temporization1(0,LV,SeqTriplets).                     % Calls helper with initial end time of 0


sequence_temporization1(EndPrevSeq,[V|LV],[(V,TInUnload,TEndLoad)|SeqTriplets]):- % Process the head vessel V in the list
			vessel(V,TIn,_,TUnload,TLoad),                             % Retrieve vessel details: Arrival (TIn), Unload Duration, Load Duration
			 ( (TIn> EndPrevSeq,!, TInUnload is TIn); TInUnload is EndPrevSeq+1), % If arrival > prev end, start at arrival; else start immediately after prev
		TEndLoad is TInUnload + TUnload+TLoad -1,                      % Calculate end time: Start + Unload + Load - 1
		sequence_temporization1(TEndLoad,LV,SeqTriplets).              % Recursively process the rest of the list with new end time

sequence_temporization1(_,[],[]).                                      % Base case: Empty list results in empty triplets


sum_delays([],0).                                                      % Base case: Empty list has 0 delay

sum_delays([(V,_,TEndLoad)|LV],S):-                                    % Calculate total delay for a list of triplets
		vessel(V,_,TDep,_,_),TPossibleDep is TEndLoad+1,               % Get desired departure (TDep) and calculate actual departure (TPossibleDep)
		( (TPossibleDep>TDep,!,SV is TPossibleDep-TDep);SV is 0),      % If actual > desired, delay is difference; else delay is 0
		sum_delays(LV,SLV),                                            % Recursively calculate delay for the rest
		S is SV+SLV.                                                   % Sum current delay and rest delay


obtain_seq_shortest_delay(SeqBetterTriplets, SShortestDelay):-         % Main entry point to find optimal sequence
    get_time(Ti),                                                      % Get start time for performance measurement
    (obtain_seq_shortest_delay1;true),                                 % Run the search (fail-loop), then succeed
    retract(shortest_delay(SeqBetterTriplets, SShortestDelay)),        % Retrieve the best result found
    write('Better Sequence: '),write(SeqBetterTriplets),nl,            % Print the best sequence
    write('Shortest Delay: '),write(SShortestDelay),nl,                % Print the shortest delay
    get_time(Tf),                                                      % Get end time
    T is Tf-Ti,                                                        % Calculate duration
    write('Time to generate the shortest delay solution: '),write(T),nl. % Print duration


obtain_seq_shortest_delay1:-                                           % Helper to drive the permutation search
    asserta(shortest_delay(_,100000)),                                 % Initialize best delay with a very high value
    findall(V,vessel(V,_,_,_,_),LV),!,                                 % Get all vessels into a list LV
    permutation(LV,SeqV),                                              % Generate a permutation of vessels
    sequence_temporization(SeqV,SeqTriplets),                          % Calculate timing for this permutation
    sum_delays(SeqTriplets,S),                                         % Calculate total delay for this permutation
    compare_shortest_delay(SeqTriplets,S),                             % Compare with current best and update if better
    fail.                                                              % Force backtracking to find next permutation

compare_shortest_delay(SeqTriplets,S):-                                % Check if current solution is better
 shortest_delay(_,SLower),                                             % Get current lowest delay
    ((S<SLower,!,retract(shortest_delay(_,_)),asserta(shortest_delay(SeqTriplets,S)));true). % If new S < SLower, update best; else do nothing


run_test :-
    obtain_seq_shortest_delay(Seq, Delay),
    safe_log('Best sequence: ~w~n', [Seq]),
    safe_log('Total delay: ~w hours~n', [Delay]).

safe_log(Format, Args) :-
    catch(with_output_to(user_error, format(Format, Args)), _, true).