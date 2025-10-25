using Domain.Model.HumanResource;
using Domain.Model.Qualification; 
using Domain.Model.Shared; // Contains Identifier Value Object

namespace Domain.Tests.HumanResource
{
    public class StaffMemberDomainTests
    {
        // ---------------------------------------------------------------------
        // 0. SETUP: Constants and Value Objects
        // ---------------------------------------------------------------------

        private const string ValidNumberString = "ABC1234567"; // Valid according to Regex (LLLNNNNNNN)
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidPhone = "912345678";
        private const CurrentStatus ValidStatus = CurrentStatus.Available;
        
        // Qualification Entities (using Identifier for Code, and Name with at least two words)
        private readonly Qualification _validQualification = new Qualification(new Identifier("OPE1234567"), "Senior Operator"); 
        private readonly Qualification _otherQualification = new Qualification(new Identifier("CRN9876543"), "Crane Certified");


        // ---------------------------------------------------------------------
        // 1. REGISTRATION TESTS (Constructor) - US2.2.11 - Create
        // ---------------------------------------------------------------------

        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Happy Path Test
            var staffMember = new StaffMember(
                ValidNumberString, 
                ValidName, 
                ValidEmail, 
                ValidPhone, 
                ValidStatus, 
                new List<Qualification>()
            );

            // Assertions cover all initial state properties
            Assert.NotNull(staffMember);
            Assert.Equal(ValidNumberString, staffMember.MecanographicNumber); 
            Assert.Equal(ValidName, staffMember.Name); 
            Assert.Equal(ValidEmail, staffMember.Email);
            Assert.Equal(ValidPhone, staffMember.Phone);
            Assert.Equal(ValidStatus, staffMember.CurrentStatus);
            Assert.Empty(staffMember.Qualifications);
        }

        // ---------------------------------------------------------------------
        // 1.1 Critical Validation Tests (Registration)
        // ---------------------------------------------------------------------

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")] 
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string? invalidName)
        {
            // Failure Mode: Invalid Name
            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(ValidNumberString, invalidName!, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>())
            );

            Assert.Contains("Name must not be null, empty, or just whitespace", ex.Message);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("invalid-email")]
        [InlineData("missing@domain")]
        public void Constructor_WithInvalidEmail_ShouldThrowArgumentException(string? invalidEmail)
        {
            // Failure Mode: Invalid Email Format
            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(ValidNumberString, ValidName, invalidEmail!, ValidPhone, ValidStatus, new List<Qualification>())
            );

            Assert.Contains("Email must be in a valid format", ex.Message);
        }
        
        [Fact]
        public void Constructor_WithInvalidMecanographicIdFormat_ShouldThrowArgumentException()
        {
            // Failure Mode: Invalid Identifier Format (Tests the underlying VO validation)
            var ex = Assert.Throws<ArgumentException>(() =>
                new Identifier("abc1234567") 
            );

            Assert.Contains("Identifier with invalid format", ex.Message); // Assuming the exception message is in Portuguese
        }

        // ---------------------------------------------------------------------
        // 2. EDITING TESTS (UpdateDetails) - US2.2.11 - Update
        // ---------------------------------------------------------------------

        [Fact]
        public void UpdateDetails_WithValidParameters_ShouldUpdateAllMutableProperties()
        {
            // Happy Path: Update all fields
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, CurrentStatus.Available, new List<Qualification>());
            
            string newName = "Joana Nova";
            string newEmail = "joana.nova@port.com";
            CurrentStatus newStatus = CurrentStatus.OnLeave;
            string newPhone = "999999999"; 

            // Act
            staffMember.UpdateDetails(newName, newEmail, newPhone, newStatus); 

            // Assert
            Assert.Equal(newName, staffMember.Name);
            Assert.Equal(newEmail, staffMember.Email);
            Assert.Equal(newStatus, staffMember.CurrentStatus);
            Assert.Equal(newPhone, staffMember.Phone);
        }
        
        [Fact]
        public void UpdateDetails_ShouldPreserveMecanographicIdImmutability()
        {
            // Immutability Check: ID must not change
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, CurrentStatus.Available, new List<Qualification>());

            // Act
            staffMember.UpdateDetails("Temp Name", "temp@port.com", "111111111", CurrentStatus.Training); 

            // Assert
            Assert.Equal(ValidNumberString, staffMember.MecanographicNumber); 
        }

        [Fact]
        public void UpdateDetails_WithInvalidEmail_ShouldThrowArgumentExceptionAndNotUpdate()
        {
            // Failure Mode: Invalid Email format during update
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>());
            string invalidEmail = "new.invalid.email";
            string validNewName = "New Name";
            string originalName = staffMember.Name;

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                staffMember.UpdateDetails(validNewName, invalidEmail, "999999999", CurrentStatus.OnLeave)
            );

            // Assert Failure and state check (ensure no changes were applied)
            Assert.Contains("Email must be in a valid format", ex.Message);
            Assert.Equal(originalName, staffMember.Name); // Name should not have been updated
            Assert.Equal(ValidEmail, staffMember.Email); // Email remains original
        }

        // ---------------------------------------------------------------------
        // 3. QUALIFICATION MANAGEMENT TESTS
        // ---------------------------------------------------------------------

        [Fact]
        public void AddQualification_ShouldAddQualificationToList()
        {
            // Happy Path: Add qualification
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>());

            // Act
            bool result = staffMember.AddQualification(_validQualification);

            // Assert
            Assert.True(result);
            Assert.Contains(_validQualification, staffMember.Qualifications);
        }

        [Fact]
        public void AddQualification_ShouldReturnFalseIfQualificationAlreadyExists()
        {
            // Failure Mode: Prevent duplicates
            // Arrange
            var initialList = new List<Qualification> { _validQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            // Act
            bool result = staffMember.AddQualification(_validQualification); // Try to add again

            // Assert
            Assert.False(result);
            Assert.Single(staffMember.Qualifications); // List size should remain 1
        }

        [Fact]
        public void RemoveQualification_ShouldRemoveExistingQualification()
        {
            // Happy Path: Remove existing
            // Arrange
            var initialList = new List<Qualification> { _validQualification, _otherQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            // Act
            bool result = staffMember.RemoveQualification(_validQualification);

            // Assert
            Assert.True(result);
            Assert.DoesNotContain(_validQualification, staffMember.Qualifications);
            Assert.Single(staffMember.Qualifications); // Only _otherQualification remains
        }

        [Fact]
        public void RemoveQualification_ShouldReturnFalseIfQualificationDoesNotExist()
        {
            // Failure Mode: Remove non-existent qualification
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>());

            // Act
            bool result = staffMember.RemoveQualification(_validQualification); // List is empty

            // Assert
            Assert.False(result);
            Assert.Empty(staffMember.Qualifications); 
        }
    }
}