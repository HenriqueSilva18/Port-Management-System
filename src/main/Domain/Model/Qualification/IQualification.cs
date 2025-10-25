using Domain.Model.Shared;

namespace Domain.Model.Qualification
{
    // Interface for the Qualification aggregate root.
    public interface IQualification
    {
        // The 'Code' is the unique identifier (PK).
        Identifier Code { get; }

        // The 'Name' must be unique.
        string Name { get; }

        // Updates the name of the qualification.
        bool UpdateName(string name);
    }
}