using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using System;
using Xunit;

namespace Domain.Tests.ShippingAgent
{
    public class RepresentativeDomainTests
    {
        // Teste de sucesso (Happy Path)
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
            // Chamamos o construtor que contém a lógica de negócio
            var rep = new Representative(name, citizenId, nationality, email, phone);

            // Assert
            // Verificamos que o objeto foi criado e as propriedades (Value Objects) estão corretas
            Assert.NotNull(rep);
            Assert.Equal(name, rep.Name);
            Assert.Equal(citizenId, rep.CitizenId.Value); // Compara o valor dentro do VO
            Assert.Equal(email, rep.Email.Value);
            Assert.Equal(phone, rep.Phone.Value);
        }

        // Teste de regra de negócio (Nome Inválido)
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("    ")]
        [InlineData("Nome Com 1 Numero")]
        [InlineData("UmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongo")] // > 100 chars
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Act & Assert
            // Verificamos que o construtor lança a exceção esperada
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative(invalidName, "123456", "Portuguese", "valid@email.com", "+351912345678")
            );

            // Verifica a mensagem de erro específica da classe de domínio
            Assert.Equal("name", ex.ParamName); // O construtor especifica o 'nameof(name)'
            Assert.Contains("Invalid Representative name", ex.Message);
        }

        // Teste de validação de Value Object (Email Inválido)
        [Theory]
        [InlineData("email-invalido")]
        [InlineData("email@invalido")]
        [InlineData("email@invalido.c")]
        public void Constructor_WithInvalidEmail_ShouldThrowArgumentException(string invalidEmail)
        {
            // Act & Assert
            // A exceção vem do construtor do VO 'Email'
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative("Nome Valido", "123456", "Portuguese", invalidEmail, "+351912345678")
            );

            Assert.Equal("value", ex.ParamName); // Nome do parâmetro no construtor do VO 'Email'
            Assert.Contains("Invalid email address format", ex.Message);
        }
        
        // Teste de validação de Value Object (CitizenId Inválido)
        [Fact]
        public void Constructor_WithInvalidCitizenId_ShouldThrowArgumentException()
        {
            // Act & Assert
            // A exceção vem do construtor do VO 'CitizenId' (max 30 chars)
            var ex = Assert.Throws<ArgumentException>(() =>
                new Representative("Nome Valido", "1234567890123456789012345678901", "Portuguese", "valid@email.com", "+351912345678")
            );
            
            Assert.Equal("value", ex.ParamName);
            Assert.Contains("must be max 30 characters", ex.Message);
        }

        // Teste do método UpdateContact (Happy Path)
        [Fact]
        public void UpdateContact_WithValidParameters_ShouldUpdateProperties()
        {
            // Arrange
            // Cria um objeto inicial válido
            var rep = new Representative("Nome Original", "123456", "Portuguese", "original@email.com", "+351911111111");
            string newEmail = "novo@email.com";
            string newPhone = "+351922222222";

            // Act
            // Chama o método de atualização
            bool result = rep.UpdateContact(newEmail, newPhone);

            // Assert
            // Verifica se o método retornou 'true' e se as propriedades foram atualizadas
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
            // Chama o método com um email inválido
            bool result = rep.UpdateContact("email-invalido", "+351922222222");

            // Assert
            // Verifica se o método retornou 'false' (apanhou a exceção internamente)
            Assert.False(result);
            // Verifica se as propriedades NÃO foram alteradas
            Assert.Equal(originalEmail, rep.Email.Value);
            Assert.Equal(originalPhone, rep.Phone.Value);
        }
    }
}