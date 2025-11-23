namespace Domain.Model.HumanResource
{
    using Qualification;
    using Shared;
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using System.Net.Mail;
    using System.Text.RegularExpressions;

    public class StaffMember
    {
        public string MecanographicNumber { get; private set; }
        public string Name { get; private set; }
        public string Email { get; private set; }
        public string Phone { get; private set; }

        public CurrentStatus CurrentStatus { get; private set; }

        private readonly ISet<Qualification> _qualifications = new HashSet<Qualification>();
        public IReadOnlyCollection<Qualification> Qualifications => _qualifications.ToList().AsReadOnly();

        private readonly List<OperationalWindow> _operationalWindows = new();
        public IReadOnlyCollection<OperationalWindow> OperationalWindows => _operationalWindows.AsReadOnly();

        private StaffMember() { }

        public StaffMember(
            string mecanographicNumber,
            string name,
            string email,
            string? phone,
            CurrentStatus currentStatus,
            IEnumerable<Qualification> qualifications,
            IEnumerable<OperationalWindow>? operationalWindows = null)
        {
            ValidateProperties(mecanographicNumber, name, email, phone);

            var id = new Identifier(mecanographicNumber.Trim());

            MecanographicNumber = id.Value;
            Name = name.Trim();
            Email = email.Trim();
            Phone = (phone ?? string.Empty).Trim();
            CurrentStatus = currentStatus;

            if (qualifications != null)
            {
                foreach (var q in qualifications)
                    _qualifications.Add(q);
            }

            _operationalWindows.Clear();
            if (operationalWindows != null)
            {
                foreach (var ow in operationalWindows)
                {
                    if (ow is null) continue;
                    _operationalWindows.Add(ow);
                }
            }
        }

        public virtual void UpdateDetails(string? name, string? email, string? phone, CurrentStatus status)
        {
            // Se email novo vier, valida. Se não vier, mantém o existente.
            if (!string.IsNullOrWhiteSpace(email))
            {
                ValidateEmail(email);
                Email = email.Trim();
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                Name = name.Trim();
            }
            // Phone pode ser omitido (opcional). Se vier, atualiza; senão mantém.
            if (phone != null)
            {
                var p = phone.Trim();
                if (p.Length > 50) throw new ArgumentException("Phone must be max 50 characters.");
                Phone = p;
            }

            CurrentStatus = status;
        }

        public virtual bool AddQualification(Qualification qualification)
        {
            if (qualification == null) return false;
            if (_qualifications.Any(q => q.Code.Value == qualification.Code.Value)) return false;

            _qualifications.Add(qualification);
            return true;
        }

        public virtual bool RemoveQualification(Qualification qualification)
        {
            if (qualification == null) return false;

            var toRemove = _qualifications.FirstOrDefault(q => q.Code.Value == qualification.Code.Value);
            if (toRemove != null) return _qualifications.Remove(toRemove);

            return false;
        }

        private void ValidateProperties(string number, string name, string email, string? phone)
        {
            // Identifier valida formato/comprimento do número
            new Identifier(number);

            if (string.IsNullOrWhiteSpace(name) || name.Length > 150)
                throw new ArgumentException("Name must not be null, empty, or just whitespace and max 150 characters.");

            if (string.IsNullOrWhiteSpace(email) || email.Length > 150)
                throw new ArgumentException("Email must be non-empty and max 150 characters.");

            ValidateEmail(email);

            // Phone é OPCIONAL, mas se vier tem limite
            if (!string.IsNullOrEmpty(phone) && phone.Length > 50)
                throw new ArgumentException("Phone must be max 50 characters.");
        }

        private void ValidateEmail(string email)
        {
            const string emailRegex = @"^[^@\s]+@[^@\s]+\.[^@\s]+$";
            if (!Regex.IsMatch(email, emailRegex))
                throw new ArgumentException("Email must be in a valid format (e.g., user@domain.com).", nameof(email));

            try { var addr = new MailAddress(email); if (addr.Address != email) throw new Exception(); }
            catch { throw new ArgumentException("Email must be in a valid format (e.g., user@domain.com).", nameof(email)); }
        }

        public void ClearQualifications() => _qualifications.Clear();
        public void ClearOperationalWindows() => _operationalWindows.Clear();

        public void AddOperationalWindow(OperationalWindow ow)
        {
            if (ow != null) _operationalWindows.Add(ow);
        }

        
        public override bool Equals(object? obj)
            => obj is StaffMember other &&
               MecanographicNumber.Equals(other.MecanographicNumber, StringComparison.OrdinalIgnoreCase);

        public override int GetHashCode() => MecanographicNumber.GetHashCode(StringComparison.OrdinalIgnoreCase);

        public static bool operator ==(StaffMember? left, StaffMember? right) => Equals(left, right);
        public static bool operator !=(StaffMember? left, StaffMember? right) => !Equals(left, right);
    }
}
