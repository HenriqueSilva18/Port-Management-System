:- module(planning_data, [
    fetch_daily_availability/2,
    fetch_daily_availability/3
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(ssl)).

% cert_accept_any(+SSL, -Continue)
cert_accept_any(_SSL, continue).

% fetch_json(+URL, -Dict) - without auth
fetch_json(URL, Dict) :-
    setup_call_cleanup(
        http_open(URL, In, [cert_verify_hook(cert_accept_any)]),
        json_read_dict(In, Dict),
        close(In)
    ).

% fetch_json_auth(+URL, +Token, -Dict) - with auth
fetch_json_auth(URL, Token, Dict) :-
    (Token \= '' ->
        Options = [
            cert_verify_hook(cert_accept_any),
            request_header('Authorization'=Token)
        ]
    ;
        Options = [cert_verify_hook(cert_accept_any)]
    ),
    setup_call_cleanup(
        http_open(URL, In, Options),
        json_read_dict(In, Dict),
        close(In)
    ).

% fetch_daily_availability(+Date, -Data) - without auth (legacy)
fetch_daily_availability(Date, Data) :-
    fetch_daily_availability(Date, '', Data).

% fetch_daily_availability(+Date, +Token, -Data) - with auth
fetch_daily_availability(Date, Token, Data) :-
    BaseURL = 'http://host.docker.internal:5005/api',
    
    format(atom(URL), '~w/Planning/daily-availability?date=~w', [BaseURL, Date]),
    
    format(user_error, 'DEBUG: Fetching from URL: ~w~n', [URL]),
    fetch_json_auth(URL, Token, Data),
    format(user_error, 'DEBUG: Fetched Data: ~w~n', [Data]).
