using System;
using Domain.Model.Shared;

namespace Application.Utils
{
    // A static helper class for generating sequential identifiers.
    public static class IdentifierUtils
    {
        // Helper to calculate the next sequential ID.
        public static string GenerateNextId(string prefix, string lastIdValue, string defaultId, int increment = 0)
        {
            // If no ID exists, return the default, incremented if needed.
            if (string.IsNullOrEmpty(lastIdValue))
            {
                // If we are incrementing, start from the default ID.
                if (increment > 0)
                {
                    lastIdValue = defaultId;
                }
                else
                {
                    return defaultId;
                }
            }

            try
            {
                // Get the numeric part (e.g., "0000001")
                string numberPart = lastIdValue.Substring(prefix.Length);
                
                // Parse, add 1 (base increment) + the loop increment
                int nextNumber = int.Parse(numberPart) + 1 + increment;
                
                // "D7" formats the number with leading zeros up to 7 digits (e.g., 2 -> "0000002")
                return prefix + nextNumber.ToString("D7");
            }
            catch (Exception ex)
            {
                // Fallback in case of a parsing error
                throw new InvalidOperationException($"Could not generate next ID from prefix {prefix} and lastId {lastIdValue}", ex);
            }
        }
    }
}