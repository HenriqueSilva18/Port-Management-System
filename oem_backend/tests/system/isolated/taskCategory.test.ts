/**
 * System (Isolated) Tests for Task Category Management
 * US 4.1.14: Manage the catalog of Complementary Task Categories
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

describe('System (Isolated): Task Category Management (US 4.1.14)', () => {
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

    describe('US 4.1.14 - CRUD Task Categories', () => {
        it('should create, list, and delete a task category', async () => {
            // 1. Create Category
            const createPayload = {
                name: 'Hull Maintenance',
                description: 'Repairing hull damage',
                defaultDurationMinutes: 120
            };

            const createRes = await request(app)
                .post('/api/task-categories')
                .send(createPayload)
                .expect(201);

            const categoryCode = createRes.body.code;
            expect(categoryCode).toMatch(/^TCAT\d{4}$/);
            expect(createRes.body.name).toBe('Hull Maintenance');

            // 2. List Categories
            const listRes = await request(app)
                .get('/api/task-categories')
                .expect(200);

            expect(listRes.body).toHaveLength(1);
            expect(listRes.body[0].code).toBe(categoryCode);

            // 3. Update Category
            const updatePayload = {
                name: 'Hull Maintenance (Advanced)'
            };

            const updateRes = await request(app)
                .put(`/api/task-categories/${categoryCode}`)
                .send(updatePayload)
                .expect(200);

            expect(updateRes.body.name).toBe('Hull Maintenance (Advanced)');

            // 4. Delete Category
            await request(app)
                .delete(`/api/task-categories/${categoryCode}`)
                .expect(204);

            const listAfterDelete = await request(app).get('/api/task-categories');
            expect(listAfterDelete.body).toHaveLength(0);
        });
    });
});
