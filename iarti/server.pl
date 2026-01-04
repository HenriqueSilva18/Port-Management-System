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
% Removed: :- reexport(library(date_time)). % Per user request, no longer re-exporting date_time library

% --- Load all application modules ---
:- use_module('data/data_aggregation').
:- use_module('data/data_transformation').
:- use_module('scheduling/optimal_scheduler').
:- use_module('scheduling/alternative_endpoint').
:- use_module('scheduling/automatic_scheduler').
:- use_module('lapr5/multi_crane_lapr').
:- use_module('lapr5/heuristic_dspt_lapr').
:- use_module('lapr5/brute_force_lapr').
:- use_module('lapr5/rc_dspt_lapr').
:- use_module('lapr5/rc_genetic_lapr').
:- use_module('lapr5/rc_optimal_lapr').
:- use_module('lapr5/data/planning_data').
:- use_module('scheduling/operation_plan_generator').
:- use_module('scheduling/optimal_plan_generator').
:- use_module('scheduling/dspt_plan_generator').
:- use_module('scheduling/genetic_plan_generator').

:- dynamic vessel/6.

% Setup alternative endpoint (US 3.4.4)
:- setup_alternative_endpoint.

% ============================================
% Configuration
% ============================================
:- set_prolog_flag(stack_limit, 4_294_967_296). % Aumentar para 4GB
backend_api_base('https://vs-gate.dei.isep.ipp.pt:10926/api').

% ============================================
% HTTP Handlers
% ============================================

:- http_handler('/api/iarti/schedule-optimal', handle_rc_optimal_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule-multi-crane', handle_multi_crane_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule-heuristic-dspt', handle_heuristic_dspt_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule-automatic', handle_automatic_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule-rc-dspt', handle_rc_dspt_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule-rc-genetic', handle_rc_genetic_schedule, [methods([post, options])]).
:- http_handler('/api/iarti/schedule', handle_schedule, []).
:- http_handler('/api/iarti/generate-operation-plans', handle_generate_operation_plans, [methods([post, options])]).
:- http_handler('/api/iarti/health', handle_health, []).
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
% Daily Schedule Endpoint (US 3.4.2)
% ============================================

handle_daily_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_daily_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            % 1. Read and validate input
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),
            
            % 1b. Get Authorization header
            (   member(authorization(Token), Request)
            ->  true
            ;   % Fallback for development/testing if no token provided (will likely fail at vs-gate)
                Token = '' 
            ),

            % 2. Orchestrate the scheduling process
            aggregate_daily_data(Date, Token, AggregatedData),
            
            % DEBUG: Log aggregated data stats
            length(AggregatedData.notifications, NCount),
            length(AggregatedData.cranes, CCount),
            length(AggregatedData.staff, SCount),
            format(user_error, '[DEBUG] Data Stats - Notifs: ~w, Cranes: ~w, Staff: ~w~n', [NCount, CCount, SCount]),

            % Validation checks
            (   NCount = 0 -> throw(error(infeasible_schedule, 'No notifications found for this date.')) ; true ),
            (   CCount = 0 -> throw(error(infeasible_schedule, 'No active cranes found.')) ; true ),
            (   SCount = 0 -> throw(error(infeasible_schedule, 'No available staff found.')) ; true ),

            (   generate_schedule(AggregatedData, Schedule),
                % 3. On success, reply with the schedule
                reply_json_dict(_{status: "ok", schedule: Schedule})
            ;   % 3b. Handle infeasibility
                throw(error(infeasible_schedule, 'Could not generate a valid schedule.'))
            )
        ),
        Error,
        % 4. Handle all other errors
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(infeasible_schedule, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(409)])
            ;   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Multi-Crane Schedule Endpoint (LAPR5)
% ============================================

handle_multi_crane_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_multi_crane_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            solve_multi_crane_lapr(Date, Schedule, TotalDelay, ComputationTime),
            
            reply_json_dict(_{status: "ok", schedule: Schedule, totalDelay: TotalDelay, computationTime: ComputationTime})
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Heuristic DSPT Schedule Endpoint (LAPR5)
% ============================================

handle_heuristic_dspt_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_heuristic_dspt_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            solve_heuristic_dspt(Date, Schedule, TotalDelay, ComputationTime),
            
            reply_json_dict(_{status: "ok", schedule: Schedule, totalDelay: TotalDelay, computationTime: ComputationTime})
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Automatic Schedule Endpoint (US 4.3.2)
% ============================================

handle_automatic_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_automatic_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            solve_automatic(Date, Schedule, TotalDelay, ComputationTime, Strategy),
            
            reply_json_dict(_{
                status: "ok", 
                schedule: Schedule, 
                totalDelay: TotalDelay, 
                computationTime: ComputationTime,
                strategy: Strategy
            })
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% RC-DSPT Schedule Endpoint (Resource-Constrained DSPT)
% ============================================

