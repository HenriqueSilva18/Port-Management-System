using Domain.Model.Qualification;
using Domain.Model.Shared;

namespace Domain.Factory.Qualification
{
    public interface IQualificationFactory
    {
        // Creates a new Qualification instance.
        Model.Qualification.Qualification Create(Identifier code, string name);
    }
}