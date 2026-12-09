FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Directory.Packages.props ./
COPY backend/shared/shared.csproj backend/shared/
COPY backend/flight-service/flight-service.csproj backend/flight-service/
COPY backend/booking-service/booking-service.csproj backend/booking-service/
COPY backend/seating-service/seating-service.csproj backend/seating-service/
COPY docker/local-seed/LocalSeed.csproj docker/local-seed/
RUN dotnet restore docker/local-seed/LocalSeed.csproj
COPY backend/shared/ backend/shared/
COPY backend/flight-service/ backend/flight-service/
COPY backend/booking-service/ backend/booking-service/
COPY backend/seating-service/ backend/seating-service/
COPY docker/local-seed/ docker/local-seed/
RUN dotnet build docker/local-seed/LocalSeed.csproj --no-restore -c Release

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /seed
COPY --from=build /src/docker/local-seed/bin/Release/net10.0/ ./
USER app
ENTRYPOINT ["dotnet", "LocalSeed.dll"]
