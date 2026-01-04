// src/loaders/express.ts

import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import config from '../config';
import routes from '../api';
import { swaggerSpec, swaggerUiOptions, getBaseUrl, KEYCLOAK_CLIENT_ID, KEYCLOAK_SCOPE } from '../api/swagger/swagger.config';
import { requestLogger } from '../api/middlewares/requestLogger';
import { errorHandler } from '../api/middlewares/errorHandler';
import { auditLoggerMiddleware } from '../api/middlewares/auditLogger';
import { AuditLogRepository } from '../infrastructure/persistence/mongoose/repositories/AuditLogRepository';
import logger from '../shared/logger/logger';

export default async ({ app }: { app: express.Application }) => {

    app.get('/health', (req, res) => {
        res.status(200).json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            version: '1.0.1',
            service: 'OEM Backend'
        });
    });

    app.get('/status', (req, res) => res.status(200).end());

    app.enable('trust proxy');

    app.use(cors({
        origin: '*',
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));

    app.use(bodyParser.json({ limit: '10mb' }));
    app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
    app.use(requestLogger);

    // Audit logging middleware - logs all access attempts for GDPR compliance
    const auditLogRepo = new AuditLogRepository();
    app.use(auditLoggerMiddleware(auditLogRepo));

    // ==================== SWAGGER AUTH ====================

    // Login - redireciona para Keycloak
    app.get('/swagger/login', (req, res) => {
        const redirectUri = encodeURIComponent(`${getBaseUrl()}/swagger/callback`);
        const authUrl = `${config.auth.keycloak.authority}/protocol/openid-connect/auth?` +
            `client_id=${KEYCLOAK_CLIENT_ID}&` +
            `redirect_uri=${redirectUri}&` +
            `response_type=code&` +
            `scope=${encodeURIComponent(KEYCLOAK_SCOPE)}&` +
            `prompt=login`;

        logger.info('🔐 Redirecting to Keycloak login');
        res.redirect(authUrl);
    });

    // Callback - troca code por token e redireciona
    app.get('/swagger/callback', async (req, res) => {
        const code = req.query.code as string;

        if (!code) {
            return res.status(400).send('No authorization code received');
        }

        try {
            const tokenUrl = `${config.auth.keycloak.authority}/protocol/openid-connect/token`;
            const response = await fetch(tokenUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    grant_type: 'authorization_code',
                    client_id: KEYCLOAK_CLIENT_ID,
                    code: code,
                    redirect_uri: `${getBaseUrl()}/swagger/callback`,
                }),
            });

            const data = await response.json() as { error?: string; error_description?: string; access_token?: string };

            if (data.error) {
                logger.error(`Token exchange error: ${data.error}`);
                return res.status(400).send(`Error: ${data.error_description || data.error}`);
            }

            const accessToken = data.access_token;
            logger.info('✅ Token obtained successfully');

            res.send(`<!DOCTYPE html>
<html>
<head>
    <title>Authenticating...</title>
    <style>
        body { font-family: sans-serif; background: #fafafa; min-height: 100vh; display: flex; align-items: center; justify-content: center; margin: 0; }
        .container { background: white; padding: 40px 60px; border-radius: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.1); text-align: center; border: 1px solid #e8e8e8; }
        .spinner { width: 40px; height: 40px; border: 3px solid #e8e8e8; border-top: 3px solid #49cc90; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        h2 { color: #49cc90; font-size: 18px; font-weight: 700; margin: 0 0 8px 0; }
        p { color: #3b4151; font-size: 14px; margin: 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="spinner"></div>
        <h2>Authenticated!</h2>
        <p>Redirecting to Swagger UI...</p>
    </div>
    <script>
        localStorage.setItem('swagger_token', '${accessToken}');
        setTimeout(function() { window.location.href = '/swagger'; }, 300);
    </script>
</body>
</html>`);
        } catch (error) {
            logger.error(`Token exchange failed: ${String(error)}`);
            res.status(500).send('Failed to exchange token');
        }
    });

    // Logout
    app.get('/swagger/logout', (req, res) => {
        const redirectUri = encodeURIComponent(`${getBaseUrl()}/swagger`);
        const logoutUrl = `${config.auth.keycloak.authority}/protocol/openid-connect/logout?post_logout_redirect_uri=${redirectUri}&client_id=${KEYCLOAK_CLIENT_ID}`;
        logger.info('🚪 Logging out');
        res.redirect(logoutUrl);
    });

    // ==================== SWAGGER UI ====================

    app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        ...swaggerUiOptions,
        customJs: '/swagger-auto-auth.js'
    }));

    // Script com botões Login/Logout e auto-auth
    app.get('/swagger-auto-auth.js', (req, res) => {
        res.type('application/javascript');
        res.send(`
            console.log('🔐 Swagger auth script loaded');
            
            function addAuthButtons() {
                var token = localStorage.getItem('swagger_token');
                var isLoggedIn = !!token;
                
                // Remover botões existentes
                var existing = document.getElementById('auth-buttons');
                if (existing) existing.remove();
                
                // Container
                var container = document.createElement('div');
                container.id = 'auth-buttons';
                container.style.cssText = 'position:fixed;top:10px;right:20px;z-index:99999;display:flex;gap:10px;';
                
                if (isLoggedIn) {
                    var logoutBtn = document.createElement('button');
                    logoutBtn.textContent = 'Logout';
                    logoutBtn.style.cssText = 'font-family:sans-serif;font-size:14px;font-weight:700;padding:5px 23px;border:none;border-radius:4px;background:#ff6060;color:white;cursor:pointer;';
                    logoutBtn.onmouseover = function() { this.style.background = '#e54545'; };
                    logoutBtn.onmouseout = function() { this.style.background = '#ff6060'; };
                    logoutBtn.onclick = function() {
                        localStorage.removeItem('swagger_token');
                        localStorage.removeItem('authorized');
                        if (window.ui && window.ui.authActions) { try { window.ui.authActions.logout(['bearerAuth']); } catch(e) {} }
                        window.location.href = '/swagger/logout';
                    };
                    container.appendChild(logoutBtn);
                } else {
                    var loginBtn = document.createElement('button');
                    loginBtn.textContent = 'Login';
                    loginBtn.style.cssText = 'font-family:sans-serif;font-size:14px;font-weight:700;padding:5px 23px;border:none;border-radius:4px;background:#49cc90;color:white;cursor:pointer;';
                    loginBtn.onmouseover = function() { this.style.background = '#3cb97c'; };
                    loginBtn.onmouseout = function() { this.style.background = '#49cc90'; };
                    loginBtn.onclick = function() {
                        window.location.href = '/swagger/login';
                    };
                    container.appendChild(loginBtn);
                }
                
                document.body.appendChild(container);
            }
            
            function applyToken() {
                var token = localStorage.getItem('swagger_token');
                if (!token) return;
                
                var checkUI = setInterval(function() {
                    if (window.ui && window.ui.authActions) {
                        clearInterval(checkUI);
                        
                        try {
                            window.ui.authActions.authorizeWithPersistOption({
                                bearerAuth: {
                                    name: 'bearerAuth',
                                    schema: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
                                    value: token
                                }
                            });
                            console.log('✅ Token applied!');
                            
                            var notif = document.createElement('div');
                            notif.style.cssText = 'position:fixed;top:60px;right:20px;background:#49cc90;color:white;padding:12px 20px;border-radius:6px;font-family:sans-serif;font-weight:bold;z-index:99998;box-shadow:0 2px 8px rgba(0,0,0,0.2);';
                            notif.textContent = 'Authenticated!';
                            document.body.appendChild(notif);
                            setTimeout(function() { notif.remove(); }, 3000);
                        } catch(e) {
                            console.error('Failed:', e);
                        }
                    }
                }, 100);
            }
            
            window.addEventListener('load', function() {
                addAuthButtons();
                applyToken();
            });
        `);
    });

    // Swagger JSON
    app.get('/swagger.json', (req, res) => {
        res.json(swaggerSpec);
    });

    logger.info('📚 Swagger: /swagger');
    logger.info('Login: /swagger/login');
    logger.info('Logout: /swagger/logout');

    // API routes
    app.use(config.api.prefix, routes());

    // Error handler
    app.use(errorHandler);
};