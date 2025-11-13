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
:- use_module(library(http/http_files)).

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
:- http_handler('/swagger', http_redirect(see_other, '/swagger/'), []).
:- http_handler('/swagger/', serve_swagger_ui, [prefix]).
:- http_handler('/openapi.json', serve_openapi_spec, []).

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
% Swagger UI Handler
% ============================================

serve_swagger_ui(Request) :-
    memberchk(path(Path), Request),
    (   Path = '/swagger/' 
    ->  serve_swagger_html(Request)
    ;   atom_concat('/swagger/', RelPath, Path),
        atom_concat('swagger-ui/', RelPath, FilePath),
        http_reply_file(FilePath, [unsafe(true)], Request)
    ).

serve_swagger_html(_Request) :-
    format('Content-type: text/html~n~n'),
    format('<!DOCTYPE html>~n'),
    format('<html lang="en">~n'),
    format('<head>~n'),
    format('  <meta charset="UTF-8">~n'),
    format('  <title>IARTI API Documentation</title>~n'),
    format('  <link rel="stylesheet" type="text/css" href="swagger-ui.css">~n'),
    format('  <link rel="stylesheet" type="text/css" href="swagger-ui-standalone-preset.css">~n'),
    format('  <style>~n'),
    format('    html { box-sizing: border-box; overflow: -moz-scrollbars-vertical; overflow-y: scroll; }~n'),
    format('    *, *:before, *:after { box-sizing: inherit; }~n'),
    format('    body { margin:0; padding:0; }~n'),
    format('  </style>~n'),
    format('</head>~n'),
    format('<body>~n'),
    format('  <div id="swagger-ui"></div>~n'),
    format('  <script src="swagger-ui-bundle.js"></script>~n'),
    format('  <script src="swagger-ui-standalone-preset.js"></script>~n'),
    format('  <script>~n'),
    format('    window.onload = function() {~n'),
    format('      window.ui = SwaggerUIBundle({~n'),
    format('        url: "/openapi.json",~n'),
    format('        dom_id: "#swagger-ui",~n'),
    format('        deepLinking: true,~n'),
    format('        presets: [~n'),
    format('          SwaggerUIBundle.presets.apis,~n'),
    format('          SwaggerUIStandalonePreset~n'),
    format('        ],~n'),
    format('        plugins: [~n'),
    format('          SwaggerUIBundle.plugins.DownloadUrl~n'),
    format('        ],~n'),
    format('        layout: "StandaloneLayout"~n'),
    format('      });~n'),
    format('    };~n'),
    format('  </script>~n'),
    format('</body>~n'),
    format('</html>~n').

% ============================================
% OpenAPI Specification Endpoint
% ============================================

serve_openapi_spec(_Request) :-
    reply_json_dict(_{
        openapi: "3.0.0",
        info: _{
            title: "IARTI Planning and Scheduling API",
            description: "Stateless scheduling API that consumes other backend data and computes plans dynamically.",
            version: "1.0.0",
            contact: _{
                name: "IARTI Team"
            }
        },
        servers: [
            _{url: "https://vs-gate.dei.isep.ipp.pt:40479", description: "Production Server"},
            _{url: "http://localhost:5050", description: "Local Development"}
        ],
        paths: _{
            '/api/iarti/schedule': _{
                get: _{
                    summary: "Check scheduling service",
                    description: "Returns the status of the scheduling service",
                    responses: _{
                        '200': _{
                            description: "Service is running",
                            content: _{
                                'application/json': _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "ok"},
                                            message: _{type: "string"},
                                            endpoints: _{type: "array", items: _{type: "string"}}
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                post: _{
                    summary: "Compute schedule",
                    description: "Computes an operational schedule dynamically based on input parameters",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        notificationId: _{type: "string", example: "NOT-001"},
                                        requirements: _{type: "object"}
                                    }
                                }
                            }
                        }
                    },
                    responses: _{
                        '200': _{
                            description: "Schedule computed successfully",
                            content: _{
                                'application/json': _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string"},
                                            message: _{type: "string"},
                                            schedule: _{
                                                type: "object",
                                                properties: _{
                                                    notificationId: _{type: "string"},
                                                    assignedDock: _{type: "string"},
                                                    assignedResources: _{type: "array", items: _{type: "string"}},
                                                    assignedStaff: _{type: "array", items: _{type: "string"}},
                                                    startTime: _{type: "string", format: "date-time"},
                                                    endTime: _{type: "string", format: "date-time"},
                                                    estimatedDuration: _{type: "integer"}
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        '500': _{
                            description: "Internal server error",
                            content: _{
                                'application/json': _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string"},
                                            message: _{type: "string"}
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            '/api/iarti/health': _{
                get: _{
                    summary: "Health check",
                    description: "Returns the health status of the service",
                    responses: _{
                        '200': _{
                            description: "Service is healthy",
                            content: _{
                                'application/json': _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string"},
                                            service: _{type: "string"},
                                            version: _{type: "string"},
                                            stateless: _{type: "boolean"}
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            '/api/iarti/docs': _{
                get: _{
                    summary: "API documentation (JSON)",
                    description: "Returns the OpenAPI specification in JSON format",
                    responses: _{'200': _{description:"OpenAPI spec"}}
                }
            }
        }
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
            "GET /api/iarti/docs",
            "GET /swagger - Swagger UI Documentation"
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
    format(' Swagger UI available at http://localhost:~w/swagger~n', [Port]),
    format(' Ready to receive scheduling requests.~n', []),
    thread_get_message(quit).

:- initialization(server(5050), main).