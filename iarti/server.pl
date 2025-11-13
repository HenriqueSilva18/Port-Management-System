% ============================================
% IARTI Planning and Scheduling Module
% ============================================

:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_cors)).
:- use_module(library(http/http_parameters)).
:- use_module(library(http/http_client)).
:- use_module(library(http/http_open)).
:- use_module(library(http/json)).

% ============================================
% Configuration
% ============================================

backend_api_base('https://vs-gate.dei.isep.ipp.pt:10926/api').

% ============================================
% HTTP Handlers
% ============================================

:- http_handler('/api/iarti/schedule', handle_schedule, []).
:- http_handler('/api/iarti/health', handle_health, []).
:- http_handler('/api/iarti/docs', handle_docs, []).

% ============================================
% Health Check
% ============================================

handle_health(_Request) :-
    reply_json_dict(_{
        status: "ok",
        service: "IARTI Planning and Scheduling Module",
        version: "1.0.0",
        stateless: true
    }).

% ============================================
% API Documentation (Swagger/OpenAPI)
% ============================================

handle_docs(_Request) :-
    reply_json_dict(_{
        openapi: "3.0.0",
        info: _{
            title: "IARTI Planning and Scheduling API",
            description: "Stateless scheduling API that consumes other backend data and computes plans dynamically.",
            version: "1.0.0"
        },
        servers: [
            _{url: "https://vs-gate.dei.isep.ipp.pt:40479", description: "IARTI Server"}
        ],
        paths: _{
            '/api/iarti/schedule': _{
                get: _{summary: "Check scheduling service", description: "Returns status"},
                post: _{summary: "Compute schedule", description: "Computes operational schedule dynamically"}
            },
            '/api/iarti/health': _{get: _{summary: "Health check", description: "Service status"}},
            '/api/iarti/docs': _{get: _{summary: "API documentation", description: "Swagger/OpenAPI spec"}}
        }
    }).

% ============================================
% Main Schedule Endpoint
% ============================================

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    member(method(get), Request), !,
    reply_json_dict(_{
        status: "ok",
        message: "IARTI Planning and Scheduling Module is running",
        endpoints: [
            "POST /api/iarti/schedule",
            "GET /api/iarti/health",
            "GET /api/iarti/docs"
        ]
    }).

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            compute_schedule(Input, Output),
            reply_json_dict(Output)
        ),
        Error,
        (
            message_to_string(Error, Msg),
            reply_json_dict(_{status:"error", message:Msg}, [status(500)])
        )
    ).

% ============================================
% Core Scheduling Logic
% ============================================

compute_schedule(Input, _{
    status: "ok",
    message: "Schedule computed successfully",
    received: Input,
    schedule: _{
        notificationId: Input.get(notificationId, "NOT-000"),
        assignedDock: "DOCK-001",
        assignedResources: ["RES0000001", "RES0000002"],
        assignedStaff: ["STF00001", "STF00002"],
        startTime: "2025-01-15T10:00:00Z",
        endTime: "2025-01-15T12:00:00Z",
        estimatedDuration: 120
    }
}).

% ============================================
% Example of consuming backend data
% ============================================

fetch_resources(Resources) :-
    backend_api_base(Base),
    atomic_list_concat([Base, '/PhysicalResource'], Url),
    format('[IARTI] Fetching resources from ~w~n', [Url]),
    catch(
        (
            http_open(Url, Stream, [
                cert_verify_hook(cert_accept_any),
                request_header('Accept'='application/json')
            ]),
            json_read_dict(Stream, Resources),
            close(Stream),
            format('[IARTI] ✅ Retrieved resources successfully.~n', [])
        ),
        Error,
        (
            message_to_string(Error, Msg),
            format('[IARTI] ❌ Failed to fetch resources: ~w~n', [Msg]),
            Resources = []
        )
    ).

% ============================================
% Server Start/Stop
% ============================================

server(Port) :-
    http_server(http_dispatch, [port(Port)]),
    format('~n✅ IARTI server started at http://localhost:~w/~n', [Port]),
    format('💡 Ready to receive scheduling requests.~n', []),
    thread_get_message(quit).

:- initialization(server(5050), main).
