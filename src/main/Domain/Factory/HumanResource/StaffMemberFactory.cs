namespace Domain.Factory.HumanResource
{
    using Domain.Model.HumanResource;
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using Domain.Model.Qualification; // <--- CORREÇÃO: Adicionado o using para Qualification

    public class StaffMemberFactory : IStaffMemberFactory
    {
        public StaffMember Create(
            string mecanographicNumber, 
            string name, 
            string email, 
            string phone, 
            CurrentStatus currentStatus, 
            // O compilador agora resolve Qualification corretamente
            IEnumerable<Qualification> qualifications)
        {
            return new StaffMember(mecanographicNumber, name, email, phone, currentStatus, qualifications);
        }

        public StaffMember Update(
            StaffMember existingStaff,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus)
        {
            if (existingStaff == null)
            {
                throw new ArgumentNullException(nameof(existingStaff), "The staff member entity to update cannot be null.");
            }
            
            return new StaffMember(
                existingStaff.MecanographicNumber,
                name,
                email,
                phone,
                currentStatus,
                existingStaff.Qualifications
            );
        }
    }
}