using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.Visualization;
using DataModel.Repository.Visualization;

namespace Application.Services.Visualization
{
    public class TextureService : ITextureService
    {
        private readonly ITextureRepository _textureRepository;

        public TextureService(ITextureRepository textureRepository)
        {
            _textureRepository = textureRepository;
        }

        public async Task<IEnumerable<TextureConfigDTO>> GetAllTextureConfigurationsAsync()
        {
            var textures = await _textureRepository.GetAllAsync();
            return textures.Select(t => new TextureConfigDTO
            {
                Id = t.Id,
                ObjectType = t.ObjectType,
                ObjectId = t.ObjectId,
                ColorMap = t.ColorMap,
                RoughnessMap = t.RoughnessMap,
                BumpMap = t.BumpMap,
                NormalMap = t.NormalMap,
                RepeatU = t.RepeatU,
                RepeatV = t.RepeatV,
                BaseColor = t.BaseColor,
                Metalness = t.Metalness,
                Roughness = t.Roughness
            });
        }

        public async Task<TextureConfigDTO?> GetTextureByObjectTypeAsync(string objectType, string? objectId = null)
        {
            var texture = await _textureRepository.GetByObjectTypeAndIdAsync(objectType, objectId);
            if (texture == null) return null;

            return new TextureConfigDTO
            {
                Id = texture.Id,
                ObjectType = texture.ObjectType,
                ObjectId = texture.ObjectId,
                ColorMap = texture.ColorMap,
                RoughnessMap = texture.RoughnessMap,
                BumpMap = texture.BumpMap,
                NormalMap = texture.NormalMap,
                RepeatU = texture.RepeatU,
                RepeatV = texture.RepeatV,
                BaseColor = texture.BaseColor,
                Metalness = texture.Metalness,
                Roughness = texture.Roughness
            };
        }
    }
}
