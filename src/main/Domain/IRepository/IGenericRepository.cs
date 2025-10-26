using System.Linq.Expressions;
using System.Threading.Tasks;

namespace Domain.IRepository
{
    // ----------------------------------------------------------------------
    // IGenericRepository<T> (SÍNCRONO)
    // Corresponde à classe DataModel.Repository.GenericRepository<T>
    // ----------------------------------------------------------------------
    public interface IGenericRepository<T> where T : class
    {
        // LEITURA SÍNCRONA
        T? GetById(int id);
        T? GetById(string id);
        T? GetById(Guid id);
        IEnumerable<T> GetAll();
        IEnumerable<T> Find(Expression<Func<T, bool>> expression);
        
        // ESCRITA SÍNCRONA
        void Add(T entity);
        void AddRange(IEnumerable<T> entities);
        void Remove(T entity);
        void RemoveRange(IEnumerable<T> entities);
        void Update(T entity);
    }

    // ----------------------------------------------------------------------
    // IGenericRepository (NÃO GENÉRICO, ASSÍNCRONO)
    // Corresponde à classe DataModel.Repository.GenericRepository
    // ----------------------------------------------------------------------
    public interface IGenericRepository
    {
        // LEITURA ASSÍNCRONA
        Task<T?> GetByIdAsync<T>(int id) where T : class;
        Task<T?> GetByIdAsync<T>(Guid id) where T : class;
        Task<IEnumerable<T>> GetAllAsync<T>() where T : class;
        Task<IEnumerable<T>> FindAsync<T>(Expression<Func<T, bool>> expression) where T : class;
        
        // ESCRITA ASSÍNCRONA/SÍNCRONA
        Task AddAsync<T>(T entity) where T : class;
        Task AddRangeAsync<T>(IEnumerable<T> entities) where T : class;
        void Remove<T>(T entity) where T : class;
        
        // CORRIGIDO: Deve aceitar IEnumerable<T> para corresponder à implementação do DataModel
        void RemoveRange<T>(IEnumerable<T> entities) where T : class; 
        
        // NOTA: O método Update<T> está ausente aqui, pois a sua implementação DataModel.Repository.GenericRepository
        // (não genérica) não o implementa explicitamente.
    }
}
