using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Model.Visualization;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.Visualization
{
    public class TextureRepository : ITextureRepository
    {
        private readonly PiraeusPortContext _context;

        public TextureRepository(PiraeusPortContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<TextureDataModel>> GetAllAsync()
        {
            return await _context.Textures.ToListAsync();
        }

        public async Task<TextureDataModel?> GetByIdAsync(int id)
        {
            return await _context.Textures.FindAsync(id);
        }

        public async Task<TextureDataModel?> GetByObjectTypeAndIdAsync(string objectType, string? objectId)
        {
            return await _context.Textures
                .FirstOrDefaultAsync(t => t.ObjectType == objectType && 
                    (objectId == null ? t.ObjectId == null : t.ObjectId == objectId));
        }
    }
}