handle_rc_dspt_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_rc_dspt_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            solve_rc_dspt(Date, Schedule, TotalDelay, ComputationTime),
            
            reply_json_dict(_{
                status: "ok", 
                algorithm: "rc-dspt",
                schedule: Schedule, 
                totalDelay: TotalDelay, 
                computationTime: ComputationTime
            })
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% RC-Genetic Schedule Endpoint (Resource-Constrained Genetic)
% ============================================

handle_rc_genetic_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_rc_genetic_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            solve_rc_genetic(Date, Schedule, TotalDelay, ComputationTime),
            
            reply_json_dict(_{
                status: "ok", 
                algorithm: "rc-genetic",
                schedule: Schedule, 
                totalDelay: TotalDelay, 
                computationTime: ComputationTime
            })
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% RC-Optimal Schedule Endpoint (Resource-Constrained Optimal/Brute Force)
% ============================================

handle_rc_optimal_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_rc_optimal_schedule(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            % Get Authorization header
            (   member(authorization(Token), Request)
            ->  true
            ;   Token = ''
            ),

            solve_rc_optimal(Date, Token, Schedule, TotalDelay, ComputationTime),
            
            reply_json_dict(_{
                status: "ok", 
                algorithm: "rc-optimal",
                schedule: Schedule, 
                totalDelay: TotalDelay, 
                computationTime: ComputationTime
            })
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Generate Operation Plans Endpoint
% ============================================

handle_generate_operation_plans(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_generate_operation_plans(Request) :-
    cors_enable(Request, [methods([post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            (   get_dict(date, Input, Date), Date \= ''
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            % Get Authorization header (try multiple formats)
            (   memberchk(authorization(AuthValue), Request)
            ->  (   atom_concat('Bearer ', Token, AuthValue)
                ->  true
                ;   Token = AuthValue  % Already without Bearer prefix
                )
            ;   Token = ''
            ),
            format(user_error, '[IARTI] Token extracted: ~w~n', [Token]),

            % Get author (name) and authorEmail from input (sent by frontend)
            format(user_error, '[IARTI] Input received: ~w~n', [Input]),
            
            (   get_dict(author, Input, AuthorRaw), AuthorRaw \= null, AuthorRaw \= '', AuthorRaw \= ""
            ->  Author = AuthorRaw
            ;   Author = "IARTI System"
            ),
            
            (   get_dict(authorId, Input, AuthorIdRaw), AuthorIdRaw \= null, AuthorIdRaw \= '', AuthorIdRaw \= ""
            ->  AuthorId = AuthorIdRaw
            ;   AuthorId = "iarti-scheduler"
            ),
            
            (   get_dict(authorEmail, Input, AuthorEmailRaw), AuthorEmailRaw \= null, AuthorEmailRaw \= '', AuthorEmailRaw \= ""
            ->  AuthorEmail = AuthorEmailRaw
            ;   AuthorEmail = "iarti@system"
            ),
            
            % Get algorithm from input (new parameter)
            (   get_dict(algorithm, Input, AlgorithmRaw), AlgorithmRaw \= null, AlgorithmRaw \= '', AlgorithmRaw \= ""
            ->  Algorithm = AlgorithmRaw
            ;   Algorithm = "operation-plan-generator-v2"
            ),
            
            format(user_error, '[IARTI] Author: ~w, AuthorId: ~w, AuthorEmail: ~w, Algorithm: ~w~n', [Author, AuthorId, AuthorEmail, Algorithm]),

            % Route to appropriate algorithm based on selection
            (   Algorithm = "optimal"
            ->  generate_optimal_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result)
            ;   Algorithm = "heuristic-dspt"
            ->  generate_dspt_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result)
            ;   Algorithm = "genetic"
            ->  generate_genetic_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result)
            ;   Algorithm = "automatic"
            ->  % Automatic: use DSPT as default smart choice
                generate_dspt_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result)
            ;   % Default: operation-plan-generator-v2
                generate_operation_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result)
            ),
            
            reply_json_dict(Result)
        ),
        Error,
        (
            format(user_error, '~N[IARTI] ERROR: ~w~n', [Error]),
            (   Error = error(missing_parameter(Param), Msg),
                reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Legacy & Other Endpoints
% ============================================

serve_swagger_ui(Request) :-
    memberchk(path(Path), Request),
    (   Path = '/swagger/',
        serve_swagger_html(Request)
    ;   Path \= '/swagger/',
        atom_concat('/swagger/', RelPath, Path),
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

serve_openapi_spec(_Request) :-
    reply_json_dict(_{
        openapi: "3.0.0",
        info: _{
            title: "IARTI Planning and Scheduling API",
            description: "Stateless scheduling API that consumes other backend data and computes plans dynamically.",
            version: "1.0.0"
        },
        paths: _{
            '/api/iarti/schedule-optimal': _{
                post: _{
                    summary: "Generate Daily Optimal Schedule (US 3.4.2)",
                    description: "Computes an optimal schedule for all vessels arriving on a given day using a heuristic algorithm with resource constraints.",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        date: _{type: "string", example: "2025-11-15"}
                                    },
                                    required: [date]
                                }
                            }
                        }
                    },
                    responses: _{
                        '200': _{ description: "Schedule computed successfully" },
                        '400': _{ description: "Bad Request (e.g., missing date)" },
                        '409': _{ description: "Conflict (e.g., schedule is infeasible)"},
                        '500': _{ description: "Internal server error" }
                    }
                }
            },
            '/api/iarti/schedule-multi-crane': _{
                post: _{
                    summary: "Generate Multi-Crane Schedule (LAPR5)",
                    description: "Computes a schedule using the Multi-Crane DSPT heuristic, fetching real-time data from the backend.",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        date: _{type: "string", example: "2024-12-01"}
                                    },
                                    required: [date]
                                }
                            }
                        }
                    },
                    responses: _{
                        '200': _{ description: "Schedule computed successfully" },
                        '400': _{ description: "Bad Request" },
                        '500': _{ description: "Internal server error" }
                    }
                }
            },
            '/api/iarti/schedule/daily/alternative': _{
                post: _{
                    summary: "Generate Daily Schedule with Alternative Algorithm (US 3.4.4)",
                    description: "Computes a good (but not necessarily optimal) schedule using a heuristic algorithm (Greedy EDD + Local Search). Fetches vessel data, docks, cranes, and staff from the database automatically. Prioritizes computational efficiency over optimality.",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        date: _{type: "string", example: "2025-10-25", description: "Target date (YYYY-MM-DD)"}
                                    },
                                    required: [date]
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
                                            status: _{type: "string", example: "ok"},
                                            message: _{type: "string"},
                                            algorithm: _{type: "string", example: "alternative"},
                                            metrics: _{
                                                type: "object",
                                                properties: _{
                                                    totalDelayHours: _{type: "number"},
                                                    vesselCount: _{type: "integer"},
                                                    computationTimeMs: _{type: "number", description: "Computation time in milliseconds"}
                                                }
                                            },
                                            schedule: _{type: "array"}
                                        }
                                    }
                                }
                            }
                        },
                        '400': _{ description: "Bad Request (e.g., missing date)" },
                        '500': _{ description: "Internal server error" }
                    }
                }
            },
            '/api/iarti/schedule-rc-dspt': _{
                post: _{
                    summary: "Generate Resource-Constrained DSPT Schedule",
                    description: "Computes a schedule using the Resource-Constrained Dynamic SPT heuristic. This algorithm considers crane and staff availability windows when scheduling vessel operations.",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        date: _{type: "string", example: "2024-12-01", description: "Target date (YYYY-MM-DD)"}
                                    },
                                    required: [date]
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
                                            status: _{type: "string", example: "ok"},
                                            algorithm: _{type: "string", example: "rc-dspt"},
                                            schedule: _{type: "array", description: "List of scheduled operations with assigned resources"},
                                            totalDelay: _{type: "number", description: "Total delay in minutes"},
                                            computationTime: _{type: "number", description: "Computation time in seconds"}
                                        }
                                    }
                                }
                            }
                        },
                        '400': _{ description: "Bad Request (e.g., missing date)" },
                        '500': _{ description: "Internal server error" }
                    }
                }
            },
            '/api/iarti/schedule-rc-genetic': _{
                post: _{
                    summary: "Generate Resource-Constrained Genetic Schedule",
                    description: "Computes a schedule using the Resource-Constrained Genetic algorithm. This metaheuristic considers crane and staff availability windows in its fitness function to optimize vessel scheduling.",
                    requestBody: _{
                        required: true,
                        content: _{
                            'application/json': _{
                                schema: _{
                                    type: "object",
                                    properties: _{
                                        date: _{type: "string", example: "2024-12-01", description: "Target date (YYYY-MM-DD)"}
                                    },
                                    required: [date]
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
                                            status: _{type: "string", example: "ok"},
                                            algorithm: _{type: "string", example: "rc-genetic"},
                                            schedule: _{type: "array", description: "List of scheduled operations with assigned resources"},
                                            totalDelay: _{type: "number", description: "Total delay in minutes"},
                                            computationTime: _{type: "number", description: "Computation time in seconds"}
                                        }
                                    }
                                }
                            }
                        },
                        '400': _{ description: "Bad Request (e.g., missing date)" },
                        '500': _{ description: "Internal server error" }
                    }
                }
            },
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
                                            message: _{type: "string"}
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
                            description: "Schedule computed successfully"
                        },
                        '500': _{
                            description: "Internal server error"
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
            }
        }
    }).

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    member(method(get), Request), !,
    reply_json_dict(_{
        status: "ok",
        message: "IARTI Planning and Scheduling Module is running"
    }).

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    catch(
        (
            http_read_json_dict(Request, Input),
            reply_json_dict(_{status:"ok", received: Input})
        ),
        Error,
        (
            message_to_string(Error, Msg),
            reply_json_dict(_{status:"error", message:Msg}, [status(500)])
        )
    ).

server(Port) :-
    http_server(http_dispatch, [port(Port)]),
    format('~n>> IARTI server started at http://localhost:~w/~n', [Port]),
    format('>> Swagger UI available at http://localhost:~w/swagger~n', [Port]),
    thread_get_message(quit).
