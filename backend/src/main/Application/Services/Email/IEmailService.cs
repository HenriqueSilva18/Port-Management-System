namespace Application.Services.Email
{
    public interface IEmailService
    {
        Task SendActivationEmailAsync(string toEmail, string userName, string activationToken);
    }
}
