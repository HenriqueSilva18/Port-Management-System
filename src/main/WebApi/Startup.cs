using Microsoft.EntityFrameworkCore;
using Domain.IRepository.StorageArea;
using DataModel.Repository.StorageArea;
using Domain.Factory.StorageArea;
using IStorageAreaService = Application.Services.StorageArea.IStorageAreaService;
using StorageAreaService = Application.Services.StorageArea.StorageAreaService;
using DataModel.Repository;
using DataModel.UnitOfWork;
using DataModel.Mapper;

namespace Domain
{
    public class Startup
    {
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        public IConfiguration Configuration { get; }

        protected virtual void ConfigureServices(IServiceCollection services)
        {
            services.AddControllers();

            services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
            services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
            services.AddScoped<IStorageAreaService, StorageAreaService>();
            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped<ColaboratorMapper>();

            services
                .AddEndpointsApiExplorer()
                .AddSwaggerGen()
                .AddDbContext<AbsanteeContext>(options =>
                {
                    options.UseSqlServer(Configuration["ConnectionString"]);
                });
        }

        public virtual void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            if (env.IsDevelopment())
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