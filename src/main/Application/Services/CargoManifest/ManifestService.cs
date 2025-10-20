namespace Application.Services.CargoManifest
{
    using Application.DTO.CargoManifest;
    using Domain.IRepository.CargoManifest;
    using Domain.Factory.CargoManifest;
    using Domain.Model.CargoManifest;
    using Domain.Model.Shared;
    using System;
    using System.Collections.Generic;
    using System.Threading.Tasks;
    using Application.Utils;
    
    // Implementation of the IManifestService.
    public class ManifestService : IManifestService
    {
        private readonly IManifestRepository _manifestRepository;
        private readonly IManifestEntryRepository _manifestEntryRepository;
        private readonly IManifestFactory _manifestFactory;
        private readonly IManifestEntryFactory _manifestEntryFactory;

        public ManifestService(
            IManifestRepository manifestRepository, 
            IManifestEntryRepository manifestEntryRepository,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory)
        {
            _manifestRepository = manifestRepository ?? throw new ArgumentNullException(nameof(manifestRepository));
            _manifestEntryRepository = manifestEntryRepository ?? throw new ArgumentNullException(nameof(manifestEntryRepository));
            _manifestFactory = manifestFactory ?? throw new ArgumentNullException(nameof(manifestFactory));
            _manifestEntryFactory = manifestEntryFactory ?? throw new ArgumentNullException(nameof(manifestEntryFactory));
        }

        public async Task<IEnumerable<ManifestDTO>> GetAllAsync()
        {
            IEnumerable<Manifest> manifests = await _manifestRepository.GetAllAsync();
            return ManifestDTO.ToDTO(manifests);
        }

        public async Task<ManifestDTO> GetByIdAsync(string manifestId)
        {
            try
            {
                Identifier id = new Identifier(manifestId);
                Manifest manifest = await _manifestRepository.GetByIdAsync(id);

                if (manifest != null)
                {
                    return ManifestDTO.ToDTO(manifest);
                }
                return null;
            }
            catch (Exception)
            {
                // Log exception (e.g., invalid Identifier format)
                return null;
            }
        }

        public async Task<IEnumerable<ManifestDTO>> GetByNotificationIdAsync(string notificationId)
        {
            try
            {
                Identifier id = new Identifier(notificationId);
                IEnumerable<Manifest> manifests = await _manifestRepository.GetByNotificationIdAsync(id);
                return ManifestDTO.ToDTO(manifests);
            }
            catch (Exception)
            {
                // Log exception
                return new List<ManifestDTO>();
            }
        }
        
        // Adds a new Manifest aggregate root, including its child entries.
        public async Task<ManifestDTO> AddManifestAsync(ManifestDTO manifestDTO, List<string> errorMessages)
        {
            try
            {
                // 1. Generate Parent Id
                var lastManifestId = await _manifestRepository.GetLastManifestIdAsync();
                string newManifestIdValue = IdentifierUtils.GenerateNextId("CMF", lastManifestId?.Value, "CMF0000001");

                // 2. Use the Factory to create the domain object (PARENT)
                Manifest manifest = _manifestFactory.NewManifest(
                    newManifestIdValue,
                    manifestDTO.NotificationId,
                    manifestDTO.Description,
                    manifestDTO.OperationType
                );
                
                // 3. Loop through child DTOs and add them to the parent
                var lastEntryId = await _manifestEntryRepository.GetLastManifestEntryIdAsync();
                int entryCounter = 0;
                
                foreach (var entryDTO in manifestDTO.ManifestEntries)
                {
                    // 3a. Generate Child Id
                    string newEntryIdValue = IdentifierUtils.GenerateNextId("MFE", lastEntryId?.Value, "MFE0000001", entryCounter);
                    
                    // 3b. Use the Entry Factory to create the child domain object
                    ManifestEntry newEntry = _manifestEntryFactory.NewManifestEntry(
                        newEntryIdValue,
                        manifest.Id.Value,
                        entryDTO.Description,
                        entryDTO.ContainerISO,
                        entryDTO.CargoType,
                        entryDTO.Bay,
                        entryDTO.Row,
                        entryDTO.Tier
                    );
                    
                    // 3c. Add the child to the parent
                    manifest.AddManifestEntry(newEntry);
                    
                    // 3d. Update counters for the next loop
                    lastEntryId = new Identifier(newEntryIdValue);
                    entryCounter++;
                }

                // 4. Add to repository
                Manifest manifestSaved = await _manifestRepository.Add(manifest);

                // 5. Convert to DTO and return
                return ManifestDTO.ToDTO(manifestSaved);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }
        
        // Adds a new ManifestEntry to an existing Manifest aggregate.
        public async Task<ManifestDTO> AddEntryToManifestAsync(string manifestId, ManifestEntryDTO entryDTO, List<string> errorMessages)
        {
            try
            {
                // 1. Get the aggregate root
                Identifier parentId = new Identifier(manifestId);
                Manifest manifest = await _manifestRepository.GetByIdAsync(parentId);

                if (manifest == null)
                {
                    errorMessages.Add("Manifest (parent) not found.");
                    return null;
                }
                
                // 2. Use the Entry Factory to create the child domain object
                if (entryDTO.ManifestId != manifestId)
                {
                    errorMessages.Add("Manifest ID mismatch. The entry's ManifestId does not match the parent manifest.");
                    return null;
                }
                
                ManifestEntry newEntry = _manifestEntryFactory.NewManifestEntry(
                    entryDTO.Id,
                    entryDTO.ManifestId,
                    entryDTO.Description,
                    entryDTO.ContainerISO,
                    entryDTO.CargoType,
                    entryDTO.Bay,
                    entryDTO.Row,
                    entryDTO.Tier
                );
                
                // 3. Add child to aggregate root (enforces domain rules)
                manifest.AddManifestEntry(newEntry);
                
                // 4. Update the aggregate in the repository
                Manifest updatedManifest = await _manifestRepository.Update(manifest, errorMessages);
                
                if (updatedManifest == null)
                {
                    // Update method failed, errorMessages should be populated
                    return null;
                }
                
                // 5. Return the updated aggregate DTO
                return ManifestDTO.ToDTO(updatedManifest);
            }
            catch (Exception ex)
            {
                // Catches validation errors or domain rule violations (e.g., duplicate position)
                errorMessages.Add(ex.Message);
                return null;
            }
        }
    }
}