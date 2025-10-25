using DataModel.Model.Qualification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.Qualification
{
    // // Configuration for the QualificationDataModel entity.
    public class QualificationEntityTypeConfiguration : IEntityTypeConfiguration<QualificationDataModel>
    {
        public void Configure(EntityTypeBuilder<QualificationDataModel> b)
        {
            // // Set the table name
            b.ToTable("Qualifications");
            
            // // Set the primary key (Code)
            b.HasKey(q => q.Code);

            // // Configure the Code property (PK, MaxLength 15 as per AC1)
            b.Property(q => q.Code)
                .ValueGeneratedNever()
                .HasMaxLength(15)
                .IsRequired();
            
            // // Configure the Name property (Maxlength 150 as per AC2)
            b.Property(q => q.Name)
                .HasMaxLength(150)
                .IsRequired();

            // // Note: Unique index on Name is usually added here if Name must be unique.
            // // b.HasIndex(q => q.Name).IsUnique(); 
        }
    }
}