/*using Domain.Model.HumanResource;
using Domain.Model.Qualification; 
using Domain.Model.Shared; // Contém Identifier Value Object
using Xunit;
using System.Collections.Generic;
using System;

namespace Domain.Tests.HumanResource
{
    // Corrigido o namespace para corresponder ao caminho do arquivo, se necessário: Domain.Tests.HumanResource
    public class StaffMemberDomainTests
    {
        // ---------------------------------------------------------------------
        // 0. SETUP: Constants and Value Objects
        // ---------------------------------------------------------------------

        private const string ValidNumberString = "ABC1234567";
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidPhone = "912345678"; // CORRIGIDO: Referência a ValidPhone
        private const CurrentStatus ValidStatus = CurrentStatus.Available;
        
        // Qualification Entities (usando Identifier para Code, conforme a dependência)
        // Se Qualification aceita 'Identifier', a string precisa ser encapsulada.
        private readonly Qualification _validQualification = new Qualification(new Identifier("OPE1234567"), "Senior Operator"); 
        private readonly Qualification _otherQualification = new Qualification(new Identifier("CRN9876543"), "Crane Certified");


        // ---------------------------------------------------------------------
        // 1. REGISTRATION TESTS (Constructor)
        // ---------------------------------------------------------------------

        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // O construtor deve aceitar strings conforme os erros de compilação sugeriram.
            var staffMember = new StaffMember(
                ValidNumberString, // Passa string
                ValidName, 
                ValidEmail, 
                ValidPhone, 
                ValidStatus, 
                new List<Qualification>()
            );

            // Assertions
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
        [InlineData("invalid-email")]
        [InlineData("missing@domain")]
        public void Constructor_WithInvalidEmail_ShouldThrowArgumentException(string invalidEmail)
        {
            // Failure Mode: Invalid Email Format
            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(ValidNumberString, ValidName, invalidEmail, ValidPhone, ValidStatus, new List<Qualification>())
            );

            Assert.Contains("Email must be in a valid format", ex.Message);
        }
        
        [Fact]
        public void Constructor_WithInvalidMecanographicIdFormat_ShouldThrowArgumentException()
        {
            // Se o construtor de StaffMember aceita string, ele deve validar internamente e lançar.
            // Se ele falhar ao criar o Identifier internamente, este teste deve passar.
            string invalidNumber = "abc1234567"; // Minúsculas, quebrando o padrão LLLNNNNNNN

            var ex = Assert.Throws<ArgumentException>(() =>
                new StaffMember(invalidNumber, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>())
            );

            // Assumimos que a exceção será lançada a partir da validação do Identifier dentro do construtor de StaffMember.
            Assert.Contains("Identifier with invalid format", ex.Message); 
        }

        // ---------------------------------------------------------------------
        // 2. EDITING TESTS (UpdateDetails)
        // ---------------------------------------------------------------------

        [Fact]
        public void UpdateDetails_WithValidParameters_ShouldUpdateAllMutableProperties()
        {
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, CurrentStatus.Available, new List<Qualification>());
            
            string newName = "Joana Nova";
            string newEmail = "joana.nova@port.com";
            CurrentStatus newStatus = CurrentStatus.OnLeave;
            string newPhone = "999999999"; 

            // Act
            // CORRIGIDO: Assumimos que a UpdateDetails aceita string para Phone, Name, Email e Enum para Status.
            // Assinatura: UpdateDetails(string name, string email, string phone, CurrentStatus status)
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
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>());
            string invalidEmail = "new.invalid.email";
            string validNewName = "New Name";
            string originalName = staffMember.Name;

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                staffMember.UpdateDetails(validNewName, invalidEmail, "999999999", CurrentStatus.OnLeave)
            );

            // Assert Failure and state check
            Assert.Contains("Email must be in a valid format", ex.Message);
            Assert.Equal(originalName, staffMember.Name);
            Assert.Equal(ValidEmail, staffMember.Email); 
        }

        // ---------------------------------------------------------------------
        // 3. QUALIFICATION MANAGEMENT TESTS
        // ---------------------------------------------------------------------

        [Fact]
        public void AddQualification_ShouldAddQualificationToList()
        {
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
            // Arrange
            var initialList = new List<Qualification> { _validQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            // Act
            bool result = staffMember.AddQualification(_validQualification);

            // Assert
            Assert.False(result);
            Assert.Single(staffMember.Qualifications);
        }

        [Fact]
        public void RemoveQualification_ShouldRemoveExistingQualification()
        {
            // Arrange
            var initialList = new List<Qualification> { _validQualification, _otherQualification };
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, initialList);

            // Act
            bool result = staffMember.RemoveQualification(_validQualification);

            // Assert
            Assert.True(result);
            Assert.DoesNotContain(_validQualification, staffMember.Qualifications);
            Assert.Single(staffMember.Qualifications); 
        }

        [Fact]
        public void RemoveQualification_ShouldReturnFalseIfQualificationDoesNotExist()
        {
            // Arrange
            var staffMember = new StaffMember(ValidNumberString, ValidName, ValidEmail, ValidPhone, ValidStatus, new List<Qualification>());

            // Act
            bool result = staffMember.RemoveQualification(_validQualification);

            // Assert
            Assert.False(result);
            Assert.Empty(staffMember.Qualifications); 
        }
    }
}*/