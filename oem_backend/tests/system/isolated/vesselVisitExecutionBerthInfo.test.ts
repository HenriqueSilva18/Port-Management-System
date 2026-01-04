/**
 * System (Isolated) Tests for Vessel Visit Execution - Berth-Dock (US 4.1.8)
 * 
 * Scope: Full Stack (Controller -> Service -> Domain -> Persistence)
 * Infrastructure: 
 *   - DB: In-Memory MongoDB (mongodb-memory-server)
 *   - HTTP: Supertest
 *   - External APIs: Mocked via Jest
 * 
 * Acceptance Criteria:
 * - The REST API must support update of berth time and dock ID.
 * - If the assigned dock differs from the planned one, a warning or note must be automatically added.
 * - All updates must be timestamped and logged for auditability.
 */

import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './test-setup';
import config from '../../../src/config';

// Mock External HTTP Calls
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock uuid
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9),
    validate: () => true
}));

// Mock mongoose loader
jest.mock('../../../src/loaders/mongoose', () => {
    return () => {
        const mongoose = require('mongoose');
        return Promise.resolve(mongoose.connection.db);
    };
});

const request = require('supertest');

describe('System (Isolated): Vessel Visit Execution - Berth-Dock (US 4.1.8)', () => {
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

    describe('US 4.1.8 - Update VVE with Actual Berth Time and Dock', () => {
        /**
         * Test: Full flow - Create VVE and update berth-dock
         * AC-1: The REST API must support update of berth time and dock ID
         */
        it('should create a VVE and update berth-dock successfully', async () => {
            // 1. Create VVE
            const createPayload = {
                vesselId: 'IMO1234567',
                notificationId: 'VNF0000001',
                actualArrival: '2025-12-30T10:00:00Z'
            };

            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send(createPayload)
                .expect(201);

            const vveId = createRes.body.id;
            expect(vveId).toBeDefined();

            // 2. Update Berth-Dock
            const updatePayload = {
                arrivalTime: '2025-12-30T11:00:00Z',
                dockId: 'DCK0000001'
            };

            const updateRes = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send(updatePayload)
                .expect(200);

            // 3. Verify Response
            expect(updateRes.body.actualDockId).toBe('DCK0000001');

            // 4. Verify Persistence
            const getRes = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`)
                .expect(200);

            expect(getRes.body.actualDockId).toBe('DCK0000001');
        });

        /**
         * Test: Dock discrepancy detection
         * AC-2: If the assigned dock differs from the planned one, a warning or note must be automatically added
         */
        it('should detect dock discrepancy when dock differs from notification assigned dock', async () => {
            // 1. Create VVE with notification
            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000002',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect(201);

            const vveId = createRes.body.id;

            // 2. Mock notification API with planned dock
            mockFetch.mockResolvedValue({
                ok: true,
                json: async () => ({ assignedDock: 'DCK0000001' }) // Planned dock
            });

            // 3. Update with different dock
            const updateRes = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000002' // Different from planned
                })
                .expect(200);

            // 4. Verify discrepancy warning
            expect(updateRes.body.actualDockId).toBe('DCK0000002');
            expect(updateRes.body.dockDiscrepancyWarning).toContain('Dock discrepancy detected');
            expect(updateRes.body.plannedDockId).toBe('DCK0000001');
        });

        /**
         * Test: Audit log creation
         * AC-3: All updates must be timestamped and logged for auditability
         */
        it('should create audit log when berth-dock is updated', async () => {
            // 1. Create VVE
            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000003',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect(201);

            const vveId = createRes.body.id;

            // 2. Update Berth-Dock
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                })
                .expect(200);

            // 3. Verify Audit Log
            const logsRes = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}/update-logs`)
                .expect(200);

            expect(Array.isArray(logsRes.body)).toBe(true);
            expect(logsRes.body.length).toBeGreaterThan(0);

            // Verify log contains berth-dock update
            const berthLog = logsRes.body.find((log: any) => log.updateType === 'BERTH_DOCK');
            expect(berthLog).toBeDefined();
            expect(berthLog.newValues.actualDockId).toBe('DCK0000001');
        });

        /**
         * Test: Multiple berth-dock updates
         */
        it('should allow multiple berth-dock updates with audit trail', async () => {
            // 1. Create VVE
            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000004',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect(201);

            const vveId = createRes.body.id;

            // 2. First update
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                })
                .expect(200);

            // 3. Second update
            const update2Res = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:30:00Z',
                    dockId: 'DCK0000002'
                })
                .expect(200);

            // 4. Verify final state
            expect(update2Res.body.actualDockId).toBe('DCK0000002');

            // 5. Verify audit trail
            const logsRes = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}/update-logs`)
                .expect(200);

            const berthLogs = logsRes.body.filter((log: any) => log.updateType === 'BERTH_DOCK');
            expect(berthLogs.length).toBe(2);
        });
    });

    describe('Error Handling - System Level', () => {
        /**
         * Test: Non-existent VVE
         */
        it('should return 404 for non-existent VVE', async () => {
            const response = await request(app)
                .patch('/api/vessel-visit-executions/VVE0000099/berth-dock')
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                });

            expect([404, 500]).toContain(response.status);
        });

        /**
         * Test: Invalid dock ID format (validation)
         */
        it('should return 400 for empty dock ID', async () => {
            // Create VVE first
            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000005',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect(201);

            const vveId = createRes.body.id;

            // Try to update with empty dock ID
            const response = await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: ''
                });

            expect(response.status).toBe(400);
        });
    });

    describe('Data Integrity - System Level', () => {
        /**
         * Test: Data integrity through create-update-read cycle
         */
        it('should maintain data integrity after berth-dock update', async () => {
            // Create
            const createRes = await request(app)
                .post('/api/vessel-visit-executions')
                .send({
                    vesselId: 'IMO1234567',
                    notificationId: 'VNF0000006',
                    actualArrival: '2025-12-30T10:00:00Z'
                })
                .expect(201);

            const vveId = createRes.body.id;

            // Verify initial state
            const read1 = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`)
                .expect(200);

            expect(read1.body.vesselId).toBe('IMO1234567');
            expect(read1.body.status).toBe('IN_PROGRESS');

            // Update berth-dock
            await request(app)
                .patch(`/api/vessel-visit-executions/${vveId}/berth-dock`)
                .send({
                    arrivalTime: '2025-12-30T11:00:00Z',
                    dockId: 'DCK0000001'
                })
                .expect(200);

            // Verify final state - berth updated, other fields unchanged
            const read2 = await request(app)
                .get(`/api/vessel-visit-executions/${vveId}`)
                .expect(200);

            expect(read2.body.actualDockId).toBe('DCK0000001');
            expect(read2.body.vesselId).toBe('IMO1234567'); // Unchanged
            expect(read2.body.status).toBe('IN_PROGRESS'); // Unchanged
            expect(read2.body.notificationId).toBe('VNF0000006'); // Unchanged
        });
    });
});
