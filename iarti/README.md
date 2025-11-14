# Implementation Plan: US 3.4.2 - Daily Schedule Generation

This document outlines the plan to implement User Story 3.4.2, integrating the provided Prolog scheduling logic into the existing `server.pl` back-end module.

## 1. User Story

**3.4.2:** "As a Logistics Operator, I want to generate a daily schedule for the loading and unloading operations of vessels arriving at the port on a given day, so that delays relative to desired departure times are minimized." [cite: 763]

## 2. What to Do with the Support Files (`scheduling_vessels_*.pl`)

This is the most important step. Your support files, specifically **`scheduling_vessels_2.pl`**, contain the **core algorithm** to solve this user story. It finds the *optimal* sequence by checking every permutation [cite: 677-689].

You will **not** use these files directly. Instead, you will:

1.  **Create a new file** in your IARTI module, as planned in your `project_structure.md`: `scheduling/optimal_scheduler.pl`.
2.  **Copy the logic** from `scheduling_vessels_2.pl` into this new file.
3.  **Refactor the logic** to be a stateless "engine" that can be called by `server.pl`.

The predicates you will copy and adapt are:

* `sequence_temporization/2` [cite: 1028-1035]
* `sum_delays/2` [cite: 1045-1049]
* `compare_shortest_delay/2` [cite: 1067-1069]
* The main `obtain_seq_shortest_delay1/0` loop (which uses `permutation/2`, `fail/0`, etc.) [cite: 1059-1066]

You will **remove** the hard-coded `vessel/5` facts from that file. These will now be fetched from your *other* back-end modules and dynamically added (asserted) by `server.pl` at runtime.

## 3. High-Level Implementation Strategy

Your `server.pl` already has a *mock* `compute_schedule/2` predicate. The plan is to replace this mock with a real implementation that follows the flow from your `architecture_overview.md`:

1.  **SPA Request:** The SPA sends `POST /api/iarti/schedule` (or a new `/api/iarti/schedule/daily`) with `{"date": "YYYY-MM-DD"}`.
2.  **Orchestration (`server.pl`):** The `handle_schedule` predicate receives this request.
3.  **Data Aggregation:** It calls a new module (`data_aggregation.pl`) to fetch live data (VesselVisitNotifications) from the existing back-end APIs.
4.  **Data Transformation:** It calls another module (`data_transformation.pl`) to convert this JSON data into the `vessel(V, TIn, TDep, TUnload, TLoad)` facts that your algorithm understands.
5.  **Dynamic Assertion:** `server.pl` will `asserta` (temporarily add) these `vessel/5` facts into Prolog's memory.
6.  **Run Scheduler:** It then calls the refactored logic in `optimal_scheduler.pl` to find the best sequence.
7.  **Cleanup:** It will `retractall` the temporary `vessel/5` facts to remain stateless [cite: 331, 759].
8.  **Format & Respond:** It formats the resulting schedule (the list of triplets) into the JSON format defined by your OpenAPI spec and sends it back to the SPA.

## 4. Detailed Implementation Steps

### Step 1: Create the Data Layer Modules

You need to create the files as planned in `project_structure.md`.

**File: `data/data_aggregation.pl`**

* **Purpose:** Fetch data from other project APIs.
* **Action:** Create predicates using `http_open/3` and `json_read_dict/2` (like the `fetch_resources/1` example already in `server.pl`).
* **Example Predicate:**
    ```prolog
    :- module(data_aggregation, [fetch_approved_notifications/2]).
    :- use_module(library(http/http_client)).
    :- use_module(library(http/json)).
    :- use_module(library(http/http_open)).
    
    % Get base URL from server.pl or define here
    backend_api_base('[https://vs-gate.dei.isep.ipp.pt:10926/api](https://vs-gate.dei.isep.ipp.pt:10926/api)'). 
    
    fetch_approved_notifications(Date, NotificationsJSON) :-
        backend_api_base(Base),
        format(atom(Path), '/VesselVisitNotification?date=~w&status=approved', [Date]),
        atom_concat(Base, Path, Url),
        format('[IARTI] Fetching notifications from ~w~n', [Url]),
        catch(
            (
                http_open(Url, Stream, [
                    cert_verify_hook(cert_accept_any), % From your example
                    request_header('Accept'='application/json')
                ]),
                json_read_dict(Stream, NotificationsJSON),
                close(Stream),
                format('[IARTI] ✅ Retrieved notifications successfully.~n', [])
            ),
            Error,
            (
                message_to_string(Error, Msg),
                format('[IARTI] ❌ Failed to fetch notifications: ~w~n', [Msg]),
                NotificationsJSON = []
            )
        ).
    ```

