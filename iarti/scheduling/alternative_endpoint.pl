:- module(alternative_endpoint, [
    setup_alternative_endpoint/0
]).

:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_cors)).
:- use_module(data/data_aggregation).
:- use_module(data/data_transformation).
:- use_module(scheduling/heuristic_scheduler).

% Declare vessel/6 as dynamic (shared with server.pl)
:- dynamic vessel/6.

% ============================================
% Setup HTTP Handler for Alternative Algorithm
% ============================================

setup_alternative_endpoint :-
    http_handler('/api/iarti/schedule/daily/alternative', handle_daily_schedule_alternative, []).

% ============================================
% Daily Schedule Endpoint - Alternative Algorithm (US 3.4.4)
% ============================================

handle_daily_schedule_alternative(Request) :-
    % 1. Enable CORS
    cors_enable(Request, [methods([post,options])]),
    member(method(options), Request), !,
    format('~n').

handle_daily_schedule_alternative(Request) :-
    cors_enable(Request, [methods([post,options])]),
    member(method(post), Request), !,
    % 2. Use catch/3 for robust error handling
    catch(
        (
            % 3. Read Input
            http_read_json_dict(Request, Input),

            % Validate required fields
            (   get_dict(date, Input, Date), Date \= ''
            ->  true
            ;   throw(error(missing_parameter(date), 'Input JSON must include "date"'))
            ),

            % --- Orchestration ---
            % 4. Fetch Live Data from Database
            fetch_approved_notifications(Date, NotificationsJSON),
            fetch_first_available_dock(Dock),

            % Fetch crane from PhysicalResource API
            fetch_first_available_resource(crane, _, CraneID),

            % Fetch staff from StaffMember API
            fetch_first_available_staff(_, StaffID),

            % 5. Transform and Assert Facts from database
            assert_vessels_from_json(NotificationsJSON),

            % 6. Get Dock ID
            get_dict(id, Dock, DockID),

            % 7. Run the Heuristic Scheduler (with timing)
            get_time(StartTime),
            run_heuristic_schedule(BestTriplets, MinDelay),
            get_time(EndTime),
            ComputationTimeMs is (EndTime - StartTime) * 1000,

            % 8. Format and Reply (BEFORE cleanup, so we can still access vessel facts)
            format_results_alternative(
                BestTriplets, MinDelay, DockID, CraneID, StaffID,
                ComputationTimeMs,
                OutputJSON
            ),

            % 9. Cleanup! (Ensures statelessness)
            retractall(user:vessel(_,_,_,_,_,_)),

            reply_json_dict(OutputJSON)
        ),
        Error,
        (
            % 9. Error Handling
            retractall(user:vessel(_,_,_,_,_,_)), % Ensure cleanup even on error
            format(user_error, '~N[IARTI Alternative] ERROR: ~w~n', [Error]),
            (   Error = error(no_vessels_found, Msg)
            ->  reply_json_dict(_{status:"ok", message:Msg, schedule:[]}, [status(200)])
            ;   Error = error(missing_parameter(Param), Msg)
            ->  reply_json_dict(_{status:"error", message:Msg, parameter:Param}, [status(400)])
            ;   message_to_string(Error, Msg),
                reply_json_dict(_{status:"error", message:Msg}, [status(500)])
            )
        )
    ).

% ============================================
% Result Formatting Helper
% ============================================

%% format_results_alternative(+Triplets, +Delay, +Dock, +CraneID, +StaffID, +ComputationTimeMs, -Dict)
%
% Formats the scheduler's triplet list into the final JSON response
% object for the alternative algorithm (US 3.4.4).
%
format_results_alternative(Triplets, Delay, DockID, CraneID, StaffID, ComputationTimeMs, Dict) :-
    % Convert list of (V,Start,End) into a list of dicts
    maplist(format_triplet_alt(DockID, CraneID, StaffID), Triplets, ScheduleJSON),

    length(Triplets, VesselCount),

    Dict = _{
        status: "ok",
        message: "Schedule computed successfully using alternative algorithm",
        algorithm: "alternative",
        metrics: _{
            totalDelayHours: Delay,
            vesselCount: VesselCount,
            computationTimeMs: ComputationTimeMs
        },
        schedule: ScheduleJSON
    }.

%% format_triplet_alt(+Dock, +Crane, +Staff, +Triplet, -Dict)
%
% Helper for maplist/4 to format one triplet.
% Looks up the vessel IMO from the asserted vessel/6 facts.
%
format_triplet_alt(DockID, CraneID, StaffID, (NotificationID, TIn, TEnd), Dict) :-
    % Look up the vessel IMO from the asserted facts
    (   user:vessel(NotificationID, VesselIMO, _, _, _, _)
    ->  true
    ;   VesselIMO = 'IMO-UNKNOWN'
    ),

    Dict = _{
        notificationId: NotificationID,
        vesselIMO: VesselIMO,
        startTime: TIn,
        endTime: TEnd,
        assignedDock: DockID,
        assignedCrane: CraneID,
        assignedStaff: StaffID
    }.
