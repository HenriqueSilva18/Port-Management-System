% ============================================
% IARTI Planning and Scheduling Module
% ============================================
% This module provides planning and scheduling algorithms through a REST-based API.
% It consumes data from other back-end services and computes operational plans
% dynamically without persisting any data (stateless operation).
%
% Key characteristics:
% - Stateless: Does not persist any operational data
% - REST-based API: Exposes functionality via HTTP endpoints
% - Consumes data from other back-end services via their APIs
% - Computes scheduling results on-demand
% - Returns JSON-formatted responses
% - OpenAPI/Swagger documentation available at /api/iarti/docs
% ============================================

:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_client)).
:- use_module(library(http/json)).

% Configuration: Backend API base URL
% This module consumes data from the main backend API
backend_api_base('http://localhost:5005/api').

% ============================================
% HTTP Handlers
% ============================================

:- http_handler('/api/iarti/schedule', handle_schedule, []).
:- http_handler('/api/iarti/health', handle_health, []).
:- http_handler('/api/iarti/docs', handle_docs, []).

% ============================================
% Health Check Endpoint
% ============================================

handle_health(_Request) :-
    reply_json_dict(_{
        status: "ok",
        service: "IARTI Planning and Scheduling Module",
        version: "1.0.0",
        stateless: true
    }).

% ============================================
% Documentation Endpoint (OpenAPI/Swagger info)
% ============================================

