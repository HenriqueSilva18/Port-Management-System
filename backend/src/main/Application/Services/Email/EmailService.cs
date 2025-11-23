using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net;
using System.Net.Mail;

namespace Application.Services.Email
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task SendActivationEmailAsync(string toEmail, string userName, string activationToken)
        {
            try
            {
                var smtpHost = _configuration["Email:SmtpHost"];
                var smtpPort = int.Parse(_configuration["Email:SmtpPort"] ?? "587");
                var smtpUser = _configuration["Email:SmtpUser"];
                var smtpPassword = _configuration["Email:SmtpPassword"];
                var fromEmail = _configuration["Email:FromEmail"];
                var fromName = _configuration["Email:FromName"] ?? "Piraeus Port System";
                var frontendUrl = _configuration["Frontend:Url"] ?? "http://localhost:4200";

                var activationLink = $"{frontendUrl}/activate?token={activationToken}";

                // Check if email is configured
                if (string.IsNullOrEmpty(smtpHost) || string.IsNullOrEmpty(smtpUser) || 
                    string.IsNullOrEmpty(smtpPassword) || string.IsNullOrEmpty(fromEmail) ||
                    smtpUser.Contains("your-email") || smtpPassword.Contains("your-app-password"))
                {
                    _logger.LogWarning("Email configuration is incomplete. Skipping email send to {Email}. Activation token: {Token}", 
                        toEmail, activationToken);
                    
                    // Log the activation link for development/testing
                    _logger.LogWarning("DEVELOPMENT MODE: Activation link for {Email}: {Link}", toEmail, activationLink);
                    return;
                }

                var subject = "Activate Your Piraeus Port Account";
                var body = $@"
                    <html>
                    <body style='font-family: Arial, sans-serif;'>
                        <h2>Welcome to Piraeus Port System</h2>
                        <p>Hello {userName},</p>
                        <p>Your account has been created by an administrator. Please click the link below to activate your account:</p>
                        <p><a href='{activationLink}' style='background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;'>Activate Account</a></p>
                        <p>Or copy and paste this link into your browser:</p>
                        <p>{activationLink}</p>
                        <p>This activation link will expire in 24 hours.</p>
                        <p>If you did not request this account, please ignore this email.</p>
                        <br/>
                        <p>Best regards,<br/>Piraeus Port System Team</p>
                    </body>
                    </html>
                ";

                using var smtpClient = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPassword),
                    EnableSsl = true
                };

                var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, fromName),
                    Subject = subject,
                    Body = body,
                    IsBodyHtml = true
                };
                mailMessage.To.Add(toEmail);

                await smtpClient.SendMailAsync(mailMessage);
                _logger.LogInformation("Activation email sent to {Email}", toEmail);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send activation email to {Email}", toEmail);
                throw;
            }
        }
    }
}
