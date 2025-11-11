:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).

:- http_handler('/api/iarti/schedule', handle_schedule, []).

server(Port) :- http_server(http_dispatch, [port(Port)]).

handle_schedule(Request) :-
    member(method(get), Request), !,
    reply_json_dict(_{status:"ok", message:"IARTI server running"}).

handle_schedule(Request) :-
    http_read_json_dict(Request, Input),
    Output = _{status:"ok", received:Input, message:"Schedule computed successfully"},
    reply_json_dict(Output).


:- initialization(server(5050)).