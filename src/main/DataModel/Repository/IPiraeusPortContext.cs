namespace DataModel.Repository;

using Microsoft.EntityFrameworkCore;

using DataModel.Model;
using DataModel.Model.CargoManifest;
using DataModel.Model.Vessel;
using DataModel.Model.Dock;
using DataModel.Model.ShippingAgent;
using DataModel.Model.VisitNotification;
using DataModel.Model.Qualification;

public interface IPiraeusPortContext
{
	DbSet<StorageAreaDataModel> StorageAreas { get; set; }
	DbSet<ManifestDataModel> Manifests { get; set; }
	DbSet<ManifestEntryDataModel> ManifestEntries { get; set; }
	DbSet<VesselTypeDataModel> VesselTypes { get; set; }
	DbSet<VesselRecordDataModel> VesselRecords { get; set; }
	DbSet<DockDataModel> Docks { get; set; } 
	DbSet<OrganizationDataModel> Organizations { get; set; }
	DbSet<RepresentativeDataModel> Representatives { get; set; }
	DbSet<AddressDataModel> Addresses { get; set; }
	
	DbSet<NotificationDataModel> Notifications { get; set; }
	DbSet<SafetyOfficerDataModel> SafetyOfficers { get; set; }
	DbSet<DecisionLogEntryDataModel> DecisionLog { get; set; }
	DbSet<QualificationDataModel> Qualifications { get; set; } // <-- Adiciona o DbSet
	
	Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
 