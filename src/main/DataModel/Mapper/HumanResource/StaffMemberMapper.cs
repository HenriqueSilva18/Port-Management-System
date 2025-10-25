namespace DataModel.Mapper.HumanResource
{
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using DataModel.Model.HumanResource;
    using DataModel.Model.Qualification;
    using Domain.Factory.HumanResource;
    using Domain.Model.HumanResource;
    using Domain.Model.Qualification;
    using DataModel.Mapper.Qualification;

    public class StaffMemberMapper
    {
        private readonly IStaffMemberFactory _staffFactory;
        // Se QualificationMapper for estático, esta instância não é necessária.
        // Contudo, mantemos a declaração e o construtor, por enquanto, e corrigimos as chamadas.
        private readonly QualificationMapper _qualificationMapper; 

        public StaffMemberMapper(IStaffMemberFactory staffFactory, QualificationMapper qualificationMapper)
        {
            _staffFactory = staffFactory;
            _qualificationMapper = qualificationMapper; // Variável mantida
        }

        // ------------------ Mapeamento para DOMAIN (Leitura) ------------------

        public StaffMember ToDomain(StaffMemberDataModel dm)
        {
            if (dm == null) return null;

            var qualifications = dm.Qualifications != null
                ? dm.Qualifications
                    // CORREÇÃO 1: Chamar o método estático usando o nome da CLASSE
                    .Select(qdm => QualificationMapper.ToDomain(qdm)) 
                    .Where(q => q != null)
                    .ToList() 
                : new List<Qualification>();
                
            // 2. Converte a string do DM para o Enum do Domínio
            if (!Enum.TryParse<CurrentStatus>(dm.CurrentStatus, true, out var status))
            {
                 status = CurrentStatus.Unavailable; 
            }

            return _staffFactory.Create( 
                dm.MecanographicNumber,
                dm.Name,
                dm.Email,
                dm.Phone,
                status, 
                qualifications
            );
        }

        public IEnumerable<StaffMember> ToDomainList(IEnumerable<StaffMemberDataModel> dms)
            => dms?.Select(ToDomain).Where(x => x != null).ToList() ?? Enumerable.Empty<StaffMember>();

        // ------------------ Mapeamento para DATAMODEL (Escrita) ------------------

        public StaffMemberDataModel ToDataModel(StaffMember domain)
        {
            if (domain == null) return null;

            var qDataModels = (domain.Qualifications ?? Enumerable.Empty<Qualification>())
                // CORREÇÃO 2: Chamar o método estático usando o nome da CLASSE
                .Select(dq => QualificationMapper.ToDataModel(dq)) 
                .Where(q => q != null)
                .ToList();

            return new StaffMemberDataModel
            {
                MecanographicNumber = domain.MecanographicNumber,
                Name = domain.Name,
                Email = domain.Email,
                Phone = domain.Phone,
                CurrentStatus = domain.CurrentStatus.ToString(),
                Qualifications = qDataModels
            };
        }

        // ------------------ Atualização do DATAMODEL (EF Core) ------------------

        public bool UpdateDataModel(StaffMemberDataModel dataModel, StaffMember domain)
        {
            if (dataModel == null || domain == null) return false;

            // Atualização de propriedades simples
            dataModel.Name = domain.Name;
            dataModel.Email = domain.Email;
            dataModel.Phone = domain.Phone;
            dataModel.CurrentStatus = domain.CurrentStatus.ToString();

            // Lógica de atualização da coleção Many-to-Many
            dataModel.Qualifications = (domain.Qualifications ?? Enumerable.Empty<Qualification>())
                .Select(q => new QualificationDataModel 
                { 
                    Code = q.Code.Value 
                }) 
                .ToList();

            return true;
        }
    }
}