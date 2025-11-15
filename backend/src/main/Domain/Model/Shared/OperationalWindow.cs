namespace Domain.Model.Shared;

public class OperationalWindow
{
    public DayOfWeek Day { get; }
    public TimeSpan Start { get; }
    public TimeSpan End { get; }

    // EF Core
    private OperationalWindow() { }

    public OperationalWindow(DayOfWeek day, TimeSpan start, TimeSpan end)
    {
        if (start >= end)
            throw new ArgumentException("Start time must be before end time.");
            
        Day = day;
        Start = start;
        End = end;
    }

}
