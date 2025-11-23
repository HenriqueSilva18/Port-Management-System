using DataModel.Model.Qualification;

namespace DataModel.Mapper.HumanResource
{
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using DataModel.Model.HumanResource;
    using Domain.Factory.HumanResource;
    using Domain.Model.HumanResource;
    using Domain.Model.Shared;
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

           
            if (!Enum.TryParse<CurrentStatus>(dm.CurrentStatus, true, out var status))
                status = CurrentStatus.Unavailable;

            var qualifications = (dm.Qualifications ?? Enumerable.Empty<DataModel.Model.Qualification.QualificationDataModel>())
                                    .Select(QualificationMapper.ToDomain)
                                    .Where(q => q != null)
                                    .ToList();

            var windows = dm.OperationalWindows?
                .Select(ow => new OperationalWindow(
                    (DayOfWeek)ow.DayOfWeek,
                    TimeSpan.FromMinutes(ow.StartMinutes),
                    TimeSpan.FromMinutes(ow.EndMinutes)))
                .ToList();

            return _staffFactory.Create(
                dm.MecanographicNumber,
                dm.Name,
                dm.Email,
                dm.Phone,
                status,
                qualifications!,
                windows
            );
        }

        public IEnumerable<StaffMember> ToDomainList(IEnumerable<StaffMemberDataModel> dms)
            => dms?.Select(ToDomain).Where(x => x != null)! ?? Enumerable.Empty<StaffMember>();

        // ------------------ DATA <- DOMAIN ------------------
        
        public StaffMemberDataModel ToDataModel(StaffMember domain)
        {
            return new StaffMemberDataModel
            {
                MecanographicNumber = domain.MecanographicNumber,
                Name = domain.Name,
                Email = domain.Email,
                Phone = domain.Phone,
                CurrentStatus = domain.CurrentStatus.ToString(),

                Qualifications = new List<QualificationDataModel>(),

                OperationalWindows = domain.OperationalWindows
                    .Select(ow => new StaffMemberOperationalWindowDataModel
                    {
                        StaffMecanographicNumber = domain.MecanographicNumber,
                        DayOfWeek = (int)ow.Day,
                        StartMinutes = (int)ow.Start.TotalMinutes,
                        EndMinutes = (int)ow.End.TotalMinutes
                    })
                    .ToList()
            };
        }



        // ------------------ UPDATE  ------------------
        public bool UpdateDataModel(StaffMemberDataModel dataModel, StaffMember domain)
        {
            if (dataModel == null) return false;

            dataModel.Name = domain.Name;
            dataModel.Email = domain.Email;
            dataModel.Phone = domain.Phone;
            dataModel.CurrentStatus = domain.CurrentStatus.ToString();

            dataModel.OperationalWindows = domain.OperationalWindows
                .Select(ow => new StaffMemberOperationalWindowDataModel
                {
                    StaffMecanographicNumber = domain.MecanographicNumber,
                    DayOfWeek = (int)ow.Day,
                    StartMinutes = (int)ow.Start.TotalMinutes,
                    EndMinutes = (int)ow.End.TotalMinutes
                })
                .ToList();
            
            
            
            return true;
        }
    }
}
