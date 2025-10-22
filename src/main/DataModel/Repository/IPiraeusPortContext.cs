namespace DataModel.Repository;

using Microsoft.EntityFrameworkCore;

using DataModel.Model;
using DataModel.Model.CargoManifest;
using DataModel.Model.Vessel;

public interface IPiraeusPortContext
{
	DbSet<StorageAreaDataModel> StorageAreas { get; set; }
	DbSet<ManifestDataModel> Manifests { get; set; }
	DbSet<ManifestEntryDataModel> ManifestEntries { get; set; }
	DbSet<VesselTypeDataModel> VesselTypes { get; set; }
}
 