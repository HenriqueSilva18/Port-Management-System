:- module(planning_data, [
    fetch_daily_availability/3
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
% fetch_daily_availability(+Date, +Token, -Data)
fetch_daily_availability(Date, Token, Data) :-
    BaseURL = 'https://vs-gate.dei.isep.ipp.pt:10926/api',
    
    format(atom(URL), '~w/Planning/daily-availability?date=~w', [BaseURL, Date]),
    
    format(user_error, 'DEBUG: Fetching from URL: ~w~n', [URL]),
    (   Token == '' -> format(user_error, 'DEBUG: Warning - No Token provided~n', []) ; true ),
    
    setup_call_cleanup(
        http_open(URL, In, [
            cert_verify_hook(cert_accept_any),
            request_header('Authorization'=Token)
        ]),
        json_read_dict(In, Data),
        close(In)
    ),
    format(user_error, 'DEBUG: Fetched Data: ~w~n', [Data]).
