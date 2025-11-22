
% First support for IARTI project 2025/2026
% Scheduling Vessels Unload/Load - Heuristic Approach

vessel(va, 6, 63, 10, 16).
vessel(vb, 23, 50, 9, 7).
vessel(vc, 8, 40, 5, 12).
vessel(vd, 27, 40, 0, 8).
vessel(ve, 36, 70, 12, 0).
vessel(vf, 40, 60, 8, 6).
vessel(vg, 52, 80, 9, 10).
vessel(vi, 61, 90, 13, 8).
vessel(vj, 74, 100, 7, 7).
vessel(vk, 81, 110, 6, 8).
%vessel(vl, 90, 140, 22, 18).
%vessel(vm, 112, 140, 8, 7).
%vessel(vn, 82, 135, 13, 12).


sequence_temporization(LV,SeqTriplets):-
		sequence_temporization1(0,LV,SeqTriplets).


sequence_temporization1(EndPrevSeq,[V|LV],[(V,TInUnload,TEndLoad)|SeqTriplets]):-
			vessel(V,TIn,_,TUnload,TLoad),
			 ( (TIn> EndPrevSeq,!, TInUnload is TIn); TInUnload is EndPrevSeq+1),
		TEndLoad is TInUnload + TUnload+TLoad -1,
		sequence_temporization1(TEndLoad,LV,SeqTriplets).

sequence_temporization1(_,[],[]).


sum_delays([],0).

sum_delays([(V,_,TEndLoad)|LV],S):-
		vessel(V,_,TDep,_,_),TPossibleDep is TEndLoad+1,
		( (TPossibleDep>TDep,!,SV is TPossibleDep-TDep);SV is 0),
		sum_delays(LV,SLV),
		S is SV+SLV.


% Heuristic: Early Arrival Time
heuristic_early_arrival_time(SeqTripletsH,SDelaysH):-
    findall((Arrival,V),vessel(V,Arrival,_,_,_),LAV),
    sort(LAV,LAVSorted),
    obtain_vessels(LAVSorted,SeqV),
    sequence_temporization(SeqV,SeqTripletsH),
    write('SeqTripletsH='),write(SeqTripletsH),nl,
    sum_delays(SeqTripletsH,SDelaysH),!.

obtain_vessels([],[]).
obtain_vessels([(_,V)|LAV],[V|LV]):-obtain_vessels(LAV,LV).

% Heuristic: Early Departure Time
heuristic_early_departure_time(SeqTripletsH,SDelaysH):-
    findall((Departure,V),vessel(V,_,Departure,_,_),LDV),
    sort(LDV,LDVSorted),
    obtain_vessels(LDVSorted,SeqV),
    sequence_temporization(SeqV,SeqTripletsH),
    write('SeqTripletsH='),write(SeqTripletsH),nl,
    sum_delays(SeqTripletsH,SDelaysH),!.

run_test :-
    write('--- Heuristic: Early Arrival Time ---'), nl,
    get_time(T1),
    heuristic_early_arrival_time(Seq1, Delay1),
    get_time(T2),
    Time1 is T2 - T1,
    write('Total Delay: '), write(Delay1), nl,
    write('Time: '), write(Time1), nl, nl,
    
    write('--- Heuristic: Early Departure Time ---'), nl,
    get_time(T3),
    heuristic_early_departure_time(Seq2, Delay2),
    get_time(T4),
    Time2 is T4 - T3,
    write('Total Delay: '), write(Delay2), nl,
    write('Time: '), write(Time2), nl.