**File: `data/data_transformation.pl`**

* **Purpose:** Convert JSON to Prolog facts and assert them.
* **Action:** Create predicates to parse the JSON and `asserta` the `vessel/5` facts. This is where you convert datetimes to the integer "hour-of-the-week" format.
* **Example Predicate:**
    ```prolog
    :- module(data_transformation, [assert_vessels_from_json/1]).
    :- use_module(library(http/json)).
    
    % The 'vessel/5' fact MUST be declared dynamic in the main 'server.pl'
    % :- dynamic vessel/5. 
    
    assert_vessels_from_json(NotificationsJSON) :-
        is_list(NotificationsJSON),
        member(Notification, NotificationsJSON), % Iterate each notification
        
        % 1. Extract data from JSON
        VesselName = Notification.get('vesselName'), % Adjust key as needed
        ArrivalTimeString = Notification.get('estimatedArrival'), % Adjust key
        DepartureTimeString = Notification.get('estimatedDeparture'), % Adjust key
        
        % TODO: Get Unload/Load times
        % This might be on the notification, or you may need
        % to fetch the vessel details: /api/Vessel/{id}
        TUnload = Notification.get('unloadTime', 10), % DUMMY
        TLoad = Notification.get('loadTime', 16),     % DUMMY
                
        % 2. Convert times
        convert_datetime_to_hour(ArrivalTimeString, TIn),
        convert_datetime_to_hour(DepartureTimeString, TDep),
        
        % 3. Assert the fact
        format('[IARTI] Asserting vessel: ~w~n', [vessel(VesselName, TIn, TDep, TUnload, TLoad)]),
        asserta(vessel(VesselName, TIn, TDep, TUnload, TLoad)),
        
        fail. % Force backtracking to process all notifications in the list
    assert_vessels_from_json(_). % Base case to succeed after 'fail' loop
    
    % Helper predicate to be implemented
    convert_datetime_to_hour(String, Hour) :-
        % TODO: Implement logic to parse ISO 8601 string
        % and convert it to an integer hour of the week (e.g., 0-167)
        % For now, dummy implementation:
        ( parse_time(String, 'iso_8601', Stamp) ->
            format_time(atom(DayOfWeek), '%w', Stamp), % 0-6 (Sun-Sat)
            format_time(atom(HourOfDay), '%H', Stamp),
            atom_number(DayOfWeek, D),
            atom_number(HourOfDay, H),
            Hour is D * 24 + H
        ;   Hour = 0 % Fallback
        ).
    ```

### Step 2: Create the Scheduler Module

**File: `scheduling/optimal_scheduler.pl`**

