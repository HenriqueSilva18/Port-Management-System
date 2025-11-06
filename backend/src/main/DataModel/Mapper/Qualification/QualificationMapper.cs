using DataModel.Model.Qualification;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Linq;

// Alias for Domain entity
using DomainQualification = Domain.Model.Qualification.Qualification;

namespace DataModel.Mapper.Qualification
{
    // Maps between Domain entities and DataModel entities.
    public class QualificationMapper
    {
        public static DomainQualification ToDomain(QualificationDataModel dataModel)
        {
            if (dataModel == null)
                return null;

            // Use the domain constructor to recreate the entity
            return new DomainQualification(
                new Identifier(dataModel.Code),
                dataModel.Name
            );
        }

        public static QualificationDataModel ToDataModel(DomainQualification domain)
        {
            if (domain == null)
                return null;

            return new QualificationDataModel
            {
                Code = domain.Code.Value,
                Name = domain.Name
            };
        }
        
        public static IEnumerable<DomainQualification> ToDomainList(IEnumerable<QualificationDataModel> dataModels)
        {
            return dataModels.Select(ToDomain);
        }
    }
}