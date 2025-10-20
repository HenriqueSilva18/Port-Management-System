namespace DataModel.Repository;

using Microsoft.EntityFrameworkCore;

using DataModel.Model;
using DataModel.Model.CargoManifest;

public interface IAbsanteeContext
{
	DbSet<StorageAreaDataModel> StorageAreas { get; set; }
	DbSet<ManifestDataModel> Manifests { get; set; }
	DbSet<ManifestEntryDataModel> ManifestEntries { get; set; }
}
