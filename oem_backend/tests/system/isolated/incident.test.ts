/**
 * System (Isolated) Tests for Incident Management
 * US 4.1.13: Record and manage incidents that affect port operations
 */

import 'reflect-metadata';
import express from 'express';
import { connect, close, clear } from './test-setup';

const request = require('supertest');

// Mock Dependencies
jest.mock('uuid', () => ({
    v4: () => 'e2e-' + Math.random().toString(36).substring(2, 9),
    validate: () => true
}));

jest.mock('../../../src/loaders/mongoose', () => {
    return () => {
        const mongoose = require('mongoose');
        return Promise.resolve(mongoose.connection.db);
    };
});

describe('System (Isolated): Incident Management (US 4.1.13)', () => {
    let app: express.Application;

    jest.setTimeout(30000);

    beforeAll(async () => {
        process.env.SKIP_AUTH = 'true';
        await connect();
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
    });

    describe('US 4.1.13 - CRUD Incidents', () => {
        it('should create, list, and resolve an incident', async () => {
            // 1. Create Incident
            const createPayload = {
                incidentTypeId: 'T-INC001',
                startTime: '2025-12-30T10:00:00Z',
                severity: 'MAJOR',
                description: 'System Failure',
                createdBy: 'sys-admin'
            };

            const createRes = await request(app)
                .post('/api/incidents')
                .send(createPayload)
                .expect(201);

            const incidentId = createRes.body.id;
            expect(incidentId).toBeDefined();
            expect(createRes.body.status).toBe('OPEN');

            // 2. List Incidents
            const listRes = await request(app)
                .get('/api/incidents')
                .expect(200);

            expect(listRes.body.data).toHaveLength(1);
            expect(listRes.body.data[0].id).toBe(incidentId);

            // 3. Resolve Incident
            const resolvePayload = {
                endTime: '2025-12-30T12:00:00Z'
            };

            const resolveRes = await request(app)
                .post(`/api/incidents/${incidentId}/resolve`)
                .send(resolvePayload)
                .expect(200);

            expect(resolveRes.body.status).toBe('RESOLVED');
            expect(resolveRes.body.durationMinutes).toBe(120); // 2 hours
        });

        it('should filter incidents by severity', async () => {
            // Create Major Incident
            await request(app).post('/api/incidents').send({
                incidentTypeId: 'T-INC001',
                startTime: new Date().toISOString(),
                severity: 'MAJOR',
                description: 'Major Incident',
                createdBy: 'admin'
            });

            // Create Minor Incident
            await request(app).post('/api/incidents').send({
                incidentTypeId: 'T-INC002',
                startTime: new Date().toISOString(),
                severity: 'MINOR',
                description: 'Minor Incident',
                createdBy: 'admin'
            });

            // Filter Major
            const res = await request(app)
                .get('/api/incidents')
                .query({ severity: 'MAJOR' })
                .expect(200);

            expect(res.body.data).toHaveLength(1);
            expect(res.body.data[0].severity).toBe('MAJOR');
        });
    });
});