* **Purpose:** Contain the adapted algorithm from `scheduling_vessels_2.pl`.
* **Action:** Create a main predicate that runs the existing `permutation`/`fail` loop *assuming* the `vessel/5` facts are already asserted.
* **Example Predicate:**
    ```prolog
    :- module(optimal_scheduler, [run_optimal_schedule/2]).

    % --- Copied from scheduling_vessels_2.pl ---
    :- dynamic shortest_delay/2.

    sequence_temporization(LV,SeqTriplets):-
            sequence_temporization1(0,LV,SeqTriplets).

    sequence_temporization1(EndPrevSeq,[V|LV],[(V,TInUnload,TEndLoad)|SeqTriplets]):-
                vessel(V,TIn,_,TUnload,TLoad),
                ( (TIn> EndPrevSeq,!, TInUnload is TIn); TInUnload is EndPrevSeq+1),
            TEndLoad is TInUnload + TUnload+TLoad -1,
            sequence_temporization1(TEndLoad,LV,SeqTriplets).
    sequence_temporization1(_,[],[]).

    sum_delays([],0).
    sum_delays([(V,_,TEndLoad)|LV],S):-
            vessel(V,_,TDep,_,_),TPossibleDep is TEndLoad+1,
            ( (TPossibleDep>TDep,!,SV is TPossibleDep-TDep);SV is 0),
            sum_delays(LV,SLV),
            S is SV+SLV.

    compare_shortest_delay(SeqTriplets,S):-
        shortest_delay(_,SLower),
        ((S<SLower,!,retract(shortest_delay(_,_)),asserta(shortest_delay(SeqTriplets,S)));true).
    % --- End of copied code ---

    % This is the new main entry point
    run_optimal_schedule(SeqBetterTriplets, SShortestDelay) :-
        ( obtain_seq_shortest_delay1; true ),
        retract(shortest_delay(SeqBetterTriplets, SShortestDelay)),!.

    % This is from scheduling_vessels_2.pl, adapted
    obtain_seq_shortest_delay1 :-
        asserta(shortest_delay(_, 100000)),
        findall(V, vessel(V,_,_,_,_), LV), % Finds the dynamically asserted vessels
        ( LV \= [] -> true ; throw(error(no_vessels_found, 'No vessels to schedule for the given day.')) ),
        permutation(LV, SeqV),
        sequence_temporization(SeqV, SeqTriplets),
        sum_delays(SeqTriplets, S),
        compare_shortest_delay(SeqTriplets, S),
        fail. % Forces backtracking to find all permutations
    ```

### Step 3: Update `server.pl` to Orchestrate Everything

* **Purpose:** Tie all modules together.
* **Action:** Modify `server.pl` to `use_module` your new files and replace the mock `compute_schedule/2`.

```prolog
% --- At top of server.pl ---
:- use_module(library(http/thread_httpd)).
% ... (all other use_module)
:- use_module(library(prolog_stack)). % For better error messages

% --- Our new modules ---
:- use_module(data/data_aggregation).
:- use_module(data/data_transformation).
:- use_module(scheduling/optimal_scheduler).

% --- This declaration is CRUCIAL ---
:- dynamic vessel/5.

% ============================================
% Configuration
% ============================================
% ... (existing config)

% ============================================
% HTTP Handlers
% ============================================
% ... (existing handlers)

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
    % ... (existing GET handler)

handle_schedule(Request) :-
    cors_enable(Request, [methods([get,post,options])]),
    % This is the new POST handler
    catch_with_backtrace(
        (
            % 1. Read Input (e.g., {"date": "2025-10-20"})
            http_read_json_dict(Request, Input),
            % TODO: Update this to get date from UI
            % For now, we'll just run it. Later, get Date from Input
            % Date = Input.get(date), 
            TempDate = '2025-01-15', % Placeholder
            
            % 2. Fetch Data
            fetch_approved_notifications(TempDate, NotificationsJSON),
            
            % 3. Assert Facts
            assert_vessels_from_json(NotificationsJSON),
            
            % 4. Run Scheduler
            run_optimal_schedule(BestTriplets, MinDelay),
            
            % 5. Cleanup
            retractall(vessel(_,_,_,_,_)),
            
            % 6. Format and Reply
            format_results_to_json(BestTriplets, MinDelay, Input, OutputJSON),
            reply_json_dict(OutputJSON)
        ),
        Error,
        (
            % Ensure cleanup even on error
            retractall(vessel(_,_,_,_,_)), 
            message_to_string(Error, Msg),
            print_message(error, Error),
            reply_json_dict(_{status:"error", message:Msg}, [status(500)])
        )
    ).

% --- This predicate replaces the mock compute_schedule/2 ---
format_results_to_json(Triplets, Delay, Input, Dict) :-
    % Convert [(vessel, 10, 20), ...] to JSON
    % This is just an example, adapt to your spec
    Dict = _{
        status: "ok",
        message: "Schedule computed successfully",
        totalDelayHours: Delay,
        receivedInput: Input,
        schedule: Triplets % Will be formatted by reply_json_dict
    }.

% ============================================
% Example of consuming backend data
% ============================================
% ... (keep fetch_resources/1 as an example)

% ============================================
% Server Start/Stop
% ============================================
% ... (existing server/1)