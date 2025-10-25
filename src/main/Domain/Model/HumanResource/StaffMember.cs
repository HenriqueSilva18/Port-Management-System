namespace Domain.Model.HumanResource
{
    using Domain.Model.Qualification;
    using System;
    using System.Collections.Generic;
    using System.Linq;

    // A Entidade de Domínio deve ser responsável por seu estado e comportamento.
    public class StaffMember // Não precisa de interface se for um Aggregate Root simples
    {
        // ------------------ Propriedades de Identidade e Estado ------------------

        public string MecanographicNumber { get; private set; }
        public string Name { get; private set; }
        public string Email { get; private set; }
        public string Phone { get; private set; }
        
        // CORREÇÃO: Usar o Enum do Domínio no Agregado
        public CurrentStatus CurrentStatus { get; private set; } 

        // ------------------ Coleção e Navegação ------------------
        
        // Usar List<T> ou ISet<T> no Domínio é comum. O ISet é melhor para garantir a unicidade.
        private readonly ISet<Qualification> _qualifications = new HashSet<Qualification>();
        public IReadOnlyCollection<Qualification> Qualifications => _qualifications.ToList().AsReadOnly();

        // ------------------ Construtores ------------------
        
        // EF Core constructor (privado)
        private StaffMember() { } 

        public StaffMember(
            string mecanographicNumber,
            string name,
            string email,
            string phone,
            CurrentStatus currentStatus, 
            IEnumerable<Qualification> qualifications)
        {
            ValidateProperties(mecanographicNumber, name, email, phone);
            
            MecanographicNumber = mecanographicNumber.Trim();
            Name = name.Trim();
            Email = email.Trim();
            Phone = phone.Trim();
            CurrentStatus = currentStatus;
            
            // Adiciona a coleção, garantindo a unicidade
            if (qualifications != null)
            {
                foreach (var q in qualifications)
                {
                    _qualifications.Add(q);
                }
            }
        }

        // ------------------ Comportamento (Métodos) ------------------

        /// <summary>
        /// Atualiza as propriedades básicas do Staff Member.
        /// </summary>
        public void UpdateDetails(string name, string email, string phone, CurrentStatus status)
        {
            // Validações de atualização (podem ser mais leves)
            if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Name is required for update.");
            
            Name = name.Trim();
            Email = email.Trim();
            Phone = phone.Trim();
            CurrentStatus = status;
            // Validações mais complexas podem ser feitas aqui
        }

        /// <summary>
        /// Adiciona uma qualificação, garantindo que não seja duplicada.
        /// </summary>
        public bool AddQualification(Qualification qualification)
        {
            if (qualification == null) 
                return false;

            // O ISet impede a duplicação, mas verificamos pelo Code (chave)
            if (_qualifications.Any(q => q.Code.Value == qualification.Code.Value))
                return false;
            
            _qualifications.Add(qualification);
            return true;
        }

        /// <summary>
        /// Remove uma qualificação pelo seu código.
        /// </summary>
        public bool RemoveQualification(Qualification qualification)
        {
            if (qualification == null)
                return false;

            var qualificationToRemove = _qualifications
                .FirstOrDefault(q => q.Code.Value == qualification.Code.Value);

            if (qualificationToRemove != null)
            {
                return _qualifications.Remove(qualificationToRemove);
            }
            return false;
        }

        // ------------------ Validação ------------------
        
        private void ValidateProperties(string number, string name, string email, string phone)
        {
            if (string.IsNullOrWhiteSpace(number) || number.Length > 50)
                throw new ArgumentException("Mecanographic number must be non-empty and max 50 characters.");
            if (string.IsNullOrWhiteSpace(name) || name.Length > 150)
                throw new ArgumentException("Name must be non-empty and max 150 characters.");
            if (string.IsNullOrWhiteSpace(email) || email.Length > 150)
                throw new ArgumentException("Email must be non-empty and max 150 characters.");
            if (string.IsNullOrWhiteSpace(phone) || phone.Length > 50)
                throw new ArgumentException("Phone must be non-empty and max 50 characters.");
        }
        
        // ------------------ Igualdade (Agregado) ------------------

        // Igualdade baseada na chave primária (MecanographicNumber)
        public override bool Equals(object? obj)
        {
            if (obj is not StaffMember other)
                return false;
            return MecanographicNumber.Equals(other.MecanographicNumber, StringComparison.OrdinalIgnoreCase);
        }

        public override int GetHashCode() => MecanographicNumber.GetHashCode(StringComparison.OrdinalIgnoreCase);

        public static bool operator ==(StaffMember? left, StaffMember? right)
            => Equals(left, right);

        public static bool operator !=(StaffMember? left, StaffMember? right)
            => !Equals(left, right);
    }
}