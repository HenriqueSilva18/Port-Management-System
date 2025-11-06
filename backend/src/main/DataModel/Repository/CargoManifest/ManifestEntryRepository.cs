using Domain.IRepository.CargoManifest;
using Domain.Model.CargoManifest;
using Domain.Model.Shared;
using Domain.Factory.CargoManifest;
using DataModel.Model.CargoManifest;
using DataModel.Mapper.CargoManifest;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace DataModel.Repository.CargoManifest
{
    // Repository for the ManifestEntry entity.
    public class ManifestEntryRepository : GenericRepository<ManifestEntry>, IManifestEntryRepository
    {
        private readonly ManifestEntryMapper _mapper;
        
        // The constructor receives the Factory and creates its Mapper
        public ManifestEntryRepository(PiraeusPortContext context, IManifestEntryFactory factory) : base(context!)
        {
            _mapper = new ManifestEntryMapper(factory);
        }

        public async Task<ManifestEntry> GetByIdAsync(Identifier id)
        {
            try
            {
                var dataModel = await _context.Set<ManifestEntryDataModel>()
                    .FirstOrDefaultAsync(e => e.Id == id.Value);
                    
                return _mapper.ToDomain(dataModel);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<IEnumerable<ManifestEntry>> GetByManifestIdAsync(Identifier manifestId)
        {
            try
            {
                var dataModels = await _context.Set<ManifestEntryDataModel>()
                    .Where(e => e.ManifestId == manifestId.Value)
                    .ToListAsync();
                    
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }
        
        // Adds a new ManifestEntry.
        public async Task<ManifestEntry> Add(ManifestEntry entry)
        {
            try
            {
                ManifestEntryDataModel dataModel = _mapper.ToDataModel(entry);
                EntityEntry<ManifestEntryDataModel> entityEntry = await _context.Set<ManifestEntryDataModel>().AddAsync(dataModel);
                
                return _mapper.ToDomain(entityEntry.Entity);
            }
            catch (Exception)
            {
                throw;
            }
        }
        
        // Updates a ManifestEntry.
        public async Task<ManifestEntry> Update(ManifestEntry entry, List<string> errorMessages)
        {
            try
            {
                var dataModel = await _context.Set<ManifestEntryDataModel>()
                    .FirstOrDefaultAsync(e => e.Id == entry.Id.Value);

                if (dataModel == null)
                {
                    errorMessages.Add("ManifestEntry not found.");
                    return null;
                }

                // Update the DataModel properties from the Domain
                dataModel.Description = entry.Description;
                dataModel.ContainerISO = entry.ContainerISO.Value;
                dataModel.CargoType = entry.CargoType;
                dataModel.Bay = entry.Position.Bay;
                dataModel.Row = entry.Position.Row;
                dataModel.Tier = entry.Position.Tier;

                _context.Entry(dataModel).State = EntityState.Modified;
                
                await _context.SaveChangesAsync();

                return entry;
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!await ManifestEntryExistsAsync(entry.Id))
                {
                    errorMessages.Add("Not found");
                    return null;
                }
                else
                {
                    throw;
                }
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<bool> ManifestEntryExistsAsync(Identifier id)
        {
            return await _context.Set<ManifestEntryDataModel>().AnyAsync(e => e.Id == id.Value);
        }
        
        // Finds the last (highest) ManifestEntry ID by sorting descending and taking the first.
        public async Task<Identifier> GetLastManifestEntryIdAsync()
        {
            var lastIdString = await _context.Set<ManifestEntryDataModel>()
                .OrderByDescending(e => e.Id)
                .Select(e => e.Id)
                .FirstOrDefaultAsync();

            if (lastIdString == null)
            {
                return null; // Table is empty
            }

            return new Identifier(lastIdString);
        }
    }
}