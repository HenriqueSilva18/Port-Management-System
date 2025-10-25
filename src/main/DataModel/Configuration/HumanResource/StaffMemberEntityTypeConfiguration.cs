using DataModel.Model.HumanResource;
using DataModel.Model.Qualification; // Necessário para referenciar QualificationDataModel
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System.Collections.Generic;

namespace DataModel.Configuration.HumanResource;

public class StaffMemberEntityTypeConfiguration : IEntityTypeConfiguration<StaffMemberDataModel>
{
    public void Configure(EntityTypeBuilder<StaffMemberDataModel> b)
    {
        b.ToTable("StaffMembers");
        b.HasKey(s => s.MecanographicNumber);

        // Configurações das propriedades do StaffMember
        b.Property(s => s.MecanographicNumber).ValueGeneratedNever().HasMaxLength(50);
        b.Property(s => s.Name).HasMaxLength(150).IsRequired();
        b.Property(s => s.Email).HasMaxLength(150).IsRequired();
        b.Property(s => s.Phone).HasMaxLength(50).IsRequired();
        b.Property(s => s.CurrentStatus).HasMaxLength(50).IsRequired(); 

        // Relação many-to-many com tabela de junção explícita
        b.HasMany(s => s.Qualifications)
            // .WithMany(q => q.StaffMembers) agora funciona
            .WithMany(q => q.StaffMembers) 
            .UsingEntity<Dictionary<string, object>>(
                "StaffMemberQualifications",
                // Configuração da relação com Qualification
                j => j.HasOne<QualificationDataModel>()
                    .WithMany()
                    .HasForeignKey("QualificationCode")
                    .HasPrincipalKey(q => q.Code)
                    .OnDelete(DeleteBehavior.Cascade),
                // Configuração da relação com StaffMember
                j => j.HasOne<StaffMemberDataModel>()
                    .WithMany()
                    .HasForeignKey("StaffMecanographicNumber") 
                    .HasPrincipalKey(s => s.MecanographicNumber)
                    .OnDelete(DeleteBehavior.Cascade),
                j =>
                {
                    j.ToTable("StaffMemberQualifications");
                    
                    // Define a chave primária composta da tabela de junção
                    j.HasKey("StaffMecanographicNumber", "QualificationCode");
                    
                    // Define o MaxLength nas colunas da chave primária
                    j.Property<string>("StaffMecanographicNumber").HasMaxLength(50); 
                    j.Property<string>("QualificationCode").HasMaxLength(15);
                });
    }
}