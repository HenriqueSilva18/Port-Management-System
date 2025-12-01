:- module(planning_data, [
    fetch_daily_availability/2
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(ssl)).

% cert_accept_any(+SSL, -Continue)
cert_accept_any(_SSL, continue).

% fetch_json(+URL, -Dict)
fetch_json(URL, Dict) :-
    setup_call_cleanup(
        http_open(URL, In, [cert_verify_hook(cert_accept_any)]),
        json_read_dict(In, Dict),
        close(In)
    ).

% fetch_daily_availability(+Date, -Data)
fetch_daily_availability(Date, Data) :-
    format(atom(URL), 'http://host.docker.internal:5005/api/Planning/daily-availability?date=~w', [Date]),
    format(user_error, 'DEBUG: Fetching from URL: ~w~n', [URL]),
    fetch_json(URL, Data),
    format(user_error, 'DEBUG: Fetched Data: ~w~n', [Data]).
