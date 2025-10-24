using Domain.Model.Qualification;
using Domain.Model.Shared;

namespace Domain.Factory.Qualification
{
    public class QualificationFactory : IQualificationFactory
    {
        public Model.Qualification.Qualification Create(Identifier code, string name)
        {
            // Domain validation is handled in the entity's constructor.
            return new Model.Qualification.Qualification(code, name);
        }
    }
}