using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using System;
using System.IO;

namespace DataModel.Repository
{
    public class PiraeusPortContextFactory : IDesignTimeDbContextFactory<PiraeusPortContext>
    {
        public PiraeusPortContext CreateDbContext(string[] args)
        {
            // Descobre o ambiente atual (Development, Production, etc.)
            var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Production";
            Console.WriteLine($"[ContextFactory] Environment = {environment}");

            // Base path -> WebApi (onde estão os appsettings)
            var basePath = Path.Combine(Directory.GetCurrentDirectory(), "../WebApi");

            // Carrega o ficheiro base + o ficheiro específico do ambiente
            var configuration = new ConfigurationBuilder()
                .SetBasePath(basePath)
                .AddJsonFile("appsettings.json", optional: true)
                .AddJsonFile($"appsettings.{environment}.json", optional: true)
                .Build();

            var connectionString = configuration.GetConnectionString("PiraeusPortDatabase");

            if (string.IsNullOrEmpty(connectionString))
            {
                throw new InvalidOperationException($"Connection string 'PiraeusPortDatabase' not found for environment {environment}.");
            }

            var optionsBuilder = new DbContextOptionsBuilder<PiraeusPortContext>();
            optionsBuilder.UseMySql(
                connectionString,
                new MySqlServerVersion(new Version(8, 0, 21)),
                o => o.EnableRetryOnFailure()
            );

            return new PiraeusPortContext(optionsBuilder.Options);
        }
    }
}