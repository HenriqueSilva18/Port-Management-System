:- module(test_data_aggregation, [
    test_aggregate_data/1
]).

:- use_module('../data/data_aggregation').

% test_aggregate_data(+Date)
%
% Tests the main data aggregation predicate for a given date and prints the result.
test_aggregate_data(Date) :-
    (   catch(aggregate_daily_data(Date, AggregatedData), E, true)
    ->  (   var(E)
        ->  print_term(AggregatedData, [])
        ;   format('Error aggregating data: ~w~n', [E])
        )
    ;   format('Failed to aggregate data for ~w.~n', [Date])
    ).
