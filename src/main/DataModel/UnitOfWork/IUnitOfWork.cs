using Domain.IRepository;
using Domain.IRepository.StorageArea;

namespace DataModel.UnitOfWork;

public interface IUnitOfWork : IDisposable
{
    IGenericRepository Generic { get; }
    IColaboratorRepository ColaboratorRepository { get; }
    IStorageAreaRepository StorageAreaRepository { get; }

    Task<int> CompleteAsync();
}