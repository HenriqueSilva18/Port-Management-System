using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.Visualization;

namespace Application.Services.Visualization
{
    public interface ITextureService
    {
        Task<IEnumerable<TextureConfigDTO>> GetAllTextureConfigurationsAsync();
        Task<TextureConfigDTO?> GetTextureByObjectTypeAsync(string objectType, string? objectId = null);
    }
}
