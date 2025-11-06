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

        
        public StaffMember Update(StaffMember staff, string name, string email, string phone, CurrentStatus status)
        {
           
            staff.UpdateDetails(name, email, phone, status);
    
            
            return staff; 
        }
    }
}