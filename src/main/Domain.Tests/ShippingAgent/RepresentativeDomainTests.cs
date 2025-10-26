using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using System;
using Xunit;

namespace Domain.Tests.ShippingAgent
{
    public class RepresentativeDomainTests
    {
        
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            string name = "Joao Silva";
            string citizenId = "123456789";
            string nationality = "Portuguese";
            string email = "joao@silva.pt";
            string phone = "+351912345678";

            // Act
            
            var rep = new Representative(name, citizenId, nationality, email, phone);

            // Assert
            
            Assert.NotNull(rep);
            Assert.Equal(name, rep.Name);
            Assert.Equal(citizenId, rep.CitizenId.Value); 
            Assert.Equal(email, rep.Email.Value);
            Assert.Equal(phone, rep.Phone.Value);
        }

        
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("    ")]
        [InlineData("Nome Com 1 Numero")]
        [InlineData("UmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongo")] // > 100 chars
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Act & Assert
           
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative(invalidName, "123456", "Portuguese", "valid@email.com", "+351912345678")
            );

            
            Assert.Equal("name", ex.ParamName); 
            Assert.Contains("Invalid Representative name", ex.Message);
        }

        
        [Theory]
        [InlineData("email-invalido")]
        [InlineData("email@invalido")]
        [InlineData("email@invalido.c")]
        public void Constructor_WithInvalidEmail_ShouldThrowArgumentException(string invalidEmail)
        {
            // Act & Assert
            
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative("Nome Valido", "123456", "Portuguese", invalidEmail, "+351912345678")
            );

            Assert.Equal("value", ex.ParamName); 
            Assert.Contains("Invalid email address format", ex.Message);
        }
        
        
        [Fact]
        public void Constructor_WithInvalidCitizenId_ShouldThrowArgumentException()
        {
            // Act & Assert
            
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative("Nome Valido", "1234567890123456789012345678901", "Portuguese", "valid@email.com", "+351912345678")
            );
            
            Assert.Equal("value", ex.ParamName);
            Assert.Contains("must be max 30 characters", ex.Message);
        }

       
        [Fact]
        public void UpdateContact_WithValidParameters_ShouldUpdateProperties()
        {
            // Arrange
            
            var rep = new Representative("Nome Original", "123456", "Portuguese", "original@email.com", "+351911111111");
            string newEmail = "novo@email.com";
            string newPhone = "+351922222222";

            // Act
            
            bool result = rep.UpdateContact(newEmail, newPhone);

            // Assert
            
            Assert.True(result);
            Assert.Equal(newEmail, rep.Email.Value);
            Assert.Equal(newPhone, rep.Phone.Value);
        }

        // Teste do método UpdateContact (Falha)
        [Fact]
        public void UpdateContact_WithInvalidEmail_ShouldReturnFalseAndNotUpdate()
        {
            // Arrange
            string originalEmail = "original@email.com";
            string originalPhone = "+351911111111";
            var rep = new Representative("Nome Original", "123456", "Portuguese", originalEmail, originalPhone);

            // Act
           
            bool result = rep.UpdateContact("email-invalido", "+351922222222");

            // Assert
            
            Assert.False(result);
            
            Assert.Equal(originalEmail, rep.Email.Value);
            Assert.Equal(originalPhone, rep.Phone.Value);
        }
    }
}