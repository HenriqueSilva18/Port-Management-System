using System.Collections.Generic;
using System.Threading.Tasks;
using DataModel.Model.Visualization;

namespace DataModel.Repository.Visualization
{
    public interface ITextureRepository
    {
        Task<IEnumerable<TextureDataModel>> GetAllAsync();
        Task<TextureDataModel?> GetByIdAsync(int id);
        Task<TextureDataModel?> GetByObjectTypeAndIdAsync(string objectType, string? objectId);
    }
}
