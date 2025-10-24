namespace Domain.Factory.HumanResource
{
    using Domain.Model.HumanResource;
    using System.Collections.Generic;
    using Domain.Model.Qualification; // <--- CORREÇÃO: Adicionado o using para Qualification

    public interface IStaffMemberFactory
    {
        /// <summary>
        /// Cria uma nova instância da Entidade/Agregado StaffMember.
        /// </summary>
        StaffMember Create(
            string mecanographicNumber,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus,
            // O compilador agora resolve Qualification corretamente
            IEnumerable<Qualification> qualifications); 

        /// <summary>
        /// Cria uma nova instância de StaffMember baseada em uma existente, com propriedades atualizadas.
        /// Usado para lógica de atualização imutável no Domínio.
        /// </summary>
        StaffMember Update(
            StaffMember existingStaff,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus);
    }
}