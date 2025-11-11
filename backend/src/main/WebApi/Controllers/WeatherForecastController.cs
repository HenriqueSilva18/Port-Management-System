using Microsoft.AspNetCore.Mvc;

namespace Domain.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WeatherForecastController : ControllerBase
{
    // Athens, Greece typical weather conditions
    private static readonly string[] Summaries = new[]
    {
        "Clear", "Sunny", "Partly Cloudy", "Cloudy", "Windy", "Warm", "Hot", "Mild"
    };

    private readonly ILogger<WeatherForecastController> _logger;

    public WeatherForecastController(ILogger<WeatherForecastController> logger)
    {
        _logger = logger;
    }

    [HttpGet(Name = "GetWeatherForecast")]
    public ActionResult<WeatherForecast> Get()
    {
        // Simulate Athens, Greece weather (Mediterranean climate)
        // Summer: 25-35°C, Winter: 10-15°C, Spring/Fall: 15-25°C
        var month = DateTime.Now.Month;
        int minTemp, maxTemp;
        
        if (month >= 6 && month <= 8) // Summer
        {
            minTemp = 25;
            maxTemp = 35;
        }
        else if (month >= 12 || month <= 2) // Winter
        {
            minTemp = 10;
            maxTemp = 15;
        }
        else // Spring/Fall
        {
            minTemp = 15;
            maxTemp = 25;
        }

        var weather = new WeatherForecast
        {
            Date = DateOnly.FromDateTime(DateTime.Now),
            TemperatureC = Random.Shared.Next(minTemp, maxTemp),
            Summary = Summaries[Random.Shared.Next(Summaries.Length)],
            Humidity = Random.Shared.Next(40, 70), // Mediterranean typical humidity
            WindSpeed = Random.Shared.Next(5, 25), // km/h
            WindDirection = new[] { "N", "NE", "E", "SE", "S", "SW", "W", "NW" }[Random.Shared.Next(8)],
            Pressure = Random.Shared.Next(1010, 1025), // hPa - typical for Athens
            Visibility = Random.Shared.Next(8, 15), // km - usually good visibility
            UvIndex = month >= 5 && month <= 9 ? Random.Shared.Next(7, 11) : Random.Shared.Next(2, 6) // Higher in summer
        };

        return Ok(weather);
    }
}
