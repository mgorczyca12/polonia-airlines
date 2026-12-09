extern alias booking;
extern alias flight;
extern alias seating;

using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Airport = flight::flight_service.Domain.Entities.Airport;
using Address = flight::flight_service.Domain.ValueObjects.Address;
using Flight = flight::flight_service.Domain.Entities.Flight;
using FlightContext = flight::flight_service.Infrastructure.Persistence.FlightServiceDbContext;
using BookingContext = booking::booking_service.Infrastructure.Persistence.BookingDbContext;
using FareProduct = booking::booking_service.Domain.Entities.FareProduct;
using FlightPrice = booking::booking_service.Domain.Entities.FlightPrice;
using BaggageAllowance = booking::booking_service.Domain.ValueObjects.BaggageAllowance;
using SeatingContext = seating::seating_service.Infrastructure.Persistence.SeatingDbContext;
using SeatInventory = seating::seating_service.Domain.Entities.SeatInventory;

var username = Environment.GetEnvironmentVariable("POSTGRES_USER");
var password = Environment.GetEnvironmentVariable("POSTGRES_PASSWORD");
if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
{
    throw new InvalidOperationException("The local seed requires PostgreSQL credentials.");
}

string Connection(string database)
{
    return new NpgsqlConnectionStringBuilder
    {
        Host = "postgres",
        Database = database,
        Username = username,
        Password = password
    }.ConnectionString;
}

await using var flights = new FlightContext(
    new DbContextOptionsBuilder<FlightContext>().UseNpgsql(Connection("polonia_flight")).Options);
await using var booking = new BookingContext(
    new DbContextOptionsBuilder<BookingContext>().UseNpgsql(Connection("polonia_booking")).Options);
await using var seating = new SeatingContext(
    new DbContextOptionsBuilder<SeatingContext>().UseNpgsql(Connection("polonia_seating")).Options);

foreach (var context in new DbContext[] { flights, booking, seating })
{
    if ((await context.Database.GetPendingMigrationsAsync()).Any())
    {
        throw new InvalidOperationException("Apply all service migrations before running the local seed.");
    }
}

var guardCount = await seating.Database.SqlQueryRaw<int>(
    """SELECT count(*)::int AS "Value" FROM "InventoryMutationLock" WHERE "Id" = 1""").SingleAsync();
if (guardCount != 1)
{
    throw new InvalidOperationException("The seating inventory mutation guard is missing.");
}

if (await flights.Flights.AnyAsync()
    || await flights.Airports.AnyAsync()
    || await booking.FareProducts.AnyAsync()
    || await booking.FlightPrices.AnyAsync()
    || await booking.Reservations.AnyAsync()
    || await seating.Inventories.AnyAsync()
    || await seating.Operations.AnyAsync())
{
    throw new InvalidOperationException(
        "Local seed requires empty flight, catalog, reservation, and inventory data. No existing data will be overwritten.");
}

var chicago = Airport.Create("Chicago", "KORD", "ORD", Address.Create("Chicago", "IL", "US"));
var krakow = Airport.Create("Krakow", "EPKK", "KRK", Address.Create("Krakow", "Malopolska", "PL"));
var sampleFlights = new List<Flight>();
var firstDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
for (var day = 0; day < 14; day++)
{
    var departure = firstDate.AddDays(day).ToDateTime(new TimeOnly(12, 0), DateTimeKind.Utc);
    sampleFlights.Add(Flight.Create("PA101", departure, departure.AddHours(8), chicago, krakow));
    sampleFlights.Add(Flight.Create("PA102", departure, departure.AddHours(9), krakow, chicago));
}

flights.Flights.AddRange(sampleFlights);
await flights.SaveChangesAsync();

var product = FareProduct.Create("LOCAL_LIGHT", 1, "Economy", "Light", BaggageAllowance.Create(1, 23, 0, 0));
booking.FareProducts.Add(product);
foreach (var item in sampleFlights)
{
    var flightId = item.Id.ToString(CultureInfo.InvariantCulture);
    booking.FlightPrices.Add(FlightPrice.Create(flightId, product.Id, "USD", 125m, "local-economy"));
    seating.Inventories.Add(SeatInventory.Create(flightId, "local-economy", 20));
}

await booking.SaveChangesAsync();
await using var transaction = await seating.Database.BeginTransactionAsync();
await seating.Database.ExecuteSqlRawAsync(
    """SELECT "Id" FROM "InventoryMutationLock" WHERE "Id" = 1 FOR UPDATE""");
await seating.SaveChangesAsync();
await transaction.CommitAsync();

Console.WriteLine($"Local sample flights are ready for {firstDate:yyyy-MM-dd} through {firstDate.AddDays(13):yyyy-MM-dd} UTC.");
Console.WriteLine("Search ORD to KRK or KRK to ORD; Economy Light costs USD 125 with 20 cabin-only places per flight.");
