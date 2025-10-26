namespace DataModel.Mapper.HumanResource
{
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using DataModel.Model.HumanResource;
    using Domain.Factory.HumanResource;
    using Domain.Model.HumanResource;
    using DataModel.Mapper.Qualification;

    public class StaffMemberMapper
    {
        private readonly IStaffMemberFactory _staffFactory;

        public StaffMemberMapper(IStaffMemberFactory staffFactory)
        {
            _staffFactory = staffFactory;
        }

        // ------------------ DOMAIN <- DATA ------------------
        public StaffMember? ToDomain(StaffMemberDataModel? dm)
        {
            if (dm == null) return null;

            // Converte string para enum com fallback seguro
            if (!Enum.TryParse<CurrentStatus>(dm.CurrentStatus, true, out var status))
                status = CurrentStatus.Unavailable;

            var qualifications = (dm.Qualifications ?? Enumerable.Empty<DataModel.Model.Qualification.QualificationDataModel>())
                                    .Select(QualificationMapper.ToDomain)
                                    .Where(q => q != null)
                                    .ToList();

            return _staffFactory.Create(
                dm.MecanographicNumber,
                dm.Name,
                dm.Email,
                dm.Phone,
                status,
                qualifications!
            );
        }

        public IEnumerable<StaffMember> ToDomainList(IEnumerable<StaffMemberDataModel> dms)
            => dms?.Select(ToDomain).Where(x => x != null)! ?? Enumerable.Empty<StaffMember>();

        // ------------------ DATA <- DOMAIN ------------------
        // Para 'create': devolve o DM com propriedades escalares; a coleção M-M será tratada no repositório.
        public StaffMemberDataModel ToDataModel(StaffMember domain)
        {
            return new StaffMemberDataModel
            {
                MecanographicNumber = domain.MecanographicNumber,
                Name = domain.Name,
                Email = domain.Email,
                Phone = domain.Phone,
                CurrentStatus = domain.CurrentStatus.ToString(),
                // IMPORTANTE: NÃO preencher Qualifications aqui com "new QualificationDataModel"
                // A ligação M-M é feita no repositório usando entidades já existentes.
            };
        }

        // ------------------ UPDATE (escalares) ------------------
        public bool UpdateDataModel(StaffMemberDataModel dataModel, StaffMember domain)
        {
            if (dataModel == null) return false;

            dataModel.Name = domain.Name;
            dataModel.Email = domain.Email;
            dataModel.Phone = domain.Phone;
            dataModel.CurrentStatus = domain.CurrentStatus.ToString();

            // NUNCA mexer na coleção M-M aqui. Isso é responsabilidade do repositório.
            return true;
        }
    }
}
