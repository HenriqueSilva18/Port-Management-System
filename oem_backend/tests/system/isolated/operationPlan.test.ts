/**
 * System (Isolated) Tests for Operation Plan
 * 
 * Scope: Full Stack (Controller -> Service -> Domain -> Persistence)
 * Infrastructure: 
 *   - DB: In-Memory MongoDB (mongodb-memory-server)
 *   - HTTP: Supertest
 *   - External APIs: Mocked via Jest
 */

import 'reflect-metadata'; // Required for Inversify
import express from 'express';
import { connect, close, clear } from './test-setup';
import loaders from '../../../src/loaders';
import config from '../../../src/config';

// 1. Mock External Services FIRST
//    We must mock Config to return a dummy connection string initially, 
//    though our test-setup will handle the actual Mongoose connection.
//    However, `src/loaders/mongoose.ts` tries to connect using config.database.uri.
//    We need to intercept that or ensure our test-setup connects FIRST and loaders uses the existing connection.
//    
//    Strategy: We will let test-setup connect to MongoMemoryServer.
//    Mongoose maintains a singleton connection. 
//    When loaders/mongoose runs, it might try to connect again.
//    We should ensure our loader behaves correctly or mock the loader.

// Mock External HTTP Calls (VesselInfoLookupService relies on fetch)
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock uuid to prevent ESM issues
jest.mock('uuid', () => ({
    v4: () => '00000000-0000-0000-0000-000000000000',
    validate: () => true
}));

// Mock mongoose loader to prevent reconnection attempts
jest.mock('../../../src/loaders/mongoose', () => {
    return () => {
        const mongoose = require('mongoose');
        return Promise.resolve(mongoose.connection.db);
    };
});

// Mock Auth Middleware Mocks removed - using SKIP_AUTH env var instead

const request = require('supertest');

