namespace Domain.Factory.HumanResource
{
    using Domain.Model.HumanResource;
    using System;
    using System.Collections.Generic;
    using Domain.Model.Qualification; 

    public class StaffMemberFactory : IStaffMemberFactory
    {
        public StaffMember Create(
            string mecanographicNumber, 
            string name, 
            string email, 
            string phone, 
            CurrentStatus currentStatus, 
            IEnumerable<Qualification> qualifications)
        {
            return new StaffMember(mecanographicNumber, name, email, phone, currentStatus, qualifications);
        }

        // Exemplo: O que a sua IStaffMemberFactory.Update DEVE fazer:
        public StaffMember Update(StaffMember staff, string name, string email, string phone, CurrentStatus status)
        {
            // A Factory chama o método da Entidade de Domínio
            staff.UpdateDetails(name, email, phone, status);
    
            // E DEVOLVE A MESMA ENTIDADE (que agora está modificada)
            return staff; 
        }
    }
}