handle_docs(_Request) :-
    reply_json_dict(_{
        openapi: "3.0.0",
        info: _{
            title: "IARTI Planning and Scheduling API",
            description: "REST-based API for planning and scheduling algorithms. This module consumes data from other back-end services and computes operational plans dynamically without persisting data. The module is stateless and does not store any operational data.",
            version: "1.0.0",
            contact: _{
                name: "IARTI Module",
                email: "iarti@example.com"
            }
        },
        servers: [
            _{url: "http://localhost:5050", description: "IARTI Server (Development)"}
        ],
        tags: [
            _{name: "scheduling", description: "Planning and scheduling operations"},
            _{name: "health", description: "Health check and service status"}
        ],
        paths: _{
            "/api/iarti/schedule": _{
                post: _{
                    tags: ["scheduling"],
                    summary: "Compute operational schedule",
                    description: "Computes an operational plan based on available resources, staff, docks, and vessel notifications. The algorithm selects appropriate docks, resources, and staff based on the notification requirements and returns a scheduling proposal without persisting any data.",
                    operationId: "computeSchedule",
                    requestBody: _{
                        required: true,
                        description: "Schedule computation request",
                        content: _{
                            "application/json": _{
                                schema: _{
                                    type: "object",
                                    required: ["notificationId"],
                                    properties: _{
                                        notificationId: _{type: "string", description: "ID of the visit notification to schedule", example: "NOT-001"},
                                        preferredDock: _{type: "string", description: "Preferred dock ID (optional). If provided and available, this dock will be selected.", example: "DOCK-001"},
                                        startTime: _{type: "string", format: "date-time", description: "Preferred start time (optional). If not provided, the expected arrival time from the notification will be used.", example: "2025-01-15T10:00:00Z"}
                                    }
                                },
                                examples: _{
                                    basic: _{
                                        summary: "Basic request",
                                        value: _{notificationId: "NOT-001"}
                                    },
                                    withPreferences: _{
                                        summary: "Request with preferences",
                                        value: _{notificationId: "NOT-001", preferredDock: "DOCK-001", startTime: "2025-01-15T10:00:00Z"}
                                    }
                                }
                            }
                        }
                    },
                    responses: _{
                        "200": _{
                            description: "Schedule computed successfully",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "ok"},
                                            schedule: _{
                                                type: "object",
                                                properties: _{
                                                    notificationId: _{type: "string", description: "ID of the scheduled notification"},
                                                    assignedDock: _{type: "string", description: "ID of the assigned dock"},
                                                    assignedResources: _{type: "array", items: _{type: "string"}, description: "List of assigned resource codes"},
                                                    assignedStaff: _{type: "array", items: _{type: "string"}, description: "List of assigned staff member numbers"},
                                                    startTime: _{type: "string", format: "date-time", description: "Computed start time"},
                                                    endTime: _{type: "string", format: "date-time", description: "Computed end time"},
                                                    estimatedDuration: _{type: "integer", description: "Estimated duration in minutes"}
                                                }
                                            },
                                            message: _{type: "string", example: "Schedule computed successfully"}
                                        }
                                    }
                                }
                            }
                        },
                        "400": _{
                            description: "Invalid input - missing required fields or invalid format",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "error"},
                                            message: _{type: "string", example: "notificationId is required"}
                                        }
                                    }
                                }
                            }
                        },
                        "404": _{
                            description: "Notification or required resources not found",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "error"},
                                            message: _{type: "string", example: "HTTP error 404: Notification not found"}
                                        }
                                    }
                                }
                            }
                        },
                        "500": _{
                            description: "Internal server error - failed to fetch data from backend services or computation error",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "error"},
                                            message: _{type: "string", example: "Internal server error: ..."}
                                        }
                                    }
                                }
                            }
                        }
                    }
                },
                get: _{
                    tags: ["scheduling"],
                    summary: "Get service status",
                    description: "Returns information about the scheduling service and available endpoints",
                    operationId: "getServiceStatus",
                    responses: _{
                        "200": _{
                            description: "Service is running",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string"},
                                            message: _{type: "string"},
                                            endpoints: _{type: "array", items: _{type: "string"}}
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            "/api/iarti/health": _{
                get: _{
                    tags: ["health"],
                    summary: "Health check",
                    description: "Returns the health status of the IARTI planning and scheduling module",
                    operationId: "healthCheck",
                    responses: _{
                        "200": _{
                            description: "Service health status",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object",
                                        properties: _{
                                            status: _{type: "string", example: "ok"},
                                            service: _{type: "string"},
                                            version: _{type: "string"},
                                            stateless: _{type: "boolean", description: "Indicates that the service is stateless and does not persist data"}
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            "/api/iarti/docs": _{
                get: _{
                    tags: ["health"],
                    summary: "API documentation",
                    description: "Returns the OpenAPI/Swagger specification for this API",
                    operationId: "getApiDocs",
                    responses: _{
                        "200": _{
                            description: "OpenAPI specification",
                            content: _{
                                "application/json": _{
                                    schema: _{
                                        type: "object"
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }).

% ============================================
% Schedule Computation Endpoint
% ============================================

handle_schedule(Request) :-
    member(method(get), Request), !,
    reply_json_dict(_{
        status: "ok",
        message: "IARTI Planning and Scheduling Module is running",
        endpoints: [
            "POST /api/iarti/schedule - Compute operational schedule",
            "GET /api/iarti/health - Health check",
            "GET /api/iarti/docs - API documentation"
        ]
    }).

handle_schedule(Request) :-
    member(method(post), Request), !,
    catch(
        (
            http_read_json_dict(Request, Input),
            (   \+ is_dict(Input)
            ->  throw(error(validation_error("Invalid JSON input"), _))
            ;   true
            ),
            compute_schedule(Input, Output),
            reply_json_dict(Output)
        ),
        Error,
        (
            format_error(Error, ErrorMessage, StatusCode),
            reply_json_dict(_{
                status: "error",
                message: ErrorMessage
            }, [status(StatusCode)])
        )
    ).

% ============================================
% Schedule Computation Logic
% ============================================

compute_schedule(Input, Output) :-
    % Validate input
    (   \+ get_dict(notificationId, Input, _)
    ->  throw(error(validation_error("notificationId is required"), _))
    ;   true
    ),
    
    % Extract input parameters
    get_dict(notificationId, Input, NotificationId),
    get_dict(preferredDock, Input, PreferredDock) -> true ; PreferredDock = null,
    get_dict(startTime, Input, StartTime) -> true ; StartTime = null,
    
    % Fetch notification from backend
    (   fetch_notification(NotificationId, Notification)
    ->  true
    ;   throw(error(http_error(404, "Notification not found"), _))
    ),
    
    % Fetch available resources
    (   fetch_resources(Resources)
    ->  true
    ;   throw(error(http_error(500, "Failed to fetch resources"), _))
    ),
    
    % Fetch available staff
    (   fetch_staff(Staff)
    ->  true
    ;   throw(error(http_error(500, "Failed to fetch staff"), _))
    ),
    
    % Fetch available docks
    (   fetch_docks(Docks)
    ->  true
    ;   throw(error(http_error(500, "Failed to fetch docks"), _))
    ),
    
    % Compute optimal schedule
    select_dock(Notification, Docks, PreferredDock, SelectedDock),
    select_resources(Notification, Resources, SelectedResources),
    select_staff(Notification, Staff, SelectedResources, SelectedStaff),
    compute_timeline(Notification, SelectedResources, StartTime, ComputedStartTime, ComputedEndTime, Duration),
    
    % Build output
    Output = _{
        status: "ok",
        schedule: _{
            notificationId: NotificationId,
            assignedDock: SelectedDock,
            assignedResources: SelectedResources,
            assignedStaff: SelectedStaff,
            startTime: ComputedStartTime,
            endTime: ComputedEndTime,
            estimatedDuration: Duration
        },
        message: "Schedule computed successfully"
    }.

% ============================================
% Data Fetching from Backend APIs
% ============================================

% Fetch a notification by ID from the backend API
% This function is stateless - it does not persist any data
fetch_notification(NotificationId, Notification) :-
    backend_api_base(BaseUrl),
    atomic_list_concat([BaseUrl, '/Notification/', NotificationId], Url),
    catch(
        (
            http_open(Url, In, [request_header('Accept'='application/json')]),
            json_read_dict(In, Notification),
            close(In)
        ),
        Error,
        (
            catch(close(In), _, true),
            throw(error(http_error(404, "Notification not found"), Error))
        )
    ),
    !.

% Fetch all physical resources from the backend API
% This function is stateless - it does not persist any data
fetch_resources(Resources) :-
    backend_api_base(BaseUrl),
    atomic_list_concat([BaseUrl, '/PhysicalResource'], Url),
    catch(
        (
            http_open(Url, In, [request_header('Accept'='application/json')]),
            json_read_dict(In, Resources),
            close(In)
        ),
        Error,
        (
            catch(close(In), _, true),
            throw(error(http_error(500, "Failed to fetch resources"), Error))
        )
    ),
    !.

% Fetch all staff members from the backend API
% This function is stateless - it does not persist any data
fetch_staff(Staff) :-
    backend_api_base(BaseUrl),
    atomic_list_concat([BaseUrl, '/StaffMember'], Url),
    catch(
        (
            http_open(Url, In, [request_header('Accept'='application/json')]),
            json_read_dict(In, Staff),
            close(In)
        ),
        Error,
        (
            catch(close(In), _, true),
            throw(error(http_error(500, "Failed to fetch staff"), Error))
        )
    ),
    !.

% Fetch all docks from the backend API
% This function is stateless - it does not persist any data
fetch_docks(Docks) :-
    backend_api_base(BaseUrl),
    atomic_list_concat([BaseUrl, '/Dock'], Url),
    catch(
        (
            http_open(Url, In, [request_header('Accept'='application/json')]),
            json_read_dict(In, Docks),
            close(In)
        ),
        Error,
        (
            catch(close(In), _, true),
            throw(error(http_error(500, "Failed to fetch docks"), Error))
        )
    ),
    !.

% ============================================
% Planning Algorithms
% ============================================

% Select appropriate dock based on vessel type and availability
select_dock(Notification, Docks, PreferredDock, SelectedDock) :-
    % If preferred dock is specified and available, use it
    (   PreferredDock \= null,
        member(Dock, Docks),
        get_dict(id, Dock, PreferredDock)
    ->  SelectedDock = PreferredDock
    ;   % Otherwise, select first available dock
        % In a real implementation, this would consider vessel type, dock capacity, etc.
        member(Dock, Docks),
        get_dict(id, Dock, SelectedDock),
        SelectedDock \= null
    ),
    !.

% Select resources based on cargo type and volume
select_resources(Notification, Resources, SelectedResources) :-
    get_dict(cargoType, Notification, CargoType),
    get_dict(cargoVolume, Notification, CargoVolume),
    % Filter active resources
    (   is_list(Resources)
    ->  include(is_active_resource, Resources, ActiveResources)
    ;   % If Resources is a single dict, wrap it in a list
        ActiveResources = [Resources]
    ),
    % Select resources based on cargo type
    select_resources_by_cargo(CargoType, CargoVolume, ActiveResources, SelectedResources).

is_active_resource(Resource) :-
    get_dict(status, Resource, Status),
    (   Status = "ACTIVE"
    ;   Status = "Active"
    ).

select_resources_by_cargo(CargoType, CargoVolume, Resources, Selected) :-
    % Simple heuristic: select resources based on type
    (   (CargoType = "CONTAINER" ; CargoType = "Container")
    ->  include(is_crane, Resources, Filtered),
        select_top_resources(Filtered, CargoVolume, Selected)
    ;   include(is_truck, Resources, Filtered),
        select_top_resources(Filtered, CargoVolume, Selected)
    ).

is_crane(Resource) :-
    get_dict(type, Resource, Type),
    (   Type = "CRANE"
    ;   Type = "Crane"
    ).

is_truck(Resource) :-
    get_dict(type, Resource, Type),
    (   Type = "TRUCK"
    ;   Type = "Truck"
    ).

select_top_resources(Resources, Volume, Selected) :-
    % Simple selection: take first N resources based on volume
    length(Resources, Count),
    (   Count = 0
    ->  Selected = []
    ;   Needed is min(Count, max(1, (Volume // 100) + 1)),
        length(SelectedList, Needed),
        append(SelectedList, _, Resources),
        % Extract resource codes
        maplist(get_resource_code, SelectedList, Selected)
    ).

get_resource_code(Resource, Code) :-
    get_dict(code, Resource, Code).

% Select staff based on resource requirements
select_staff(Notification, Staff, Resources, SelectedStaff) :-
    % Get required qualifications from resources
    get_required_qualifications(Resources, RequiredQuals),
    % Filter staff with required qualifications
    (   is_list(Staff)
    ->  include(has_qualifications(RequiredQuals), Staff, QualifiedStaff)
    ;   QualifiedStaff = [Staff]
    ),
    % Select available staff
    include(is_available_staff, QualifiedStaff, AvailableStaff),
    % Select enough staff
    (   is_list(Resources)
    ->  length(Resources, ResourceCount)
    ;   ResourceCount = 1
    ),
    length(AvailableStaff, AvailableCount),
    NeededStaff is min(AvailableCount, ResourceCount),
    (   NeededStaff > 0
    ->  length(SelectedStaffList, NeededStaff),
        append(SelectedStaffList, _, AvailableStaff),
        % Extract staff codes
        maplist(get_staff_code, SelectedStaffList, SelectedStaff)
    ;   SelectedStaff = []
    ).

get_required_qualifications(Resources, Quals) :-
    (   is_list(Resources)
    ->  findall(Qual,
            (member(Resource, Resources),
             get_dict(requiredQualifications, Resource, QualList),
             (   is_list(QualList)
             ->  member(Qual, QualList)
             ;   Qual = QualList
             ),
             % Extract code if Qual is a dict
             (   is_dict(Qual)
             ->  get_dict(code, Qual, QualCode),
                 Qual = QualCode
             ;   true
             )),
            Quals)
    ;   get_dict(requiredQualifications, Resources, QualList),
        (   is_list(QualList)
        ->  Quals = QualList
        ;   Quals = [QualList]
        )
    ).

has_qualifications(RequiredQuals, Staff) :-
    (   RequiredQuals = []
    ->  true  % No requirements, any staff qualifies
    ;   get_dict(qualifications, Staff, StaffQuals),
        (   is_list(StaffQuals)
        ->  maplist(get_qualification_code, StaffQuals, StaffQualCodes)
        ;   get_qualification_code(StaffQuals, QualCode),
            StaffQualCodes = [QualCode]
        ),
        forall(member(ReqQual, RequiredQuals),
               member(ReqQual, StaffQualCodes))
    ).

get_qualification_code(Qual, Code) :-
    (   is_dict(Qual)
    ->  get_dict(code, Qual, Code)
    ;   Code = Qual
    ).

is_available_staff(Staff) :-
    get_dict(currentStatus, Staff, Status),
    (   Status = "AVAILABLE"
    ;   Status = "Available"
    ).

get_staff_code(Staff, Code) :-
    get_dict(mecanographicNumber, Staff, Code).

% Compute timeline based on resources and cargo
compute_timeline(Notification, Resources, PreferredStartTime, ComputedStartTime, ComputedEndTime, Duration) :-
    get_dict(expectedArrival, Notification, ExpectedArrival),
    % Use preferred start time if provided, otherwise use expected arrival
    (   PreferredStartTime \= null
    ->  ComputedStartTime = PreferredStartTime
    ;   ComputedStartTime = ExpectedArrival
    ),
    % Simple calculation: estimate based on resource capacity
    compute_total_capacity(Resources, TotalCapacity),
    get_dict(cargoVolume, Notification, CargoVolume),
    (   TotalCapacity > 0
    ->  DurationMinutes is (CargoVolume // TotalCapacity) * 60
    ;   DurationMinutes = 60  % Default if no capacity info
    ),
    Duration is max(DurationMinutes, 60), % Minimum 1 hour
    % Calculate end time (simplified - in real implementation would use proper date arithmetic)
    % For now, we'll just add the duration as a string representation
    ComputedEndTime = ComputedStartTime.

compute_total_capacity(Resources, TotalCapacity) :-
    (   is_list(Resources)
    ->  findall(Capacity,
            (member(Resource, Resources),
             get_resource_capacity(Resource, Capacity)),
            Capacities),
        (   Capacities = []
        ->  TotalCapacity = 10  % Default capacity
        ;   sum_list(Capacities, TotalCapacity)
        )
    ;   get_resource_capacity(Resources, TotalCapacity)
    ).

get_resource_capacity(Resource, Capacity) :-
    (   get_dict(containersPerHour, Resource, CPH),
        CPH \= null
    ->  Capacity = CPH
    ;   get_dict(containersPerTrip, Resource, CPT),
        CPT \= null
    ->  Capacity = CPT
    ;   Capacity = 10 % Default capacity
    ).

% ============================================
% Error Handling
% ============================================

format_error(error(http_error(Status, Message), _), ErrorMessage, StatusCode) :-
    StatusCode = Status,
    format(atom(ErrorMessage), "HTTP error ~w: ~w", [Status, Message]).
format_error(error(validation_error(Message), _), ErrorMessage, StatusCode) :-
    StatusCode = 400,
    ErrorMessage = Message.
format_error(Error, ErrorMessage, StatusCode) :-
    StatusCode = 500,
    format(atom(ErrorMessage), "Internal server error: ~w", [Error]).

% ============================================
% Server Initialization
% ============================================

server(Port) :-
    http_server(http_dispatch, [port(Port)]),
    format(user_error, "IARTI Planning and Scheduling Module started on port ~w~n", [Port]).

:- initialization(server(5050)).