describe('System (Isolated): Operation Plan', () => {
    let app: express.Application;

    // Increase timeout for DB startup
    jest.setTimeout(30000);

    beforeAll(async () => {
        process.env.SKIP_AUTH = 'true';

        // 1. Start In-Memory DB
        await connect();

        // 2. Initialize App (Loaders)
        const loaders = require('../../../src/loaders').default;
        app = express();
        await loaders({ expressApp: app });

        const mongoose = require('mongoose');
        // console.log('DEBUG [SystemTest]: Mongoose ReadyState:', mongoose.connection.readyState);
        // console.log('DEBUG [SystemTest]: Config URI:', config.database.uri);
    });

    afterAll(async () => {
        delete process.env.SKIP_AUTH;
        await close();
        jest.restoreAllMocks();
    });

    afterEach(async () => {
        await clear();
        mockFetch.mockClear();
    });

    describe('POST /api/operation-plans', () => {
        it('should create an operation plan and persist it to in-memory DB', async () => {
            // Mock External API Response for Vessel Info
            mockFetch
                .mockResolvedValueOnce({ // Notification Fetch
                    ok: true,
                    json: async () => ({ vesselIMO: 'IMO9319466', assignedDock: 'BERTH-A1' })
                })
                .mockResolvedValueOnce({ // Vessel Record Fetch
                    ok: true,
                    json: async () => ({ name: 'Test Vessel' })
                });

            const payload = {
                notificationId: 'NOT-2024-001',
                operations: [
                    {
                        type: 'LOADING',
                        containerIso: 'CONT-001',
                        sequenceNumber: 1,
                        startTime: '2025-01-01T10:00:00Z',
                        endTime: '2025-01-01T11:00:00Z',
                        status: 'TO_START_NO_DELAY',
                        assignedCrane: 'CRANE-01',
                        assignedStaff: ['STAFF-01']
                    }
                ],
                metadata: {
                    author: 'Test User',
                    authorId: 'user-123',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'simple'
                }
            };

            const response = await request(app)
                .post('/api/operation-plans')
                .send(payload);

            if (response.status === 400) {
                console.error('DEBUG [SystemTest]: POST Failed with 400:', JSON.stringify(response.body, null, 2));
            }

            expect(response.status).toBe(201);
            expect(response.body.id).toMatch(/^OPL\d{7}$/);
            expect(response.body.notificationId).toBe(payload.notificationId);

            // Validate persisted data (vessel info from mock)
            expect(response.body.vesselInfo).toBeDefined();
            expect(response.body.vesselInfo.name).toBe('Test Vessel');
        });
    });

    describe('GET /api/operation-plans/:id', () => {
        it('should retrieve a created plan', async () => {
            // 1. Create a plan first
            mockFetch
                .mockResolvedValueOnce({ ok: true, json: async () => ({ vesselIMO: 'IMO999', AssignedDock: 'Dock-X' }) })
                .mockResolvedValueOnce({ ok: true, json: async () => ({ Name: 'Retrieve Vessel' }) });

            const createResponse = await request(app)
                .post('/api/operation-plans')
                .send({
                    notificationId: 'NOT-RETRIEVE',
                    operations: [{
                        type: 'UNLOADING',
                        containerIso: 'CONT-RET',
                        sequenceNumber: 1,
                        startTime: '2025-02-01T10:00:00Z',
                        endTime: '2025-02-01T11:00:00Z',
                        status: 'TO_START_NO_DELAY'
                    }],
                    metadata: {
                        author: 'U1',
                        authorId: 'U1',
                        authorEmail: 'u1@mail.com',
                        algorithmUsed: 'simple'
                    }
                });

            const planId = createResponse.body.id;

            // 2. Retrieve it
            const getResponse = await request(app)
                .get(`/api/operation-plans/${planId}`)
                .expect(200);

            expect(getResponse.body.id).toBe(planId);
            expect(getResponse.body.notificationId).toBe('NOT-RETRIEVE');
        });

        it('should return 404 for non-existent plan', async () => {
            await request(app)
                .get('/api/operation-plans/OPL9999999')
                .expect(404);
        });
    });

    describe('PUT /api/operation-plans/:id', () => {
        it('should update a plan and persist changes', async () => {
            // 1. Create
            mockFetch
                .mockResolvedValueOnce({ ok: true, json: async () => ({ vesselIMO: 'IMO-UPD', AssignedDock: 'Dock-Y' }) })
                .mockResolvedValueOnce({ ok: true, json: async () => ({ Name: 'Update Vessel' }) });

            const createRes = await request(app)
                .post('/api/operation-plans')
                .send({
                    notificationId: 'NOT-UPDATE',
                    operations: [{
                        type: 'UNLOADING',
                        containerIso: 'CONT-UPD',
                        sequenceNumber: 1,
                        startTime: '2025-03-01T09:00:00Z',
                        endTime: '2025-03-01T10:00:00Z',
                        status: 'TO_START_NO_DELAY' // Using generic default
                    }],
                    metadata: {
                        author: 'U1',
                        authorId: 'U1',
                        authorEmail: 'u1@mail.com',
                        algorithmUsed: 'simple'
                    }
                });

            const planId = createRes.body.id;

            // Robust Mock for Validation calls (handles potentially varying call counts)
            mockFetch.mockImplementation(async () => ({
                ok: true,
                json: async () => []
            }));

            // 2. Update (Change operation time)
            await request(app)
                .put(`/api/operation-plans/${planId}`)
                .send({
                    operations: [{
                        type: 'UNLOADING',
                        containerIso: 'CONT-UPD',
                        sequenceNumber: 1,
                        startTime: '2025-03-01T12:00:00Z', // Changed
                        endTime: '2025-03-01T13:00:00Z',   // Changed
                        status: 'TO_START_NO_DELAY'
                    }],
                    reasonForChange: 'Delayed arrival',
                    authorId: 'U1',
                    authorEmail: 'u1@mail.com'
                })
                .expect(200);

            // 3. Verify persistence
            const getRes = await request(app).get(`/api/operation-plans/${planId}`);

            expect(getRes.body.operations[0].startTime).toBe('2025-03-01T12:00:00.000Z');
        });
    });
});
