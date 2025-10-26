using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

using Domain.IRepository.StorageArea;
using DataModel.Repository.StorageArea;
using Domain.Factory.StorageArea;
using Application.Services.StorageArea;
using Domain.IRepository.Vessel;
using DataModel.Repository.Vessel;
using Domain.Factory.Vessel;
using Application.Services.Vessel;
using Domain.IRepository.Dock;
using DataModel.Repository.Dock;
using Domain.Factory.Dock;
using Application.Services.Dock;
using DataModel.Repository;
using DataModel.UnitOfWork;

using Domain.IRepository.HumanResource; // Novo
using DataModel.Repository.HumanResource; // Novo
using Domain.Factory.HumanResource; // Novo
using DataModel.Mapper.HumanResource; // Novo
using Application.Services.HumanResource; // Novo

namespace WebApi
{
    public class Startup
    {
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        public IConfiguration Configuration { get; }

        // Adicionando as dependências do StaffMember
        public void ConfigureServices(IServiceCollection services)
        {
            services.AddControllers();

            var connectionString = Configuration.GetConnectionString("PiraeusPortDatabase");

            services.AddDbContext<PiraeusPortContext>(options =>
                options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString))
            );
            
            services.AddScoped<IVesselTypeFactory, VesselTypeFactory>();
            services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
            services.AddScoped<IVesselTypeService, VesselTypeService>();
            
            services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
            services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
            services.AddScoped<IStorageAreaService, StorageAreaService>();
            
            services.AddScoped<IDockRepository, DockRepository>();
            services.AddScoped<IDockFactory, DockFactory>();
            services.AddScoped<IDockService, DockService>();
            
            // ========== HumanResource: StaffMember Aggregate (ADICIONADO) ==========
            services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
            services.AddScoped<IStaffMemberFactory, StaffMemberFactory>();
            services.AddTransient<StaffMemberMapper>();
            services.AddScoped<IStaffMemberService, StaffMemberService>();

            // Unit of Work (Já estava aqui, mas é bom confirmar)
            services.AddScoped<IUnitOfWork, UnitOfWork>();

            services.AddEndpointsApiExplorer();
            services.AddSwaggerGen();
        }

        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            if (/* env.IsDevelopment() */ true)
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            app.UseHttpsRedirection();
            app.UseRouting();
            app.UseAuthorization();

            app.UseEndpoints(endpoints =>
            {
                endpoints.MapControllers();
            });
        }
    }
}
