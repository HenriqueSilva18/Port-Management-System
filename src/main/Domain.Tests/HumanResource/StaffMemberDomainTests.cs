using Domain.Model.HumanResource;
using Domain.Model.Qualification; 
using Domain.Model.Shared;
using Xunit;
using System.Collections.Generic;
using System;
using System.Linq;

namespace Domain.Tests.HumanResource
{
    public class StaffMemberDomainTests
    {
        private const string ValidNumberString = "ABC1234567";
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidPhone = "912345678"; 
        private const CurrentStatus ValidStatus = CurrentStatus.Available;
        
        private readonly Model.Qualification.Qualification _validQualification = new Model.Qualification.Qualification(new Identifier("OPE1234567"), "Senior Operator"); 
        private readonly Model.Qualification.Qualification _otherQualification = new Model.Qualification.Qualification(new Identifier("CRN9876543"), "Crane Certified");

        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            var staffMember = new StaffMember(
                ValidNumberString, 
                ValidName, 
                ValidEmail, 
                ValidPhone, 
                ValidStatus, 
                new List<Model.Qualification.Qualification>()
            );

            Assert.NotNull(staffMember);
            Assert.Equal(ValidNumberString, staffMember.MecanographicNumber); 
            Assert.Equal(ValidName, staffMember.Name); 
            Assert.Equal(ValidEmail, staffMember.Email);
            Assert.Equal(ValidPhone, staffMember.Phone);
            Assert.Equal(ValidStatus, staffMember.CurrentStatus);
            Assert.Empty(staffMember.Qualifications);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")] 
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string? invalidName)
        {
            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(ValidNumberString, invalidName!, ValidEmail, ValidPhone, ValidStatus, new List<Model.Qualification.Qualification>())
            );

            Assert.Contains("Name must not be null, empty, or just whitespace", ex.Message);
        }

        [Theory]
        [InlineData("invalid-email")]
        [InlineData("missing@domain")]
        public void Constructor_WithInvalidEmail_ShouldThrowArgumentException(string invalidEmail)
        {
            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(ValidNumberString, ValidName, invalidEmail, ValidPhone, ValidStatus, new List<Model.Qualification.Qualification>())
            );

            Assert.Contains("Email must be in a valid format", ex.Message);
        }
        
        [Fact]
        public void Constructor_WithInvalidMecanographicIdFormat_ShouldThrowArgumentException()
        {
            string invalidNumber = "abc1234567"; 

            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(invalidNumber, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Model.Qualification.Qualification>())
            );

            Assert.Contains("Identificador com formato inválido", ex.Message); 
        }

        [Fact]
        public void UpdateDetails_WithValidParameters_ShouldUpdateAllMutableProperties()
        {
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, CurrentStatus.Available, new List<Model.Qualification.Qualification>());
            
            string newName = "Joana Nova";
            string newEmail = "joana.nova@port.com";
            CurrentStatus newStatus = CurrentStatus.OnLeave;
            string newPhone = "999999999"; 

            staffMember.UpdateDetails(newName, newEmail, newPhone, newStatus); 

            Assert.Equal(newName, staffMember.Name);
            Assert.Equal(newEmail, staffMember.Email);
            Assert.Equal(newStatus, staffMember.CurrentStatus);
            Assert.Equal(newPhone, staffMember.Phone);
        }
        
        [Fact]
        public void UpdateDetails_ShouldPreserveMecanographicIdImmutability()
        {
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, CurrentStatus.Available, new List<Model.Qualification.Qualification>());

            staffMember.UpdateDetails("Temp Name", "temp@port.com", "111111111", CurrentStatus.Training); 

            Assert.Equal(ValidNumberString, staffMember.MecanographicNumber); 
        }

        [Fact]
        public void AddQualification_ShouldAddQualificationToList()
        {
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Model.Qualification.Qualification>());

            bool result = staffMember.AddQualification(_validQualification);

            Assert.True(result);
            Assert.Contains(_validQualification, staffMember.Qualifications);
        }

        [Fact]
        public void AddQualification_ShouldReturnFalseIfQualificationAlreadyExists()
        {
            var initialList = new List<Model.Qualification.Qualification> { _validQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            bool result = staffMember.AddQualification(_validQualification);

            Assert.False(result);
            Assert.Single(staffMember.Qualifications);
        }

        [Fact]
        public void RemoveQualification_ShouldRemoveExistingQualification()
        {
            var initialList = new List<Model.Qualification.Qualification> { _validQualification, _otherQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            bool result = staffMember.RemoveQualification(_validQualification);

            Assert.True(result);
            Assert.DoesNotContain(_validQualification, staffMember.Qualifications);
            Assert.Single(staffMember.Qualifications); 
        }

        [Fact]
        public void RemoveQualification_ShouldReturnFalseIfQualificationDoesNotExist()
        {
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Model.Qualification.Qualification>());

            bool result = staffMember.RemoveQualification(_validQualification);

            Assert.False(result);
            Assert.Empty(staffMember.Qualifications); 
        }
    }
}