namespace Domain.Factory.HumanResource
{
    using Domain.Model.HumanResource;
    using System.Collections.Generic;
    using Domain.Model.Qualification; 

    public interface IStaffMemberFactory
    {
        
        StaffMember Create(
            string mecanographicNumber,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus,
            
            IEnumerable<Qualification> qualifications); 

        
        StaffMember Update(
            StaffMember existingStaff,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus);
    }
}