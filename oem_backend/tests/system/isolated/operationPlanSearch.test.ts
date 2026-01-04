/**
 * System (Isolated) Tests for Operation Plan - Search (US 4.1.3)
 * 
 * Scope: Full Stack (Controller -> Service -> Domain -> Persistence)
 * Infrastructure: 
 *   - DB: In-Memory MongoDB (mongodb-memory-server)
 *   - HTTP: Supertest
 *   - External APIs: Mocked via Jest
 * 
 * Acceptance Criteria:
 * - The REST API must support querying Operation Plans by date range and/or vessel identifier.
 * - The SPA must provide a searchable and filterable table showing plan summaries.
 * - Results must be sortable (e.g., by start time, vessel name, or expected delay).
 */

import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './test-setup';

// Mock External HTTP Calls (VesselInfoLookupService relies on fetch)
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock uuid
jest.mock('uuid', () => ({
    v4: () => 'sys-' + Math.random().toString(36).substring(2, 9),
    validate: () => true
}));

// Mock mongoose loader to prevent reconnection attempts
jest.mock('../../../src/loaders/mongoose', () => {
    return () => {
        const mongoose = require('mongoose');
        return Promise.resolve(mongoose.connection.db);
    };
});

const request = require('supertest');

describe('System (Isolated): Operation Plan Search (US 4.1.3)', () => {
    let app: express.Application;

    jest.setTimeout(30000);

    beforeAll(async () => {
        process.env.SKIP_AUTH = 'true';

        // 1. Start In-Memory DB
        await connect();

        // 2. Initialize App (Loaders)
        const loaders = require('../../../src/loaders').default;
        app = express();
        await loaders({ expressApp: app });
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

    // Helper to create a plan via API with proper mocks
    const createPlan = async (vesselName: string, vesselIMO: string) => {
        // Mock External API Responses for Vessel Info Lookup
        mockFetch
            .mockResolvedValueOnce({ // Notification Fetch
                ok: true,
                json: async () => ({ vesselIMO: vesselIMO, assignedDock: 'DCK0000001' })
            })
            .mockResolvedValueOnce({ // Vessel Record Fetch
                ok: true,
                json: async () => ({ name: vesselName })
            });

        const response = await request(app)
            .post('/api/operation-plans')
            .send({
                notificationId: 'NOT-' + Math.random().toString().slice(2, 9),
                operations: [{
                    type: 'LOADING',
                    containerIso: 'ISO22G1',
                    sequenceNumber: 1,
                    startTime: '2025-12-30T08:00:00Z',
                    endTime: '2025-12-30T10:00:00Z',
                    status: 'TO_START_NO_DELAY'
                }],
                metadata: {
                    author: 'test@example.com',
                    authorId: 'test-user-id',
                    authorEmail: 'test@example.com',
                    algorithmUsed: 'OPTIMAL'
                }
            });
        return response;
    };

    describe('US 4.1.3 - Search and List Operation Plans via Full Stack', () => {
        /**
         * Test: Create and list plans through the full system
         * AC-1: The REST API must support querying Operation Plans
         */
        it('should create plans and list them via full stack', async () => {
            await createPlan('MAERSK VESSEL', 'IMO1234567');
            await createPlan('MSC VESSEL', 'IMO7654321');

            const searchRes = await request(app)
                .get('/api/operation-plans')
                .expect(200);

            expect(searchRes.body.data.length).toBe(2);
            expect(searchRes.body.pagination.total).toBe(2);
        });

        /**
         * Test: Filter by vessel IMO via full stack
         * AC-1: Filter by vessel identifier
         */
        it('should filter plans by vessel IMO', async () => {
            await createPlan('MAERSK', 'IMO1111111');
            await createPlan('MSC', 'IMO2222222');

            const searchRes = await request(app)
                .get('/api/operation-plans')
                .query({ vesselIMO: 'IMO1111111' })
                .expect(200);

            expect(searchRes.body.data.length).toBe(1);
            expect(searchRes.body.data[0].vesselInfo.imo).toBe('IMO1111111');
        });

        /**
         * Test: Filter by vessel name via full stack
         * AC-2: Searchable table
         */
        it('should filter plans by vessel name', async () => {
            await createPlan('MAERSK CARGO', 'IMO3333333');
            await createPlan('HAPAG LLOYD', 'IMO4444444');

            const searchRes = await request(app)
                .get('/api/operation-plans')
                .query({ vesselName: 'MAERSK' })
                .expect(200);

            expect(searchRes.body.data.length).toBe(1);
            expect(searchRes.body.data[0].vesselInfo.name).toContain('MAERSK');
        });

        /**
         * Test: Sort via full stack
         * AC-3: Results must be sortable
         */
        it('should sort plans by createdAt', async () => {
            await createPlan('FIRST_VESSEL', 'IMO5555555');
            await new Promise(r => setTimeout(r, 50));
            await createPlan('SECOND_VESSEL', 'IMO6666666');

            const searchRes = await request(app)
                .get('/api/operation-plans')
                .query({ sortBy: 'createdAt', sortOrder: 'desc' })
                .expect(200);

            expect(searchRes.body.data.length).toBe(2);
            expect(searchRes.body.data[0].vesselInfo.name).toBe('SECOND_VESSEL');
        });

        /**
         * Test: Pagination via full stack
         */
        it('should paginate results', async () => {
            for (let i = 0; i < 5; i++) {
                await createPlan(`VESSEL_${i}`, `IMO700000${i}`);
            }

            const page1 = await request(app)
                .get('/api/operation-plans')
                .query({ page: 1, limit: 2 })
                .expect(200);

            expect(page1.body.data.length).toBe(2);
            expect(page1.body.pagination.total).toBe(5);
            expect(page1.body.pagination.totalPages).toBe(3);
        });
    });

    describe('Response Content via Full Stack (US 4.1.3 - AC-2)', () => {
        /**
         * Test: Response includes summary fields
         */
        it('should include plan summary fields', async () => {
            await createPlan('SUMMARY_VESSEL', 'IMO8888888');

            const res = await request(app)
                .get('/api/operation-plans')
                .expect(200);

            const plan = res.body.data[0];
            expect(plan.vesselInfo).toBeDefined();
            expect(plan.vesselInfo.name).toBeDefined();
            expect(plan.vesselInfo.assignedDock).toBeDefined();
            expect(plan.operations).toBeDefined();
            expect(plan.operations[0].startTime).toBeDefined();
            expect(plan.operations[0].endTime).toBeDefined();
        });
    });

    describe('Error Handling via Full Stack', () => {
        /**
         * Test: Invalid date format
         */
        it('should return 400 for invalid date format', async () => {
            const res = await request(app)
                .get('/api/operation-plans')
                .query({ date: 'invalid-date' });

            expect(res.status).toBe(400);
        });

        /**
         * Test: Invalid status filter
         */
        it('should return 400 for invalid status', async () => {
            const res = await request(app)
                .get('/api/operation-plans')
                .query({ statuses: 'INVALID_STATUS' });

            expect(res.status).toBe(400);
        });
    });
});
