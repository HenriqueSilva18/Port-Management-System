using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using System.IO;

namespace DataModel.Repository
{
    public class PiraeusPortContextFactory : IDesignTimeDbContextFactory<PiraeusPortContext>
    {
        public PiraeusPortContext CreateDbContext(string[] args)
        {
            // procura o appsettings.json do WebApi
            var configuration = new ConfigurationBuilder()
                .SetBasePath(Path.Combine(Directory.GetCurrentDirectory(), "../WebApi"))
                .AddJsonFile("appsettings.json", optional: true)
                .AddJsonFile("appsettings.Production.json", optional: true)
                .Build();

            var connectionString = configuration.GetConnectionString("PiraeusPortDatabase");

            var optionsBuilder = new DbContextOptionsBuilder<PiraeusPortContext>();
            optionsBuilder.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString));

            return new PiraeusPortContext(optionsBuilder.Options);
        }
    }
}