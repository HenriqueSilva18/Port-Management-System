namespace Domain.IRepository.Dock; 

using Domain.Model.Dock;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Threading.Tasks;

public interface IDockRepository : IGenericRepository<Dock>
{
    // Obtém uma lista de todas as Docas.
    Task<IEnumerable<Dock>> GetDocksAsync();
        
    // Obtém uma Doca pelo seu ‘id’.
    Task<Dock> GetDockByIdAsync(Identifier id);
        
    // Adiciona uma nova Doca.
    Task<Dock> Add(Dock dock);
        
    // Atualiza uma Doca existente.
    Task<Dock> Update(Dock dock, List<string> errorMessages);
        
    // Verifica se uma Doca existe pelo seu ‘id’.
    Task<bool> DockExists(Identifier id);
}