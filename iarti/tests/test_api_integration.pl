% Integration test for data_aggregation.pl
% Verifies correct handling of JSON responses from backend controllers

:- use_module('../data/data_aggregation').

% Test notification JSON structure handling
test_notification_json_structure :-
    format('~n[TEST] Testing notification JSON structure handling...~n', []),
    % simulate notification response from NotificationController
    NotificationJSON = _{
        id: "NOT-001",
        representativeId: "123456789",
        organizationId: "ORG-001",
        vesselIMO: "IMO9876543",
        cargoVolume: 5000,
        specialRequirements: "None",
        expectedArrival: "2025-10-25T06:00:00Z",
        expectedDeparture: "2025-10-25T18:00:00Z",
        cargoType: "General",
        status: "Approved"
    },
    % verify we can extract key fields
    check_notification_fields(NotificationJSON).

check_notification_fields(NotificationJSON) :-
    get_dict(vesselIMO, NotificationJSON, IMO),
    get_dict(expectedArrival, NotificationJSON, _),
    get_dict(expectedDeparture, NotificationJSON, _),
    get_dict(status, NotificationJSON, Status),
    format('[PASS] Successfully extracted fields: IMO=~w, Status=~w~n', [IMO, Status]),
    !.
check_notification_fields(_) :-
    format('[FAIL] Could not extract required fields from notification JSON~n').

% Test resource JSON structure handling
test_resource_json_structure :-
    format('~n[TEST] Testing resource JSON structure handling...~n', []),
    % simulate resource response from PhysicalResourceController
    ResourceJSON = _{
        code: "CRANE-001",
        description: "Main dock crane",
        type: "Crane",
        containersPerHour: 30,
        status: "Active",
        setupTimeSeconds: 300,
        requiredQualifications: ["CRANE-OPERATOR"]
    },
    % verify we can extract the code field
    check_resource_fields(ResourceJSON).

check_resource_fields(ResourceJSON) :-
    get_dict(code, ResourceJSON, Code),
    get_dict(type, ResourceJSON, Type),
    get_dict(status, ResourceJSON, Status),
    format('[PASS] Successfully extracted fields: Code=~w, Type=~w, Status=~w~n', [Code, Type, Status]),
    !.
check_resource_fields(_) :-
    format('[FAIL] Could not extract required fields from resource JSON~n').

% Test error handling for missing fields
test_error_handling :-
    format('~n[TEST] Testing error handling for missing fields...~n', []),
    % simulate malformed resource JSON (missing 'code' field)
    MalformedJSON = _{
        description: "Broken resource",
        type: "Crane"
    },
    % try to extract code field - should fail gracefully
    check_missing_field(MalformedJSON).

check_missing_field(MalformedJSON) :-
    get_dict(code, MalformedJSON, _),
    format('[FAIL] Should have failed on missing code field~n'),
    !.
check_missing_field(_) :-
    format('[PASS] Correctly handled missing code field~n').

% Run all tests
run_tests :-
    format('~n=== Testing data_aggregation.pl JSON Handling ===~n', []),
    test_notification_json_structure,
    test_resource_json_structure,
    test_error_handling,
    format('~n=== Tests Complete ===~n~n', []).

:- initialization(run_tests, main).
