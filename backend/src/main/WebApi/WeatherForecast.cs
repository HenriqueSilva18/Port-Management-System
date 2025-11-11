namespace Domain;

public class WeatherForecast
{
    public DateOnly Date { get; set; }

    public int TemperatureC { get; set; }

    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);

    public string? Summary { get; set; }
    
    // Additional weather details
    public int Humidity { get; set; } // Percentage
    public double WindSpeed { get; set; } // km/h
    public string? WindDirection { get; set; } // N, NE, E, SE, S, SW, W, NW
    public int Pressure { get; set; } // hPa (hectopascals)
    public int Visibility { get; set; } // km
    public int UvIndex { get; set; } // 0-11+
}
