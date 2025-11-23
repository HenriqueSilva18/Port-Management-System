/*using Domain.Model.Qualification;
using Domain.Model.Shared;
using Moq;
using System;
using Xunit;

namespace Domain.Tests.Qualification
{
    public class QualificationDomainTests
    {
        // Helper para criar Identificadores válidos
        private Identifier CreateValidIdentifier(string code = "QUA1234567")
        {
            return new Identifier(code);
        }

        // Helper para criar nomes válidos
        private string CreateValidName()
        {
            return "Marine Engineering";
        }

        // ===== TESTE 1: Criação com parâmetros válidos =====
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidIdentifier();
            var name = CreateValidName();

            // Act
            var qualification = new Model.Qualification.Qualification(id, name);

            // Assert
            Assert.NotNull(qualification);
            Assert.Equal(id, qualification.Code);
            Assert.Equal(name, qualification.Name);
        }

        // ===== TESTE 2: ID inválido (validação do VO) =====
        [Theory]
        [InlineData("")]
        [InlineData("  ")]
        [InlineData("QUA12")]
        [InlineData("INVALID")]
        [InlineData("QUA12345678901")]
        public void Constructor_WithInvalidIdentifier_ShouldThrowArgumentException(string invalidId)
        {
            // Act & Assert
            Assert.Throws<ArgumentException>(() => new Identifier(invalidId));
        }

        // ===== TESTE 3: Nome nulo, vazio ou em branco =====
        [Theory]
        [InlineData("")]
        [InlineData(" ")]
        [InlineData(null)]
        public void Constructor_WithNullOrEmptyName_ShouldThrowArgumentException(string? invalidName)
        {
            // Arrange
            var id = CreateValidIdentifier();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() => new Model.Qualification.Qualification(id, invalidName!));
            Assert.Contains("Name cannot be empty.", ex.Message);
        }

        // ===== TESTE 4: Nome demasiado curto ou palavra única =====
        [Theory]
        [InlineData("A")]
        [InlineData("Training")]
        public void Constructor_WithSingleWordOrTooShortName_ShouldThrowArgumentException(string invalidName)
        {
            // Arrange
            var id = CreateValidIdentifier();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() => new Model.Qualification.Qualification(id, invalidName));
            if (invalidName.Length < 2)
                Assert.Contains("Name must be between 2 and 150 characters.", ex.Message);
            else
                Assert.Contains("Name must contain at least two words.", ex.Message);
        }

        // ===== TESTE 5: Nome demasiado longo =====
        [Fact]
        public void Constructor_WithTooLongName_ShouldThrowArgumentException()
        {
            // Arrange
            var id = CreateValidIdentifier();
            string longName = new string('A', 151);

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() => new Model.Qualification.Qualification(id, longName));
            Assert.Contains("Name must be between 2 and 150 characters.", ex.Message);
        }

        // ===== TESTE 6: Trim automático do nome =====
        [Fact]
        public void Constructor_WithExtraSpaces_ShouldTrimName()
        {
            // Arrange
            var id = CreateValidIdentifier();
            var name = "  Truck Driver  ";

            // Act
            var qualification = new Model.Qualification.Qualification(id, name);

            // Assert
            Assert.Equal("Truck Driver", qualification.Name);
        }

        // ===== TESTE 7: Igualdade de Identificadores =====
        [Fact]
        public void Equals_WithSameIdentifierValue_ShouldReturnTrue()
        {
            // Arrange
            var id1 = new Identifier("QUA0000001");
            var id2 = new Identifier("QUA0000001");

            // Act & Assert
            Assert.True(id1.Equals(id2));
            Assert.True(id1 == id2);
        }

        // ===== TESTE 8: Inequality de Identificadores =====
        [Fact]
        public void Equals_WithDifferentIdentifierValue_ShouldReturnFalse()
        {
            // Arrange
            var id1 = new Identifier("QUA0000001");
            var id2 = new Identifier("QUA0000002");

            // Act & Assert
            Assert.False(id1.Equals(id2));
            Assert.True(id1 != id2);
        }
    }
}
*/