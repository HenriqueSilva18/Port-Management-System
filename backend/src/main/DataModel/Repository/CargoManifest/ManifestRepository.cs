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
    // Repository for the Manifest Aggregate.
    public class ManifestRepository : GenericRepository<Manifest>, IManifestRepository
    {
        private readonly ManifestMapper _mapper;
        private readonly ManifestEntryMapper _entryMapper;

        // Constructor receives Factories and creates the Mappers
        public ManifestRepository(
            PiraeusPortContext context, 
            IManifestFactory manifestFactory, 
            IManifestEntryFactory manifestEntryFactory) 
            : base(context!)
        {
            // Create the necessary mappers
            _entryMapper = new ManifestEntryMapper(manifestEntryFactory);
            _mapper = new ManifestMapper(manifestFactory, _entryMapper);
        }

        public async Task<IEnumerable<Manifest>> GetAllAsync()
        {
            try
            {
                var dataModels = await _context.Set<ManifestDataModel>()
                    .Include(m => m.ManifestEntries) // Load child entries
                    .ToListAsync();
                    
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<Manifest> GetByIdAsync(Identifier id)
        {
            try
            {
                var dataModel = await _context.Set<ManifestDataModel>()
                    .Include(m => m.ManifestEntries) // Load child entries
                    .FirstOrDefaultAsync(m => m.Id == id.Value);
                    
                return _mapper.ToDomain(dataModel);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<IEnumerable<Manifest>> GetByNotificationIdAsync(Identifier notificationId)
        {
            try
            {
                var dataModels = await _context.Set<ManifestDataModel>()
                    .Where(m => m.NotificationId == notificationId.Value)
                    .Include(m => m.ManifestEntries) // Load child entries
                    .ToListAsync();
                    
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }
        
        // Adds a new Manifest Aggregate.
        public async Task<Manifest> Add(Manifest manifest)
        {
            try
            {
                // The Mapper converts the aggregate and its children
                ManifestDataModel dataModel = _mapper.ToDataModel(manifest); 
                EntityEntry<ManifestDataModel> entityEntry = await _context.Set<ManifestDataModel>().AddAsync(dataModel);
                
                await _context.SaveChangesAsync();
                
                return _mapper.ToDomain(entityEntry.Entity);
            }
            catch (Exception)
            {
                throw;
            }
        }
        
        // Updates a Manifest Aggregate.
        public async Task<Manifest> Update(Manifest manifest, List<string> errorMessages)
        {
            try
            {
                var dataModel = await _context.Set<ManifestDataModel>()
                    .Include(m => m.ManifestEntries) // Load the aggregate and its children
                    .FirstOrDefaultAsync(m => m.Id == manifest.Id.Value);

                if (dataModel == null)
                {
                    errorMessages.Add("Manifest not found.");
                    return null;
                }

                // Use the Mapper to update simple properties (Description, OperationType)
                _mapper.UpdateDataModel(dataModel, manifest);

                // --- Child Collection Management ---
                // 1. Find child entries to add
                var domainEntryIds = manifest.ManifestEntries.Select(e => e.Id.Value).ToHashSet();
                var dataModelEntryIds = dataModel.ManifestEntries.Select(e => e.Id).ToHashSet();
                
                var newEntryIds = domainEntryIds.Except(dataModelEntryIds);
                foreach (var newId in newEntryIds)
                {
                    var newDomainEntry = manifest.ManifestEntries.First(e => e.Id.Value == newId);
                    dataModel.ManifestEntries.Add(_entryMapper.ToDataModel(newDomainEntry));
                }
                
                // 2. Find child entries to remove
                var removedEntryIds = dataModelEntryIds.Except(domainEntryIds);
                foreach (var removedId in removedEntryIds)
                {
                    var entryToRemove = dataModel.ManifestEntries.First(e => e.Id == removedId);
                    _context.Set<ManifestEntryDataModel>().Remove(entryToRemove);
                }

                _context.Entry(dataModel).State = EntityState.Modified;
                
                await _context.SaveChangesAsync();

                return manifest;
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!await ManifestExistsAsync(manifest.Id))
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

        public async Task<bool> ManifestExistsAsync(Identifier id)
        {
            return await _context.Set<ManifestDataModel>().AnyAsync(e => e.Id == id.Value);
        }
        
        // Finds the last (highest) Manifest ID by sorting descending and taking the first.
        public async Task<Identifier> GetLastManifestIdAsync()
        {
            var lastIdString = await _context.Set<ManifestDataModel>()
                .OrderByDescending(m => m.Id) // Sorts "CMF0000002" before "CMF0000001"
                .Select(m => m.Id)
                .FirstOrDefaultAsync();
            
            if (lastIdString == null)
            {
                return null; // Table is empty
            }
            
            return new Identifier(lastIdString);
        }
    }
}