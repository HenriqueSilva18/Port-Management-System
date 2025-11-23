:- module(test_api_data, [
    test_count_containers/1
]).

:- use_module('../utils/utils').

% test_count_containers(+NotificationId)
%
% Tests the count_containers_by_manifest/2 predicate from the utils module.
test_count_containers(NotificationId) :-
    (   catch(count_containers_by_manifest(NotificationId, Counts), E, true)
    ->  (   var(E)
        ->  format('Container counts for ~w: ~w~n', [NotificationId, Counts])
        ;   format('Error counting containers: ~w~n', [E])
        )
    ;   format('Failed to get container counts for ~w.~n', [NotificationId])
    ).
